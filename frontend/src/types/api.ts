export type AppMode = 'individual' | 'corporate';
export type ThemeMode = 'light' | 'dark';
export type Language = 'TR' | 'EN';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  phone: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}

export interface ProfileResponse {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  activeContext: 'INDIVIDUAL' | 'COMPANY';
  companyId?: number;
  companyName?: string;
  department?: string;
  employeeTitle?: string;
  driverStatus: string;
  driverRewardProgramEnabled: boolean;
  driverRewardPointBalance: number;
  driverRewardPointsPerPassenger: number;
  driverPointValueInTry: number;
  subscriptionStatus: string;
}

export interface EventStage {
  id: string;
  title: string;
  venue: string;
  startTime: string;
  endTime?: string;
  note: string;
  transfer?: string;
}

export interface EventResponse {
  id: number;
  title: string;
  description: string;
  imageUrl?: string;
  eventDate: string;
  capacity: number;
  prepaidAmount: number;
  venueId?: number;
  venueName?: string;
  companyId?: number;
  companyName?: string;
  context: 'INDIVIDUAL' | 'COMPANY';
  visibility: string;
  paymentMode: string;
  highlight?: string;
  chainLabel?: string;
  stages?: EventStage[];
}

export interface VenueResponse {
  id: number;
  name: string;
  address: string;
  contactEmail: string;
  acceptsDriverPoints: boolean;
  pointValueInTry: number;
}

export interface ReservationResponse {
  id: number;
  status: string;
  createdAt: string;
  userName: string;
  eventTitle: string;
  venueName: string;
  paymentRequired: boolean;
  amountToPay: number;
}

export interface VirtualStopResponse {
  id?: number;
  name: string;
  stopType: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  active: boolean;
  companyId?: number;
  companyName?: string;
  eventId?: number;
  eventTitle?: string;
}

export interface RouteOfferResponse {
  id: number;
  context: 'INDIVIDUAL' | 'COMPANY';
  driverId?: number;
  driverName: string;
  companyName?: string | null;
  originStopId: number;
  originStopName: string;
  originLatitude: number;
  originLongitude: number;
  destinationStopId: number;
  destinationStopName: string;
  destinationLatitude: number;
  destinationLongitude: number;
  departureTime: string;
  availableSeats: number;
  companyOnly: boolean;
  routeDistanceMeters?: number | null;
  routeDurationSeconds?: number | null;
  routingProvider?: string | null;
  routePath?: RoutePreviewPoint[];
  notes?: string | null;
}

export interface RouteDraftPayload {
  context: 'INDIVIDUAL' | 'COMPANY';
  departureTime: string;
  originStopId: number;
  destinationStopId: number;
  availableSeats: number;
  companyOnly: boolean;
  eventId?: number;
  selectedAlternativeIndex?: number;
  notes?: string;
}

export interface RoutePreviewPayload {
  context: 'INDIVIDUAL' | 'COMPANY';
  originStopId: number;
  destinationStopId: number;
}

export interface RouteOfferCreatePayload extends RouteDraftPayload {}

export interface RoutePreviewPoint {
  latitude: number;
  longitude: number;
}

export interface RoutePreviewAlternative {
  id?: string;
  label?: string;
  routeDistanceMeters?: number | null;
  routeDurationSeconds?: number | null;
  routingProvider?: string | null;
  routePath?: RoutePreviewPoint[];
  polyline?: RoutePreviewPoint[];
  estimatedDistanceKm?: number;
  estimatedDurationMinutes?: number;
  recommended?: boolean;
}

export interface RoutePreviewStop {
  id?: number;
  name: string;
  latitude: number;
  longitude: number;
}

export interface RoutePreviewResponse {
  context?: 'INDIVIDUAL' | 'COMPANY';
  departureTime?: string;
  availableSeats?: number;
  companyOnly?: boolean;
  originStopId?: number;
  originStopName?: string;
  originLatitude?: number;
  originLongitude?: number;
  destinationStopId?: number;
  destinationStopName?: string;
  destinationLatitude?: number;
  destinationLongitude?: number;
  routeDistanceMeters?: number;
  routeDurationSeconds?: number;
  routingProvider?: string;
  routePath?: RoutePreviewPoint[];
  estimatedDistanceKm?: number;
  estimatedDurationMinutes?: number;
  polyline?: RoutePreviewPoint[];
  selectedAlternativeIndex?: number;
  alternatives?: RoutePreviewAlternative[];
  routeAlternatives?: RoutePreviewAlternative[];
}

export interface RideRequestCreatePayload {
  routeOfferId: number;
  requestedSeats: number;
  originStopId?: number;
  destinationStopId?: number;
}

export type RideRequestScope = 'driver' | 'passenger';

export interface RideRequestResponse {
  id: number;
  routeOfferId: number;
  routeContext: 'INDIVIDUAL' | 'COMPANY';
  routeDepartureTime?: string;
  companyName?: string | null;
  status: string;
  driverId?: number;
  driverName: string;
  passengerId?: number;
  passengerName: string;
  routeOriginStopId: number;
  routeOriginStopName: string;
  routeOriginLatitude: number;
  routeOriginLongitude: number;
  routeDestinationStopId: number;
  routeDestinationStopName: string;
  routeDestinationLatitude: number;
  routeDestinationLongitude: number;
  originStopId: number;
  originStopName: string;
  originLatitude: number;
  originLongitude: number;
  destinationStopId: number;
  destinationStopName: string;
  destinationLatitude: number;
  destinationLongitude: number;
  requestedSeats: number;
  createdAt: string;
  driverRewardPointsAwarded: number;
  driverRewardPointBalance: number;
}

export interface StopSuggestionPayload {
  name: string;
  latitude: number;
  longitude: number;
  reason: string;
}

export interface PackageOption {
  id: string;
  name: string;
  detail: string;
  price: number;
  recommended?: boolean;
}
