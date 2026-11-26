package com.startup.social.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigInteger;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.Arrays;
import java.util.List;

/**
 * Gercek istemci IP'sini bulur. X-Forwarded-For basligina YALNIZCA istek guvenilen bir
 * proxy'den (bizim nginx) geldiyse inanir; aksi halde baslik yok sayilir. Boylece istemci
 * her istekte sahte bir IP yazip giris deneme sinirini atlatamaz.
 *
 * Guvenilen proxy'den gelince basligin EN SAGDAKI degeri alinir: o degeri bizim proxy
 * yazmistir; soldaki degerler istemcinin uydurabilecegi kisimdir.
 */
@Component
public class ClientIpResolver {

    private final List<Cidr> trustedProxies;

    public ClientIpResolver(@Value("${app.security.trusted-proxies:127.0.0.1/32,::1/128}") String trustedProxies) {
        this.trustedProxies = Arrays.stream(trustedProxies.split(","))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .map(Cidr::parse)
                .toList();
    }

    public String resolve(HttpServletRequest request) {
        String remoteAddr = request.getRemoteAddr();
        if (!isTrusted(remoteAddr)) {
            return remoteAddr;
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded == null || forwarded.isBlank()) {
            return remoteAddr;
        }
        String[] hops = forwarded.split(",");
        String closest = hops[hops.length - 1].trim();
        return closest.isEmpty() ? remoteAddr : closest;
    }

    boolean isTrusted(String address) {
        if (address == null) {
            return false;
        }
        return trustedProxies.stream().anyMatch(cidr -> cidr.contains(address));
    }

    record Cidr(byte[] network, int prefixLength) {

        static Cidr parse(String value) {
            String[] parts = value.split("/");
            try {
                byte[] address = InetAddress.getByName(parts[0]).getAddress();
                int prefix = parts.length > 1 ? Integer.parseInt(parts[1]) : address.length * 8;
                return new Cidr(address, prefix);
            } catch (UnknownHostException | NumberFormatException ex) {
                throw new IllegalArgumentException("Invalid trusted proxy entry: " + value, ex);
            }
        }

        boolean contains(String address) {
            byte[] candidate;
            try {
                // Yalnizca IP literalleri kabul edilir; DNS cozumlemesi yapilmaz.
                if (!address.matches("[0-9a-fA-F:.]+")) {
                    return false;
                }
                candidate = InetAddress.getByName(address).getAddress();
            } catch (UnknownHostException ex) {
                return false;
            }
            if (candidate.length != network.length) {
                return false;
            }
            int bits = candidate.length * 8;
            BigInteger mask = prefixLength == 0
                    ? BigInteger.ZERO
                    : BigInteger.ONE.shiftLeft(bits).subtract(BigInteger.ONE)
                    .shiftRight(bits - prefixLength).shiftLeft(bits - prefixLength);
            return new BigInteger(1, candidate).and(mask).equals(new BigInteger(1, network).and(mask));
        }
    }
}
