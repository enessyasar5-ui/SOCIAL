package com.startup.social.payment;

/**
 * Ödeme sağlayıcısından gelen webhook'un gerçekten o sağlayıcıdan geldiğini doğrular.
 * Gerçek sağlayıcı (iyzico) bağlanırken onun imza şemasına göre yeni bir uygulama yazılır;
 * controller ve iş mantığı değişmez.
 */
public interface PaymentWebhookVerifier {

    /** Webhook kabul edilmeye hazır mı (ör. gizli anahtar tanımlı mı)? Değilse uç kapalıdır. */
    boolean isEnabled();

    /** Ham istek gövdesi ve imza başlığı geçerliyse true. */
    boolean verify(String rawBody, String signatureHeader);
}
