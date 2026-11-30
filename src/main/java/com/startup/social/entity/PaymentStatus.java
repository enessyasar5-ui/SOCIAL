package com.startup.social.entity;

public enum PaymentStatus {
    PENDING,
    REQUIRES_ACTION,
    SUCCEEDED,
    FAILED,
    /** İade edildi (rezervasyon iptali). */
    REFUNDED
}
