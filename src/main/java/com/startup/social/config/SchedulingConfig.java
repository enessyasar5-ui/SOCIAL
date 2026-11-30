package com.startup.social.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Periyodik temizlik gorevleri (ornek: giris deneme sayaclarinin suresi dolanlari). */
@Configuration
@EnableScheduling
@org.springframework.scheduling.annotation.EnableAsync
public class SchedulingConfig {
}
