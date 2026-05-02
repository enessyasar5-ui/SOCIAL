package com.startup.social.service;

import com.startup.social.entity.StopType;
import com.startup.social.entity.VirtualStop;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.http.HttpMethod.POST;

class GoogleRoutesGeometryServiceTest {

    @Test
    void computeRouteCandidates_readsAlternativeAndAvoidHighwayRoutes() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GoogleRoutesGeometryService service = new GoogleRoutesGeometryService(
                builder,
                "https://routes.googleapis.com",
                "test-key"
        );

        server.expect(requestTo("https://routes.googleapis.com/directions/v2:computeRoutes"))
                .andExpect(method(POST))
                .andExpect(header("X-Goog-Api-Key", "test-key"))
                .andRespond(withSuccess("""
                        {
                          "routes": [
                            {
                              "distanceMeters": 1000,
                              "duration": "120s",
                              "polyline": {"encodedPolyline": "???_|B"}
                            },
                            {
                              "distanceMeters": 1200,
                              "duration": "150s",
                              "polyline": {"encodedPolyline": "??g^_|B"}
                            }
                          ]
                        }
                        """, MediaType.APPLICATION_JSON));
        server.expect(requestTo("https://routes.googleapis.com/directions/v2:computeRoutes"))
                .andExpect(method(POST))
                .andExpect(header("X-Goog-Api-Key", "test-key"))
                .andRespond(withSuccess("""
                        {
                          "routes": [
                            {
                              "distanceMeters": 1400,
                              "duration": "170s",
                              "polyline": {"encodedPolyline": "??o}@_|B"}
                            }
                          ]
                        }
                        """, MediaType.APPLICATION_JSON));

        List<RouteGeometryResult> candidates = service.computeRouteCandidates(
                stop("Origin", 0.0, 0.0),
                stop("Destination", 0.0, 0.02),
                List.of()
        );

        assertEquals(3, candidates.size());
        assertEquals("GOOGLE_ROUTES", candidates.get(0).provider());
        assertEquals("GOOGLE_ROUTES", candidates.get(1).provider());
        assertEquals("GOOGLE_ROUTES_AVOID_HIGHWAYS", candidates.get(2).provider());
        assertEquals(1000, candidates.get(0).distanceMeters());
        assertEquals(120, candidates.get(0).durationSeconds());
        server.verify();
    }

    private VirtualStop stop(String name, double latitude, double longitude) {
        VirtualStop stop = new VirtualStop();
        stop.setName(name);
        stop.setStopType(StopType.PUBLIC);
        stop.setLatitude(latitude);
        stop.setLongitude(longitude);
        stop.setRadiusMeters(150);
        stop.setActive(true);
        return stop;
    }
}
