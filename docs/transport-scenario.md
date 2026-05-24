# Ulaşım Modülü — Uçtan Uca Senaryo ve Görev

Bu doküman, ulaşım (sanal durak) modülünün tam yaşam döngüsünü tanımlar.
Mevcut kodu (Faz 1 backend + Faz 2 frontend, PR #1) bu akışa karşı denetle,
eksikleri tamamla, sonra `docker compose` ile gerçek koordinatlarla test et.

## Uçtan uca akış

### A. Sürücü — sürüş başlatma
1. Sürücü "işe git" veya "eve git" diyerek sürüş başlatır.
   (DriverProfile'daki home/work commute konumları başlangıç/varış olur.)
2. Sistem Google Routes API'den gerçek rota **alternatiflerini** alır.
3. Her rota alternatifi için yol üzerindeki potansiyel sanal durak yoğunluğunu
   hesaplar. (Mevcut `listRouteCandidates` + coverage score buna karşılık
   geliyor; "işe git/eve git" başlangıcına bağla.)
4. Sürücü önerilen rotalardan birini seçer.
5. Seçilen rota aktif sürüş olur (TripSession başlar).

### B. Yolcu — eşleşme ve talep
6. Yolcu ulaşım ekranına girer.
7. Haritada iki nokta seçer: biniş ve iniş.
8. Sistem bu iki ham noktayı yola uygun **sanal duraklara** dönüştürür
   (Roads API ile snap + sürücü rotasına projeksiyon).
9. Backend aktif sürücü rotalarını kontrol eder.
10. Her sürücü için sorar: biniş noktasına yakın geçiyor mu, iniş noktasına
    yakın geçiyor mu, **önce biniş sonra iniş** sırasında mı, boş kapasite
    var mı? (RideMatchingPolicy: max 1000 m yürüme, yön sırası min 100 m,
    kapasite.)
11. Uygun olmayan sürücüler "talep almaya kapalı" gösterilir
    (requestable=false + sebep: PICKUP_TOO_FAR / DESTINATION_TOO_FAR /
    WRONG_DIRECTION / NO_SEATS).
12. Uygun sürücüler listelenir.
13. Her sürücü kartında: binişe yürüme mesafesi, inişe yürüme mesafesi,
    uygunluk durumu (500 m üstü yürümede uyarı rozeti).
14. Yolcu uygun sürücüye talep gönderir.

### C. Sürücü — kabul ve navigasyon
15. Talep sürücünün ekranına bildirim olarak düşer.
16. Sürücü kabul eder veya reddeder.
17. Kabul ederse yolcu rotaya eklenir (RideRequestStatus APPROVED).
18. Kabul edilen yolcunun biniş sanal durağı sürücünün Google Maps rotasına
    **waypoint** olarak eklenir.
19. Sürücü Google Maps üzerinden navigasyona devam eder
    (`dir_action=navigate&travelmode=driving`).

### D. Yolculuk ve kapanış
20. Yolcu kendi ekranında talep durumunu görür (PENDING/APPROVED/...).
21. Sürücü yolcuyu biniş sanal durağından alır.
22. Yolcu iniş sanal durağına yakın noktada iner.
23. Sürüş tamamlanınca sistem yolculuğu kapatır (endTrip).
24. Sürücü puan kazanır (DriverPointService).
25. Yolcu da etkileşimine göre puan/avantaj kazanabilir.
26. Kazanılan puanlar anlaşmalı mekanlarda kullanılabilir.

## Değişmez kurallar (hiçbir koşulda ihlal edilmez)
- Sistem uygun **olmayan** durağı asla zorla rotaya/waypoint'e eklemez.
- Harita rota **uydurmaz**. Gerçek rota Google'dan, uygunluk kararı
  backend'den gelir.
- Frontend sadece şunları gösterir: pinler, uygun sürücüler, talep durumu ve
  backend'den gelen güvenilir rota bilgisi. Kendi düz çizgisini çizmez.
- requestable=false ise rota çizilmez, buton kapalı, sebep gösterilir.

## Görev
1. Bu akışın her adımını mevcut kodda izle. Hangi adım çalışıyor, hangisi
   eksik veya yanlış — madde madde raporla.
2. Özellikle şunları doğrula:
   - Adım 1-5: "işe git/eve git" → rota alternatifleri → durak yoğunluğu →
     seçim → aktif sürüş zinciri kopuksuz mu?
   - Adım 8-13: snap + projeksiyon + yön sırası + yürüme mesafeleri doğru mu,
     uygun olmayan sürücü gerçekten kapalı mı?
   - Adım 18-19: kabul edilen yolcunun durağı navigasyona waypoint olarak
     doğru ekleniyor mu?
3. Eksikleri tamamla ama scope'u şişirme. Eğer "anlaşmalı mekanlar" (adım 26)
   veya yolcu puanı (adım 25) henüz yoksa, şimdilik TODO olarak işaretle,
   uydurma implementasyon ekleme — sor.
4. Bitince `docker compose up -d --build` ile yeniden başlat. Seed'de
   Menemen Gar → Turkcell Merkez rotası var; bununla biniş/iniş seçip
   eşleşmeyi test et. requestable kararının ve yürüme mesafelerinin doğru
   olduğunu teyit et.

Önce raporla, sonra düzeltmelere geç.
