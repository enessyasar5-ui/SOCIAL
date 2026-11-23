package com.startup.social.service;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Google rota adımının, üzerine sanal durak konamayacak bir yol olup olmadığına karar verir.
 *
 * Google rotada yol tipini doğrudan vermiyor ama her adımın talimatında yol adı/numarası var:
 *   "İzmir Çevre Yolu/O-30/E87 girin"         → O-xx = otoyol      → YASAK
 *   "Seyrek/Çeşme yönündeki rampaya girin"     → RAMP_* manevrası   → YASAK
 *   "İzmir-Çanakkale Yolu/D550 yönünde sola…"  → D-xxx devlet yolu  → serbest (şehir içinde bulvar olabiliyor)
 * Kural (kullanıcı kararı): otoyol + rampalar yasak, D-yolları serbest.
 */
final class RoadClassifier {

    // "O-30", "O-5" gibi otoyol numaraları; "Otoyol"/"Otoban" kelimeleri. Büyük/küçük harf duyarsız.
    private static final Pattern MOTORWAY = Pattern.compile("(^|[^\\p{L}\\d])O-\\d+|otoyol|otoban", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    private RoadClassifier() {
    }

    static boolean isNoStopStep(String maneuver, String instructions) {
        if (maneuver != null && maneuver.toUpperCase(Locale.ROOT).startsWith("RAMP_")) {
            return true;
        }
        return instructions != null && MOTORWAY.matcher(instructions).find();
    }
}
