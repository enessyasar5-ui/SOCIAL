package com.startup.social.service;

/**
 * Rotanın durak konamayan bir parçası (otoyol ya da rampa), rotanın başından itibaren metre cinsinden.
 * Örn: (4200, 30800) → rotanın 4.2. km'si ile 30.8. km'si arası otoyol.
 */
public record NoStopRange(double startMeters, double endMeters) {

    public boolean contains(double offsetMeters) {
        return offsetMeters > startMeters && offsetMeters < endMeters;
    }
}
