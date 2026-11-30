package com.startup.social.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Tek tip hata cevabi: {@code {timestamp, status, error, code, message, fieldErrors?, traceId?}}.
 * <ul>
 *   <li>400 gecersiz istek, 401 kimlik yok, 403 yetki yok, 404 bulunamadi, 409 durum celiskisi.</li>
 *   <li>Beklenen hatalar {@link ApiException} alt siniflariyla firlatilir; mesaj istemciye gider.</li>
 *   <li>Digerleri (IllegalStateException dahil) programlama hatasidir: 500 + genel mesaj + traceId.
 *       Ayrinti yalnizca sunucu loguna yazilir (istemciye SQL/stack sizmaz).</li>
 * </ul>
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    public static Map<String, Object> body(HttpStatusCode status, String code, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", java.time.LocalDateTime.now());
        body.put("status", status.value());
        HttpStatus resolved = HttpStatus.resolve(status.value());
        body.put("error", resolved == null ? "Error" : resolved.getReasonPhrase());
        body.put("code", code);
        body.put("message", message);
        return body;
    }

    private static ResponseEntity<Map<String, Object>> respond(HttpStatusCode status, String code, String message) {
        return ResponseEntity.status(status).body(body(status, code, message));
    }

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Map<String, Object>> handleApi(ApiException ex) {
        return respond(ex.getStatus(), ex.getCode(), ex.getMessage());
    }

    /** Bean validation hatalari: 400 + alan bazli okunur mesajlar. */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(error -> fieldErrors.putIfAbsent(error.getField(), error.getDefaultMessage()));
        Map<String, Object> body = body(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                fieldErrors.isEmpty() ? "Gecersiz istek" : String.join(" ", fieldErrors.values()));
        body.put("fieldErrors", fieldErrors);
        return ResponseEntity.badRequest().body(body);
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<Map<String, Object>> handleMethodValidation(HandlerMethodValidationException ex) {
        return respond(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Gecersiz istek parametresi");
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleUnreadable(HttpMessageNotReadableException ex) {
        return respond(HttpStatus.BAD_REQUEST, "MALFORMED_REQUEST", "Istek govdesi okunamadi veya eksik");
    }

    @ExceptionHandler({MethodArgumentTypeMismatchException.class, MissingServletRequestParameterException.class})
    public ResponseEntity<Map<String, Object>> handleBadParam(Exception ex) {
        String name = ex instanceof MethodArgumentTypeMismatchException m ? m.getName()
                : ((MissingServletRequestParameterException) ex).getParameterName();
        return respond(HttpStatus.BAD_REQUEST, "INVALID_PARAMETER", "Gecersiz veya eksik parametre: " + name);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<Map<String, Object>> handleAuthentication(AuthenticationException ex) {
        return respond(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Oturum gerekli");
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, Object>> handleAccessDenied(AccessDeniedException ex) {
        return respond(HttpStatus.FORBIDDEN, "FORBIDDEN", ex.getMessage() == null ? "Bu islem icin yetkiniz yok" : ex.getMessage());
    }

    /** Benzersizlik/yabanci anahtar ihlali: istemci ayni kaydi ikinci kez olusturmaya calisti. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleIntegrity(DataIntegrityViolationException ex, HttpServletRequest request) {
        // Ham SQL mesaji loglanmaz: "Duplicate entry 'ali@x.com'" gibi kisisel veri icerebilir.
        log.warn("Veri butunlugu ihlali {} {} kisit={}", request.getMethod(), request.getRequestURI(), constraintName(ex));
        return respond(HttpStatus.CONFLICT, "CONFLICT", "Bu kayit mevcut verilerle cakisiyor");
    }

    @ExceptionHandler({ObjectOptimisticLockingFailureException.class, PessimisticLockingFailureException.class})
    public ResponseEntity<Map<String, Object>> handleLocking(Exception ex) {
        return respond(HttpStatus.CONFLICT, "CONCURRENT_UPDATE", "Kayit ayni anda degistirildi, lutfen tekrar deneyin");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleUnexpected(Exception ex, HttpServletRequest request) {
        // Spring MVC'nin kendi hatalari (404 yol yok, 405 metot, 415 medya, ResponseStatusException) kendi kodunu tasir.
        if (ex instanceof ErrorResponse er && er.getStatusCode().value() < 500) {
            String code = ex instanceof org.springframework.web.server.ResponseStatusException rse && rse.getReason() != null
                    ? rse.getReason() : HttpStatus.resolve(er.getStatusCode().value()) == null ? "ERROR"
                    : HttpStatus.resolve(er.getStatusCode().value()).name();
            return respond(er.getStatusCode(), code, er.getBody().getDetail() == null ? code : er.getBody().getDetail());
        }
        // traceId rastgeledir; kullanici, istek ya da hata hakkinda hicbir bilgi tasimaz. Ayrinti yalnizca
        // sunucu loguna yazilir (sorgu dizesi, basliklar ve govde loglanmaz; URI sorgusuz).
        String traceId = UUID.randomUUID().toString().substring(0, 8);
        log.error("Beklenmeyen hata traceId={} {} {}", traceId, request.getMethod(), request.getRequestURI(), ex);
        Map<String, Object> body = body(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                "Beklenmeyen bir hata olustu. Destek icin hata kimligi: " + traceId);
        body.put("traceId", traceId);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }

    /** Yalnizca kisit adi (ornek: UK_plate_number); deger icermez. */
    static String constraintName(Throwable ex) {
        for (Throwable t = ex; t != null && t.getCause() != t; t = t.getCause()) {
            if (t instanceof org.hibernate.exception.ConstraintViolationException cve && cve.getConstraintName() != null) {
                return cve.getConstraintName().replaceAll("[^A-Za-z0-9_.]", "");
            }
        }
        return "bilinmiyor";
    }
}
