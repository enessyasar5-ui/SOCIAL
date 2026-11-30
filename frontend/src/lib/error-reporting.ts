import { api } from './api';

/**
 * Tarayıcı hatalarını backend loguna gönderir (özellik: error-reporting, docs/features/README.md).
 * Aynı hata bir oturumda bir kez gönderilir; en fazla 20 hata. Kişisel veri (token, form içeriği) gönderilmez.
 */
const sent = new Set<string>();
const MAX_PER_SESSION = 20;

function send(message: string, source: string, stack?: string) {
  const key = `${message}|${source}`;
  if (sent.has(key) || sent.size >= MAX_PER_SESSION) return;
  sent.add(key);
  api
    .post('/api/client-errors', {
      message: message.slice(0, 300),
      source: source.slice(0, 200),
      page: window.location.pathname,
      stack: stack?.slice(0, 1500),
    })
    .catch(() => undefined);
}

export function installErrorReporting() {
  window.addEventListener('error', (event) => {
    send(event.message || 'error', `${event.filename ?? ''}:${event.lineno ?? ''}`, event.error?.stack);
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason as { message?: string; stack?: string } | undefined;
    // Ağ hataları (axios) zaten ekranda gösteriliyor; yalnızca kod hatalarını gönder
    if ((reason as { isAxiosError?: boolean })?.isAxiosError) return;
    send(reason?.message ?? String(event.reason), 'unhandledrejection', reason?.stack);
  });
}
