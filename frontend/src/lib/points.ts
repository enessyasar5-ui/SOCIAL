// Puan para birimi markası.
// NOT: "Nexo" yarışma için geçici isim — yarışma sonrası tek bu sabiti
// değiştirerek ("Social Puan" vb.) tüm uygulama yeniden markalanır.
export const POINT_BRAND = 'Nexo Puan';

// Sabit kur: 1 Nexo Puan = 1.8 TL (örn. 90 TL ≈ 50 Nexo Puan).
export const TL_PER_POINT = 1.8;

/** TL tutarını Nexo Puan karşılığına çevirir (en yakın tam sayıya yuvarlar). */
export function toPoints(tlAmount: number): number {
  if (!Number.isFinite(tlAmount) || tlAmount <= 0) return 0;
  return Math.max(1, Math.round(tlAmount / TL_PER_POINT));
}

/** "50 Nexo Puan" biçiminde yazar. */
export function formatPoints(points: number): string {
  return `${Math.round(points).toLocaleString('tr-TR')} ${POINT_BRAND}`;
}

/** TL tutarının puan karşılığını "50 Nexo Puan" biçiminde yazar. */
export function pointsFromTl(tlAmount: number): string {
  return formatPoints(toPoints(tlAmount));
}
