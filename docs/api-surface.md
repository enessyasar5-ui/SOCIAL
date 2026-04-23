# API Surface

All protected endpoints require a bearer token from `POST /api/auth/login`.

## Auth

- `POST /api/auth/register`
- `POST /api/auth/login`

## Profile

- `GET /api/me`
- `PATCH /api/me/context`

## Events

- `GET /api/events?context=INDIVIDUAL|COMPANY`
- `GET /api/events/{id}`
- `POST /api/events`

## Reservations

- `POST /api/reservations/events/{eventId}`
- `GET /api/reservations`
- `GET /api/reservations/{id}`

## Payments

- `POST /api/payments/checkout/init?reservationId={id}`
- `POST /api/payments/webhooks/iyzico`

## Subscriptions

- `GET /api/subscriptions/plans`
- `POST /api/subscriptions/checkout/init`

## Stops

- `GET /api/stops?context=INDIVIDUAL|COMPANY`
- `POST /api/stops/suggestions`

## Routes

- `GET /api/routes?context=INDIVIDUAL|COMPANY`
- `POST /api/routes/preview`
- `POST /api/routes`
- `POST /api/routes/requests`
- `PATCH /api/routes/requests/{id}/status?status=APPROVED|COMPLETED|REJECTED|CANCELLED`

Route preview and route offer responses now include:

- `routeDistanceMeters`
- `routeDurationSeconds`
- `routingProvider`
- `routePath[]` with `{ latitude, longitude }`

## Drivers

- `GET /api/drivers/me`
- `POST /api/drivers/applications`
- `PATCH /api/drivers/applications/{id}/status?status={value}`
- `POST /api/drivers/me/point-redemptions`

## Admin-like basic entities

- `GET /api/users`
- `GET /api/users/{id}`
- `POST /api/users`
- `GET /api/venues`
- `GET /api/venues/{id}`
- `POST /api/venues`

## Demo flow

1. Login with a seeded account.
2. Read `/api/me`.
3. List events.
4. Create a reservation.
5. Initialize payment or subscription checkout.
6. List stops and routes.
7. Create ride requests or stop suggestions.
