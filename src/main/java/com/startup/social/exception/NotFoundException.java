package com.startup.social.exception;

import org.springframework.http.HttpStatus;

/** 404 kayit yok (ya da kullanicinin goremeyecegi bir kayit). */
public class NotFoundException extends ApiException {
    public NotFoundException(String message) {
        super(HttpStatus.NOT_FOUND, "NOT_FOUND", message);
    }

    public NotFoundException(String code, String message) {
        super(HttpStatus.NOT_FOUND, code, message);
    }
}
