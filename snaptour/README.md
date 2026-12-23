# SnapTicket

SnapTicket is a responsive travel and ticket discovery app for movies, buses, rail journeys, hotels, rentals, tours, and local places. Its interface includes a travel-first route search, curated trip cards, service listings, and step-by-step booking flows.

## Features

- Browse sample movie listings and continue through movie preferences, theatre, showtime, seats, ticket-holder details, and booking review.
- Search sample bus routes and choose seats and passenger details.
- Browse sample hotel listings, set check-in and check-out dates, choose a room type, and enter lead guest details.
- Set a sample rental duration and browse tour-package listings.
- Search nearby listings after granting location permission, or continue with a manual city search.
- Explore nearby places on an OpenStreetMap-powered Leaflet map.
- Switch between light and dark themes and choose English, Hindi, or Kannada for translated navigation and service labels.
- Sign in with phone OTP and review or cancel saved bookings.

## Important availability and payment notes

Catalogue entries, movie theatres, showtimes, and seat layouts are sample data. They are not connected to live provider inventory. Bus and hotel catalogue prices are sample prices.

SnapTicket is **not connected to Indian Railways or IRCTC**. The train screen offers sample route suggestions and a link to the [official IRCTC train search](https://www.irctc.co.in/nget/train-search); live schedules, fares, seat availability, and train bookings are not handled by SnapTicket.

There is no payment gateway, payment verification, issued QR ticket, or live vendor inventory. Saving a booking uses the existing API and marks it `PENDING_PAYMENT`; it is not a paid or confirmed ticket. The demo hotel room choice and stay dates are part of the frontend flow and are not currently stored as room reservations by the backend.

## Run locally

### Backend

```powershell
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

Phone sign-in uses Twilio Verify. Copy `backend/.env.example` to `backend/.env` and configure `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_VERIFY_SERVICE_SID`. Phone numbers must include a country code, for example `+919876543210`. Bus bookings require the lead traveller's name and phone number.

The local development `.env` may enable a demo OTP for the configured test phone. Demo access is disabled in `.env.example`. Keep `.env` private and do not commit credentials. Set `JWT_SECRET` to keep tokens valid across backend restarts. SQLite is the default database; set `DATABASE_URL` to use another SQLAlchemy-compatible database.

The backend seeds sample listings on startup and adds missing sample catalogue entries to an existing database. Restart the backend after updating the seed data.

### Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

## Project structure

- `frontend/` — React, TypeScript, Vite, Leaflet, and application styles.
- `backend/` — FastAPI, SQLAlchemy models, OTP authentication, listing and booking APIs.
- `backend/snaptour.db` — local SQLite database when using the default configuration.
