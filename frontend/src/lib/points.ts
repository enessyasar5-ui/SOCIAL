// Puan para birimi markası.
// Puan adı tek bu sabitten gelir; değiştirmek için yalnızca bunu değiştir
// (çeviriler {POINT_BRAND} yer tutucusunu kullanır).
export const POINT_BRAND = 'Atla Puan';

// Sabit kur: 1 Atla Puan = 1.8 TL (örn. 90 TL ≈ 50 Atla Puan).
export const TL_PER_POINT = 1.8;

/** TL tutarını Atla Puan karşılığına çevirir (en yakın tam sayıya yuvarlar). */
export function toPoints(tlAmount: number): number {
  if (!Number.isFinite(tlAmount) || tlAmount <= 0) return 0;
  return Math.max(1, Math.round(tlAmount / TL_PER_POINT));
}

/** "50 Atla Puan" biçiminde yazar. */
export function formatPoints(points: number): string {
  return `${Math.round(points).toLocaleString('tr-TR')} ${POINT_BRAND}`;
}

/** TL tutarının puan karşılığını "50 Atla Puan" biçiminde yazar. */
export function pointsFromTl(tlAmount: number): string {
  return formatPoints(toPoints(tlAmount));
}
