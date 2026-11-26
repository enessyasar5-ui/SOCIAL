package com.startup.social.security;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WebSocketAuthChannelInterceptorTest {

    @Mock
    private JwtUtil jwtUtil;
    @Mock
    private CustomUserDetailsService userDetailsService;
    @Mock
    private TopicSubscriptionGuard subscriptionGuard;
    @InjectMocks
    private WebSocketAuthChannelInterceptor interceptor;

    private final MessageChannel channel = mock(MessageChannel.class);

    private static Message<byte[]> frame(StompCommand command, String destination, String userEmail) {
        StompHeaderAccessor accessor = StompHeaderAccessor.create(command);
        if (destination != null) {
            accessor.setDestination(destination);
        }
        if (userEmail != null) {
            accessor.setUser(new UsernamePasswordAuthenticationToken(userEmail, null, List.of()));
        }
        accessor.setLeaveMutable(true);
        return MessageBuilder.createMessage(new byte[0], accessor.getMessageHeaders());
    }

    @Test
    void sendToOtherDriversTopicIsDropped() {
        String topic = "/topic/driver/4/passenger-intents";
        when(subscriptionGuard.canSend("eve@x.com", topic)).thenReturn(false);
        assertNull(interceptor.preSend(frame(StompCommand.SEND, topic, "eve@x.com"), channel));
    }

    @Test
    void sendToAllowedAppEndpointPasses() {
        String dest = "/app/trip/9/location";
        when(subscriptionGuard.canSend("driver@x.com", dest)).thenReturn(true);
        assertNotNull(interceptor.preSend(frame(StompCommand.SEND, dest, "driver@x.com"), channel));
    }

    @Test
    void sendWithoutAuthenticatedUserIsDropped() {
        assertNull(interceptor.preSend(frame(StompCommand.SEND, "/app/trip/9/location", null), channel));
    }

    @Test
    void stompFrameRequiresJwtLikeConnect() {
        assertThrows(IllegalArgumentException.class,
                () -> interceptor.preSend(frame(StompCommand.STOMP, null, null), channel));
        assertThrows(IllegalArgumentException.class,
                () -> interceptor.preSend(frame(StompCommand.CONNECT, null, null), channel));
    }

    @Test
    void unusedClientCommandsAreDropped() {
        assertNull(interceptor.preSend(frame(StompCommand.ACK, null, "eve@x.com"), channel));
        assertNull(interceptor.preSend(frame(StompCommand.BEGIN, null, "eve@x.com"), channel));
    }

    @Test
    void unsubscribeAndDisconnectPass() {
        assertNotNull(interceptor.preSend(frame(StompCommand.UNSUBSCRIBE, null, "eve@x.com"), channel));
        assertNotNull(interceptor.preSend(frame(StompCommand.DISCONNECT, null, "eve@x.com"), channel));
    }
}
