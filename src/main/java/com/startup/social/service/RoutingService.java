package com.startup.social.service;

import com.startup.social.entity.VirtualStop;

public interface RoutingService {
    RoutingResult buildRoute(VirtualStop originStop, VirtualStop destinationStop);
}
