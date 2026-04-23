package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class RouteAlternativeDTO {
    private Integer index;
    private Integer routeDistanceMeters;
    private Integer routeDurationSeconds;
    private String routingProvider;
    private String label;
    private List<RoutePathPointDTO> routePath;
}
