package com.startup.social.feature.push;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.Signature;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class WebPushCryptoTest {

    @Test
    void encryptedMessageDecryptsWithTheSubscriptionKeys() throws Exception {
        KeyPair browser = WebPushCrypto.newEphemeralKeyPair();
        byte[] auth = new byte[16];
        new java.security.SecureRandom().nextBytes(auth);
        byte[] message = "{\"title\":\"Sürücün yaklaşıyor\"}".getBytes(StandardCharsets.UTF_8);

        byte[] body = WebPushCrypto.encrypt(message,
                WebPushCrypto.b64(WebPushCrypto.encodePoint((ECPublicKey) browser.getPublic())),
                WebPushCrypto.b64(auth));

        // Başlık: 16 salt + 4 rs + 1 idlen + 65 anahtar
        assertEquals(65, body[20] & 0xff);
        assertEquals(4096, java.nio.ByteBuffer.wrap(body, 16, 4).getInt());
        byte[] decrypted = WebPushCrypto.decrypt(body, (ECPrivateKey) browser.getPrivate(), (ECPublicKey) browser.getPublic(), auth);
        assertArrayEquals(message, decrypted);
    }

    @Test
    void vapidJwtIsAValidEs256Signature() throws Exception {
        KeyPair vapid = WebPushCrypto.newEphemeralKeyPair();
        String jwt = WebPushCrypto.vapidJwt("https://fcm.googleapis.com", "mailto:test@example.com", 1_900_000_000L,
                (ECPrivateKey) vapid.getPrivate());
        String[] parts = jwt.split("\\.");
        assertEquals(3, parts.length);
        assertTrue(new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8).contains("\"aud\":\"https://fcm.googleapis.com\""));

        Signature verifier = Signature.getInstance("SHA256withECDSAinP1363Format");
        verifier.initVerify(vapid.getPublic());
        verifier.update((parts[0] + "." + parts[1]).getBytes(StandardCharsets.US_ASCII));
        assertTrue(verifier.verify(Base64.getUrlDecoder().decode(parts[2])));
    }
}
