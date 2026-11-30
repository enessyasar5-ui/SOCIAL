// sockjs-client (STOMP/WebSocket) Node'un `global` değişkenini bekliyor; tarayıcıda tanımsız.
// Ayrı dosyada: CSP satır içi betiklere izin vermiyor.
window.global = window.global || window;
