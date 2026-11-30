package com.startup.social.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.TreeMap;

/**
 * Özellik bayrakları: her ek özellik tek bir ayarla kapatılabilir.
 * <pre>
 *   app.features.trip-rating=true
 *   app.features.chat=false
 * </pre>
 * Listede olmayan özellik AÇIK sayılır (yeni özellik eklemek ayar gerektirmesin);
 * kapatmak için açıkça false yaz. Tüm özellikler ve nasıl silinecekleri: docs/features/README.md
 */
@Component
@ConfigurationProperties(prefix = "app")
public class FeatureFlags {

    private Map<String, Boolean> features = new TreeMap<>();

    public Map<String, Boolean> getFeatures() {
        return features;
    }

    public void setFeatures(Map<String, Boolean> features) {
        this.features = features == null ? new TreeMap<>() : new TreeMap<>(features);
    }

    public boolean isEnabled(String feature) {
        return features.getOrDefault(feature, true);
    }

    /** Kapalı özellikte uç nokta çağrılırsa 404 gibi davranmak için. */
    public void require(String feature) {
        if (!isEnabled(feature)) {
            throw new FeatureDisabledException(feature);
        }
    }

    /** Kapalı özellik: istemciye 404 FEATURE_DISABLED döner (GlobalExceptionHandler, ApiException). */
    public static class FeatureDisabledException extends com.startup.social.exception.NotFoundException {
        public FeatureDisabledException(String feature) {
            super("FEATURE_DISABLED", "Feature disabled: " + feature);
        }
    }
}
