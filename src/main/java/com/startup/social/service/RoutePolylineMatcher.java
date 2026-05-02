package com.startup.social.service;

import com.startup.social.dto.RouteGeometryPointDTO;

import java.util.List;

public class RoutePolylineMatcher {

    private static final double METERS_PER_DEGREE_LATITUDE = 111_320.0;

    private RoutePolylineMatcher() {
    }

    public static RoutePolylineMatch findNearestPoint(List<RouteGeometryPointDTO> routePath,
                                                      double latitude,
                                                      double longitude) {
        if (routePath == null || routePath.size() < 2) {
            throw new IllegalArgumentException("Route path must contain at least two points");
        }

        SegmentProjection bestProjection = null;
        double traversedMeters = 0;

        for (int index = 0; index < routePath.size() - 1; index++) {
            RouteGeometryPointDTO start = routePath.get(index);
            RouteGeometryPointDTO end = routePath.get(index + 1);
            double segmentMeters = distanceMeters(
                    start.getLatitude(),
                    start.getLongitude(),
                    end.getLatitude(),
                    end.getLongitude()
            );
            if (segmentMeters == 0) {
                continue;
            }

            SegmentProjection projection = projectToSegment(
                    start,
                    end,
                    latitude,
                    longitude,
                    traversedMeters,
                    segmentMeters
            );
            if (bestProjection == null || projection.distanceMeters() < bestProjection.distanceMeters()) {
                bestProjection = projection;
            }
            traversedMeters += segmentMeters;
        }

        if (bestProjection == null) {
            RouteGeometryPointDTO first = routePath.getFirst();
            return new RoutePolylineMatch(
                    first.getLatitude(),
                    first.getLongitude(),
                    (int) Math.round(distanceMeters(latitude, longitude, first.getLatitude(), first.getLongitude())),
                    0
            );
        }

        return new RoutePolylineMatch(
                bestProjection.latitude(),
                bestProjection.longitude(),
                (int) Math.round(bestProjection.distanceMeters()),
                (int) Math.round(bestProjection.offsetMeters())
        );
    }

    public static double distanceMeters(double startLatitude,
                                        double startLongitude,
                                        double endLatitude,
                                        double endLongitude) {
        double meanLatitude = Math.toRadians((startLatitude + endLatitude) / 2.0);
        double metersPerDegreeLongitude = METERS_PER_DEGREE_LATITUDE * Math.cos(meanLatitude);
        double deltaX = (endLongitude - startLongitude) * metersPerDegreeLongitude;
        double deltaY = (endLatitude - startLatitude) * METERS_PER_DEGREE_LATITUDE;
        return Math.hypot(deltaX, deltaY);
    }

    private static SegmentProjection projectToSegment(RouteGeometryPointDTO start,
                                                      RouteGeometryPointDTO end,
                                                      double latitude,
                                                      double longitude,
                                                      double traversedMeters,
                                                      double segmentMeters) {
        double referenceLatitude = Math.toRadians((start.getLatitude() + end.getLatitude() + latitude) / 3.0);
        double metersPerDegreeLongitude = METERS_PER_DEGREE_LATITUDE * Math.cos(referenceLatitude);

        double segmentX = (end.getLongitude() - start.getLongitude()) * metersPerDegreeLongitude;
        double segmentY = (end.getLatitude() - start.getLatitude()) * METERS_PER_DEGREE_LATITUDE;
        double pointX = (longitude - start.getLongitude()) * metersPerDegreeLongitude;
        double pointY = (latitude - start.getLatitude()) * METERS_PER_DEGREE_LATITUDE;

        double segmentLengthSquared = segmentX * segmentX + segmentY * segmentY;
        double ratio = segmentLengthSquared == 0
                ? 0
                : Math.max(0, Math.min(1, (pointX * segmentX + pointY * segmentY) / segmentLengthSquared));

        double projectedLatitude = start.getLatitude() + (end.getLatitude() - start.getLatitude()) * ratio;
        double projectedLongitude = start.getLongitude() + (end.getLongitude() - start.getLongitude()) * ratio;
        double distanceMeters = distanceMeters(latitude, longitude, projectedLatitude, projectedLongitude);

        return new SegmentProjection(
                projectedLatitude,
                projectedLongitude,
                distanceMeters,
                traversedMeters + segmentMeters * ratio
        );
    }

    private record SegmentProjection(
            double latitude,
            double longitude,
            double distanceMeters,
            double offsetMeters
    ) {
    }
}
