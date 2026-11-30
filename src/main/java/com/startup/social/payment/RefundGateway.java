package com.startup.social.payment;

import com.startup.social.entity.PaymentTransaction;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;

/**
 * Ödeme sağlayıcısına iade isteği. Varsayılan: gerçek para hareketi YOK, yalnızca log (sandbox).
 * iyzico canlı anahtarları gelince bu arayüzü uygulayan bir @Component (iyzico Refund API) eklenir;
 * varsayılan o zaman devre dışı kalır. Bkz. docs/features/README.md → reservation-cancel.
 */
public interface RefundGateway {

    /** @return sağlayıcı iadeyi kabul ettiyse true */
    boolean refund(PaymentTransaction transaction, BigDecimal amount);

    @Configuration
    class DefaultRefundGatewayConfig {

        private static final Logger LOGGER = LoggerFactory.getLogger(RefundGateway.class);

        @Bean
        @ConditionalOnMissingBean(RefundGateway.class)
        RefundGateway sandboxRefundGateway() {
            return (transaction, amount) -> {
                LOGGER.warn("SANDBOX refund: transaction {} amount {} (no real payment provider configured)",
                        transaction.getId(), amount);
                return true;
            };
        }
    }
}
