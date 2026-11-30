package com.startup.social.exception;

import org.springframework.http.HttpStatus;

/** 403 kimlik var ama bu islem icin yetki/rol/uyelik yok. */
public class ForbiddenException extends ApiException {
    public ForbiddenException(String message) {
        super(HttpStatus.FORBIDDEN, "FORBIDDEN", message);
    }

    public ForbiddenException(String code, String message) {
        super(HttpStatus.FORBIDDEN, code, message);
    }
}
