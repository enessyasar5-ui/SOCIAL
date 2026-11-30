// Atla! marka sabitleri.
// CSS değişkeni kullanılamayan yerler (Google Maps marker/çizgi renkleri gibi) için düz hex.
// Ekran renkleri için index.css'teki var(--ana) vb. kullan; buradaki değerler onlarla aynı tutulmalı.
// Kaynak: docs/design-tokens.md

export const APP_NAME = 'Atla!';

export const BRAND = {
  ana: '#557A2B', // marka yeşili — rota, biniş noktası, ana işaretler
  ikincil: '#3F5C1F', // koyu zeytin — sen / sürücü konumu noktası
  vurgu: '#F2B33D', // güneş sarısı — yolcu talep (intent) noktaları
  murekkep: '#1B2116', // varış / iş / hedef noktası
  amber: '#B7790A', // başlangıç / ev noktası (beyaz etiket okunur)
  pasif: '#A3A79C', // seçili olmayan pin
  alternatif: '#9AA092', // alternatif rota çizgisi
  haritaZemin: '#F2F2EE', // harita yüklenirken görünen zemin
} as const;
