import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useAppStore } from '../store/app-store';

let stompClient: Client | null = null;

function getBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (configured) return configured;
  return `${window.location.protocol}//${window.location.hostname}:8080`;
}

export function getStompClient(): Client {
  if (stompClient) return stompClient;

  const client = new Client({
    webSocketFactory: () => new SockJS(`${getBaseUrl()}/ws`),
    reconnectDelay: 5_000,
    onStompError: (frame) => {
      console.error('STOMP error', frame);
    },
  });
  // connectHeaders bir OBJE olmalı (fonksiyon değil). Fonksiyon verilince @stomp/stompjs
  // onu yok sayar ve CONNECT frame'ine Authorization gitmez → backend bağlantıyı reddeder.
  // beforeConnect ile her (yeniden)bağlanıştan önce taze token ile set ediyoruz.
  client.beforeConnect = () => {
    client.connectHeaders = { Authorization: `Bearer ${useAppStore.getState().token ?? ''}` };
  };
  stompClient = client;

  return stompClient;
}

export function disconnectStomp() {
  if (stompClient?.active) {
    stompClient.deactivate();
  }
  stompClient = null;
}
