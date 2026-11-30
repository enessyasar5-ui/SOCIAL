package com.startup.social.controller;

import com.startup.social.config.FeatureFlags;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Ön yüz hangi özelliklerin açık olduğunu buradan öğrenir. Listede olmayan özellik açık sayılır. */
@RestController
@RequestMapping("/api/features")
public class FeatureController {

    private final FeatureFlags featureFlags;

    public FeatureController(FeatureFlags featureFlags) {
        this.featureFlags = featureFlags;
    }

    @GetMapping
    public ResponseEntity<Map<String, Boolean>> features() {
        return ResponseEntity.ok(featureFlags.getFeatures());
    }
}
