package com.startup.social.security;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.security.Principal;

@Component
public class WebSocketAuthChannelInterceptor implements ChannelInterceptor {

    private static final Logger log = LoggerFactory.getLogger(WebSocketAuthChannelInterceptor.class);

    private final JwtUtil jwtUtil;
    private final CustomUserDetailsService userDetailsService;
    private final TopicSubscriptionGuard subscriptionGuard;

    public WebSocketAuthChannelInterceptor(JwtUtil jwtUtil,
                                           CustomUserDetailsService userDetailsService,
                                           TopicSubscriptionGuard subscriptionGuard) {
        this.jwtUtil = jwtUtil;
        this.userDetailsService = userDetailsService;
        this.subscriptionGuard = subscriptionGuard;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor == null) {
            return message;
        }

        if (accessor.getCommand() == StompCommand.SUBSCRIBE) {
            Principal user = accessor.getUser();
            if (user == null || !subscriptionGuard.canSubscribe(user.getName(), accessor.getDestination())) {
                // Abonelik sessizce dusurulur (null = mesaj islenmez). Hata firlatmak tum
                // baglantiyi kapatip istemciyi yeniden-baglanma dongusune sokardi.
                log.warn("WebSocket abonelik reddedildi: user={} destination={}",
                        user == null ? null : user.getName(), accessor.getDestination());
                return null;
            }
            return message;
        }

        if (accessor.getCommand() != StompCommand.CONNECT) {
            return message;
        }

        String authHeader = accessor.getFirstNativeHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new IllegalArgumentException("WebSocket bağlantısı için JWT gerekli");
        }

        String token = authHeader.substring(7);
        if (!jwtUtil.isTokenValid(token)) {
            throw new IllegalArgumentException("Geçersiz veya süresi dolmuş JWT");
        }

        String email = jwtUtil.extractEmail(token);
        UserDetails userDetails = userDetailsService.loadUserByUsername(email);
        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
        accessor.setUser(auth);

        return message;
    }
}
