package com.startup.social.exception;

import org.springframework.http.HttpStatus;

/**
 * Istemciye gosterilebilecek, beklenen hata. Durum kodu ve makine-okur {@code code} tasir.
 * Bunun disindaki tum hatalar (IllegalStateException dahil) programlama hatasi sayilir ve 500 doner.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() { return status; }
    public String getCode() { return code; }
}
