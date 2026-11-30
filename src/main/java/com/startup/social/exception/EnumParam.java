package com.startup.social.exception;

import java.util.Locale;

/** Istemciden gelen enum degerini guvenle cozer: bos ya da bilinmeyen deger 400 olur (500/NPE degil). */
public final class EnumParam {
    private EnumParam() {}

    public static <E extends Enum<E>> E parse(Class<E> type, String raw, String label) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("INVALID_" + label.toUpperCase(Locale.ROOT), label + " is required");
        }
        try {
            return Enum.valueOf(type, raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("INVALID_" + label.toUpperCase(Locale.ROOT), "Unsupported " + label + ": " + (raw.length() > 40 ? raw.substring(0, 40) + "…" : raw));
        }
    }
}
