package com.startup.social.exception;

import com.startup.social.entity.ContextType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class GlobalExceptionHandlerTest {

    @RestController
    static class Probe {
        @GetMapping("/t/{kind}")
        String fail(@PathVariable String kind) {
            switch (kind) {
                case "bad" -> throw new BadRequestException("Koltuk 1-6 olmali");
                case "unauth" -> throw new UnauthorizedException("Oturum yok");
                case "forbidden" -> throw new ForbiddenException("DRIVER_NOT_APPROVED", "Onayli surucu gerekli");
                case "notfound" -> throw new NotFoundException("Event not found with id: 9");
                case "conflict" -> throw new ConflictException("EVENT_FULL", "Event capacity is full");
                case "denied" -> throw new AccessDeniedException("Yetki yok");
                case "integrity" -> throw new DataIntegrityViolationException("Duplicate entry 'x@y' for key 'UK_email'");
                case "state" -> throw new IllegalStateException("internal detail: secret table name");
                case "npe" -> throw new NullPointerException("boom");
                default -> { return "ok"; }
            }
        }

        @GetMapping("/enum")
        String parse(@RequestParam String context) {
            return EnumParam.parse(ContextType.class, context, "context").name();
        }

        @GetMapping("/num")
        String num(@RequestParam int n) { return "n" + n; }

        @PostMapping("/body")
        String body(@RequestBody Map<String, Object> body) { return "ok"; }
    }

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.standaloneSetup(new Probe()).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    @Test
    void apiExceptionsKeepStatusCodeAndMessage() throws Exception {
        mvc.perform(get("/t/bad")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST")).andExpect(jsonPath("$.message").value("Koltuk 1-6 olmali"));
        mvc.perform(get("/t/unauth")).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
        mvc.perform(get("/t/forbidden")).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("DRIVER_NOT_APPROVED"));
        mvc.perform(get("/t/notfound")).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        mvc.perform(get("/t/conflict")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EVENT_FULL")).andExpect(jsonPath("$.status").value(409));
        mvc.perform(get("/t/denied")).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    @Test
    void integrityViolationIs409WithoutSqlDetails() throws Exception {
        mvc.perform(get("/t/integrity")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"))
                .andExpect(jsonPath("$.message", not(containsString("Duplicate"))));
    }

    @Test
    void unexpectedErrorsAre500WithTraceIdAndNoInternals() throws Exception {
        for (String kind : new String[]{"state", "npe"}) {
            mvc.perform(get("/t/" + kind)).andExpect(status().isInternalServerError())
                    .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"))
                    .andExpect(jsonPath("$.traceId", matchesPattern("[0-9a-f]{8}")))
                    .andExpect(jsonPath("$.message", not(containsString("secret"))))
                    .andExpect(jsonPath("$.message", not(containsString("boom"))))
                    // Yanitta yalnizca timestamp, status, error, code, message, traceId var: istisna sinifi, iz kaydi, yol, istek bilgisi yok
                    .andExpect(jsonPath("$.*", hasSize(6)))
                    .andExpect(jsonPath("$.exception").doesNotExist())
                    .andExpect(jsonPath("$.trace").doesNotExist())
                    .andExpect(jsonPath("$.path").doesNotExist());
        }
    }

    @Test
    void badInputIs400() throws Exception {
        mvc.perform(get("/enum").param("context", "UZAY")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_CONTEXT"));
        mvc.perform(get("/enum").param("context", "company")).andExpect(status().isOk());
        mvc.perform(get("/enum")).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_PARAMETER"));
        mvc.perform(get("/num").param("n", "abc")).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_PARAMETER"));
        mvc.perform(post("/body").contentType(MediaType.APPLICATION_JSON).content("{bozuk")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MALFORMED_REQUEST"));
        mvc.perform(post("/body").contentType(MediaType.APPLICATION_JSON)).andExpect(status().isBadRequest());
    }

    @Test
    void unknownPathAndWrongMethodKeepTheirStatus() throws Exception {
        mvc.perform(delete("/num")).andExpect(status().isMethodNotAllowed());
    }
}
