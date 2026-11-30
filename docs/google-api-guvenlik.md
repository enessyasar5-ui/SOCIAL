# Google API anahtarı — güvenlik ve fatura koruması

Uygulama Google'ın şu servislerini kullanır: Maps JavaScript (harita), Routes (rota + yürüme mesafesi),
Roads (yola oturtma), Places (adres arama), Geocoding (adres ↔ koordinat).

## Kodda olan koruma
`GoogleApiBudget`: her servis için günlük çağrı üst sınırı. Sınıra gelinince uygulama çökmez; kuş uçuşu
mesafe ve düz çizgi rotaya düşer, log'a `daily limit reached` yazar. Sayaç her gece 00:00'da (İstanbul) sıfırlanır.

| Ayar (`.env`) | Varsayılan | Ne sayar |
|---|---|---|
| `APP_GOOGLE_DAILY_LIMIT_ROUTES` | 3000 | rota çizme (sürücü rota yayınlar / eski rota adımı kurtarma) |
| `APP_GOOGLE_DAILY_LIMIT_WALKING` | 3000 | gerçek yürüme mesafesi (yolcu sürücü arar) |
| `APP_GOOGLE_DAILY_LIMIT_ROADS` | 3000 | konumu yola oturtma |
| `APP_GOOGLE_DAILY_LIMIT_PLACES` | 2000 | adres arama / adres çözme |

0 = sınırsız. Pilot ölçeğinde bu sayılar ücretsiz kotanın altında kalır (bkz. Google Maps fiyatlandırması:
SKU başına aylık ücretsiz kota).

## Senin yapman gerekenler (Google Cloud Console — koddan yapılamaz)

1. **Anahtarı yenile (rotasyon).** Eski anahtar git geçmişinde bir dönem açıkta kaldı.
   *APIs & Services → Credentials → anahtar → Rotate key* (ya da yeni anahtar oluştur, eskisini sil).
   Yeni anahtarı yalnızca `.env` dosyasına yaz (`APP_GOOGLE_MAPS_API_KEY`, frontend için `VITE_GOOGLE_MAPS_API_KEY`).
2. **İki ayrı anahtar kullan:**
   - *Tarayıcı anahtarı* (frontend, Maps JavaScript): **Application restrictions → Websites**:
     yayın alan adın (`https://atla.app/*` gibi), `http://localhost:5173/*`. Tünel kullanıyorsan `https://*.trycloudflare.com/*`.
     **API restrictions**: yalnızca *Maps JavaScript API*.
   - *Sunucu anahtarı* (backend): **Application restrictions → IP addresses**: sunucunun çıkış IP'si.
     **API restrictions**: *Routes API, Roads API, Places API (New), Geocoding API*.
3. **Kota sınırı:** *APIs & Services → (her API) → Quotas* → günlük istek sınırını kodaki sınırın biraz üstüne çek.
4. **Bütçe alarmı:** *Billing → Budgets & alerts → Create budget*: aylık ör. 20 USD, %50 / %90 / %100'de e-posta.
5. Bittiğinde uygulamayı yeniden başlat ve haritanın açıldığını, sürücü aramanın çalıştığını kontrol et.
