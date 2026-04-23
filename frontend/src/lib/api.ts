import axios from 'axios';
import { useAppStore } from '../store/app-store';
import type {
  AppMode,
  EventResponse,
  LoginPayload,
  LoginResponse,
  ProfileResponse,
  RideRequestCreatePayload,
  RideRequestResponse,
  RideRequestScope,
  RouteOfferCreatePayload,
  RouteOfferResponse,
  RoutePreviewPayload,
  RoutePreviewResponse,
  RegisterPayload,
  ReservationResponse,
  StopSuggestionPayload,
  VenueResponse,
  VirtualStopResponse,
} from '../types/api';

interface FetchRoutesOptions {
  nearLatitude?: number;
  nearLongitude?: number;
  radiusKm?: number;
}

const contextMap: Record<AppMode, 'INDIVIDUAL' | 'COMPANY'> = {
  individual: 'INDIVIDUAL',
  corporate: 'COMPANY',
};

function resolveDefaultApiBaseUrl() {
  if (typeof window !== 'undefined') {
    const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
    return `${protocol}//${window.location.hostname}:8080`;
  }

  return 'http://localhost:8080';
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? resolveDefaultApiBaseUrl(),
});

api.interceptors.request.use((config) => {
  const token = useAppStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;

    if (status === 401) {
      useAppStore.getState().logout();
      if (typeof window !== 'undefined' && window.location.pathname !== '/auth') {
        window.location.assign('/auth');
      }
    }

    return Promise.reject(error);
  },
);

export async function login(payload: LoginPayload) {
  const { data } = await api.post<LoginResponse>('/api/auth/login', payload);
  return data;
}

export async function register(payload: RegisterPayload) {
  const { data } = await api.post<string>('/api/auth/register', payload);
  return data;
}

export async function fetchProfile() {
  const { data } = await api.get<ProfileResponse>('/api/me');
  return data;
}

export async function updateContext(mode: AppMode) {
  const { data } = await api.patch<ProfileResponse>('/api/me/context', {
    activeContext: contextMap[mode],
  });
  return data;
}

export async function fetchEvents(mode: AppMode) {
  const { data } = await api.get<EventResponse[]>('/api/events', {
    params: { context: contextMap[mode] },
  });
  return data;
}

export async function fetchEventDetail(eventId: number) {
  const { data } = await api.get<EventResponse>(`/api/events/${eventId}`);
  return data;
}

export async function fetchVenues() {
  const { data } = await api.get<VenueResponse[]>('/api/venues');
  return data;
}

export async function fetchReservations() {
  const { data } = await api.get<ReservationResponse[]>('/api/reservations');
  return data;
}

export async function createReservation(eventId: number) {
  const { data } = await api.post<ReservationResponse>(`/api/reservations/events/${eventId}`);
  return data;
}

export async function fetchRoutes(mode: AppMode, options?: FetchRoutesOptions) {
  const { data } = await api.get<RouteOfferResponse[]>('/api/routes', {
    params: {
      context: contextMap[mode],
      nearLatitude: options?.nearLatitude,
      nearLongitude: options?.nearLongitude,
      radiusKm: options?.radiusKm,
    },
  });
  return data;
}

export async function previewRoute(payload: RoutePreviewPayload) {
  const { data } = await api.post<RoutePreviewResponse>('/api/routes/preview', payload);
  return data;
}

export async function createRoute(payload: RouteOfferCreatePayload) {
  const { data } = await api.post<RouteOfferResponse>('/api/routes', payload);
  return data;
}

export async function createRideRequest(payload: RideRequestCreatePayload) {
  const { data } = await api.post<RideRequestResponse>('/api/routes/requests', payload);
  return data;
}

export async function fetchRideRequests(scope: RideRequestScope) {
  const { data } = await api.get<RideRequestResponse[]>('/api/routes/requests', {
    params: { scope },
  });
  return data;
}

export async function updateRideRequestStatus(rideRequestId: number, status: string) {
  const { data } = await api.patch<RideRequestResponse>(`/api/routes/requests/${rideRequestId}/status`, null, {
    params: { status },
  });
  return data;
}

export async function fetchStops(mode: AppMode) {
  const { data } = await api.get<VirtualStopResponse[]>('/api/stops', {
    params: { context: contextMap[mode] },
  });
  return data;
}

export async function createStopSuggestion(payload: StopSuggestionPayload) {
  const { data } = await api.post<VirtualStopResponse>('/api/stops/suggestions', payload);
  return data;
}
