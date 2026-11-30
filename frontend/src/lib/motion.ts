// UI animasyonlarının tek anahtarı.
// Kapatmak için: frontend/.env içine VITE_UI_ANIMATIONS=off yaz (ya da aşağıdaki sabiti false yap).
// Kapalıyken tüm animasyon CSS'i (index.css → "UI animasyonları") devre dışı kalır.
// İşletim sisteminde "hareketi azalt" açıksa animasyonlar zaten otomatik kapanır.
export const UI_ANIMATIONS_ENABLED = import.meta.env.VITE_UI_ANIMATIONS !== 'off';

const THEME_SWITCH_CLASS = 'motion-theme-switch';
const THEME_SWITCH_MS = 320;
let themeSwitchTimer: number | undefined;

export function applyMotionPreference() {
  document.documentElement.dataset.motion = UI_ANIMATIONS_ENABLED ? 'on' : 'off';
}

/** Tema/mod değişiminde renklerin bir anda değil, yumuşakça dönmesi için kısa süreli geçiş açar. */
export function runThemeSwitchTransition() {
  if (!UI_ANIMATIONS_ENABLED) {
    return;
  }
  const root = document.documentElement;
  root.classList.add(THEME_SWITCH_CLASS);
  window.clearTimeout(themeSwitchTimer);
  themeSwitchTimer = window.setTimeout(() => root.classList.remove(THEME_SWITCH_CLASS), THEME_SWITCH_MS);
}
