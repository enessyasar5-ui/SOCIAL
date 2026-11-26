package com.startup.social.exception;

import org.springframework.http.HttpStatus;

/** 409 istek gecerli ama mevcut durumla celisiyor (dolu, zaten var, durum uygun degil). */
public class ConflictException extends ApiException {
    public ConflictException(String message) {
        super(HttpStatus.CONFLICT, "CONFLICT", message);
    }

    public ConflictException(String code, String message) {
        super(HttpStatus.CONFLICT, code, message);
    }
}
