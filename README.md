# Social

Backend-first Spring Boot project for a social, events, and shared transport product. The current codebase already covers auth, events, reservations, subscriptions, driver flows, stops, and route offers. The next milestone is to put a real frontend on top of this API without losing the ability to iterate quickly with AI help.

## Current state

- Full-stack demo baseline. Spring Boot backend and a Vite + React frontend now live in the same repository.
- Database: MySQL
- Runtime: Java 21
- Build: Maven
- Auth: JWT bearer token
- Seed data: enabled on startup through `SocialApplication`

## Project layout

- `src/main/java/com/startup/social`: application code
- `src/main/resources`: Spring Boot config
- `frontend`: React investor-demo frontend
- `AGENTS.md`: short AI map for repo-specific guidance
- `docs/api-surface.md`: endpoint and flow summary
- `docs/architecture.md`: system shape and domain map
- `docs/ai-handoff.md`: rules and context for another AI
- `docs/design-tokens.md`: UI palette and product tone
- `docs/roadmap.md`: current phase and next work
- `docs/task-template.md`: copyable task format for another AI
- `scripts/maven.ps1`: local Maven wrapper for Windows
- `scripts/run-backend.ps1`: starts the backend with local settings

## Environment variables

Copy `.env.example` into your own shell environment or IntelliJ Run Configuration.

- `APP_DB_URL`
- `APP_DB_USERNAME`
- `APP_DB_PASSWORD`
- `APP_PORT`
- `APP_CORS_ALLOWED_ORIGINS`
- `APP_JWT_SECRET`
- `APP_JPA_DDL_AUTO`
- `APP_JPA_SHOW_SQL`

## Quick start (Docker, recommended)

Tek komutla MySQL + backend + frontend ayağa kalkar. Tek yapman gereken iki Google Maps API key'i bir `.env` dosyasına yazmak.

1. `.env` dosyasını proje kökünde oluştur:
   ```
   APP_GOOGLE_MAPS_API_KEY=<backend key — Roads + Routes API açık>
   VITE_GOOGLE_MAPS_API_KEY=<frontend key — Maps JavaScript API açık, http://localhost:5173/* referrer'a eklenmiş>
   ```
2. Çalıştır:
   ```bash
   docker compose up --build
   ```
3. Tarayıcıda `http://localhost:5173` aç.

Hazır demo hesaplar (seed):
- `demo@kordsa.com` / `123456` (yolcu)
- `driver@kordsa.com` / `123456` (sürücü, aktif rota tanımlı)

Durdurmak için `docker compose down` (verileri korur), tamamen silmek için `docker compose down -v`.

## Local run (without Docker)

Windows PowerShell:

```powershell
$env:APP_DB_PASSWORD='your-mysql-password'
.\scripts\run-backend.ps1
```

Build only:

```powershell
$env:APP_DB_PASSWORD='your-mysql-password'
.\scripts\maven.ps1 clean compile
```

Frontend development server:

```powershell
cd frontend
npm install
npm run dev
```

LAN test on another device:

```powershell
# Backend
$env:APP_DB_PASSWORD='your-mysql-password'
.\scripts\run-backend.ps1

# Frontend
cd frontend
npm run dev
```

Then open `http://<your-computer-ip>:5173` from a phone or another laptop on the same Wi-Fi.
The frontend will call `http://<your-computer-ip>:8080` automatically unless `VITE_API_BASE_URL` is set.

## Demo accounts

Seeded on startup:

- `demo@kordsa.com` / `123456`
- `driver@kordsa.com` / `123456`

## Priority next steps

1. Replace direct entity request bodies in some controllers with dedicated request DTOs.
2. Add a thin automated test layer for auth, event listing, and reservation flow.
3. Add demo-safe empty states and walkthrough notes for every key screen.
4. Tighten frontend data refresh and edge-case handling.
5. Add Swagger/OpenAPI for faster AI onboarding.
