<div align="center">

<img src="./docs/assets/skyflow-hero.svg" alt="SkyFlow Airline Management System Hero Banner" width="100%" />

<br />

<a href="https://sky-flow-ams-react.vercel.app">
  <img src="./client/public/skyflow-logo.gif" alt="SkyFlow Animated Logo" width="84" />
</a>

### *Modern Full-Stack Airline Management, QR Boarding & Live Flight Tracking Platform*

[![React](https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=000000)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=FFFFFF)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=FFFFFF)](https://tailwindcss.com/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.2-6DB33F?style=for-the-badge&logo=springboot&logoColor=FFFFFF)](https://spring.io/projects/spring-boot)
[![Java](https://img.shields.io/badge/Java-21_LTS-ED8B00?style=for-the-badge&logo=openjdk&logoColor=FFFFFF)](https://adoptium.net/)
[![MySQL](https://img.shields.io/badge/MySQL-Clever_Cloud-4479A1?style=for-the-badge&logo=mysql&logoColor=FFFFFF)](https://www.clever-cloud.com/)

[![Leaflet](https://img.shields.io/badge/Leaflet-Live_Maps-199900?style=flat-square&logo=leaflet&logoColor=FFFFFF)](https://leafletjs.com/)
[![Stripe](https://img.shields.io/badge/Stripe-Checkout-635BFF?style=flat-square&logo=stripe&logoColor=FFFFFF)](https://stripe.com/)
[![QR Ticketing](https://img.shields.io/badge/QRCode_%26_jsQR-Gate_Scanner-0B4F8A?style=flat-square&logo=qrcode&logoColor=FFFFFF)](#qr-boarding-pass--gate-scanner)
[![Google OAuth](https://img.shields.io/badge/Google-Sign_In-EA4335?style=flat-square&logo=google&logoColor=FFFFFF)](#authentication--security)
[![Client Live](https://img.shields.io/badge/Passenger_Portal-Vercel-000000?style=flat-square&logo=vercel&logoColor=FFFFFF)](https://sky-flow-ams-react.vercel.app)
[![Admin Live](https://img.shields.io/badge/Admin_Console-Vercel-000000?style=flat-square&logo=vercel&logoColor=FFFFFF)](https://sky-flow-ams-admin.vercel.app)
[![Server Live](https://img.shields.io/badge/Spring_API-Render-46E3B7?style=flat-square&logo=render&logoColor=000000)](https://skyflow-ams-react.onrender.com)

<br />

[Explore Architecture](#-system-architecture) •
[Core Features](#-core-platform-modules) •
[Visual Showcase](#-visual-experience) •
[API Reference](#-rest-api-reference) •
[Quick Start](#-quick-start-guide) •
[Team](#-project-team)

</div>

---

## ✨ Core Platform Modules

<div align="center">
  <img src="./docs/assets/skyflow-features.svg" alt="SkyFlow Core Modules Animated Cards" width="100%" />
</div>

<br />

<div align="center">
  <img src="./docs/assets/skyflow-pipeline.svg" alt="SkyFlow End-to-End Animated Workflow" width="100%" />
</div>

---

## 🌐 Live Deployments

| Service | Platform | Live URL | Purpose |
| :--- | :--- | :--- | :--- |
| **Passenger Portal** (`client/`) | Vercel | https://sky-flow-ams-react.vercel.app | Flight search, Stripe booking, QR boarding pass, live radar & support |
| **Admin Console** (`Admin/`) | Vercel | https://sky-flow-ams-admin.vercel.app | Flight CRUD, passenger manifest, live QR gate scanner & analytics |
| **REST Backend** (`Server/`) | Render (Docker) | https://skyflow-ams-react.onrender.com | Spring Boot 4.2 + Java 21 REST API & Stripe integration |
| **Cloud Database** | Clever Cloud | Managed MySQL 8 | Shared cloud persistence for users, flights, bookings & logs |

---

## 🖼️ Visual Experience

> SkyFlow pairs an aviation-inspired dark-navy design system with smooth booking flows, destination discovery, and real-time flight operations.

<table align="center">
  <tr>
    <td align="center" width="50%">
      <img src="./client/src/assets/Hero.png" alt="SkyFlow Hero Aircraft" width="100%" />
      <br />
      <sub><b>Passenger Portal Hero</b> — Search flights, explore global routes & book in minutes</sub>
    </td>
    <td align="center" width="50%">
      <img src="./client/src/assets/help_bento_plane.jpg" alt="SkyFlow Airport Operations" width="100%" />
      <br />
      <sub><b>24/7 Support & Operations</b> — Instant help center, FAQs & support ticket tracking</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="./client/src/assets/destination_azure.jpg" alt="Azure Coast Destination" width="100%" />
      <br />
      <sub><b>Curated Destinations</b> — Azure Coast</sub>
    </td>
    <td align="center" width="33%">
      <img src="./client/src/assets/destination_alpine.jpg" alt="Alpine Escape Destination" width="100%" />
      <br />
      <sub><b>Seasonal Highlights</b> — Alpine Peaks</sub>
    </td>
    <td align="center" width="33%">
      <img src="./client/src/assets/destination_crimson.jpg" alt="Crimson Dunes Destination" width="100%" />
      <br />
      <sub><b>Travel Inspiration</b> — Crimson Dunes</sub>
    </td>
  </tr>
</table>

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph FE["Frontend Apps (React 19 + Vite)"]
        C["Passenger Portal\n(client/ :5173)"]
        A["Admin Console\n(Admin/ :5174)"]
    end

    subgraph BE["Backend Server (Spring Boot 4.2 + Java 21)"]
        API["REST Controllers\n/api/auth, /flights, /bookings\n/payments, /support, /admin/*"]
        SEC["BCrypt + CORS\nDocument & Fare Validator"]
    end

    subgraph EXT["External Integrations & Cloud DB"]
        DB[("Clever Cloud MySQL\nusers, google_users, flights\nairports, bookings, logs, tickets")]
        STR["Stripe Checkout\nPayment Gateway"]
        GOO["Google OAuth\n1-Click Sign-In"]
    end

    C -- "JSON / HTTPS" --> API
    A -- "JSON / HTTPS" --> API
    API --> SEC
    SEC --> DB
    API --> STR
    C --> GOO
```

---

## 🧩 Detailed Capabilities

<table>
<tr>
<td width="50%" valign="top">

### 🛫 Passenger Portal (`client/`)
- **Landing Page (`/`)**: Hero search bar, curated destinations, seasonal offers & responsive navbar.
- **Flights & Booking (`/flights`)**: Search by origin, destination, date & passengers; filter by price, stops & timing; 4-step booking wizard (`Flight Details → Traveller Info → Stripe Payment → Confirmed PNR`).
- **My Bookings & QR Pass (`/bookings`, `/boarding-pass`)**: Search/filter trips, view live status, cancel tickets, and generate scannable **QR Boarding Passes** (`qrcode`).
- **Live Flight Tracker (`/track`)**: Scans currently airborne flights automatically every 30s and plots live flight routes, airport pins & progress % on an interactive **Leaflet** map.
- **Help Center & Profile (`/help`, `/profile`)**: Searchable FAQ accordion, topic bento grid, support ticket submission & Google/Email authentication.

</td>
<td width="50%" valign="top">

### 🛡️ Admin Console (`Admin/`)
- **Admin Dashboard (`/admin/dashboard`)**: Real-time KPIs, flight status overview, recent bookings & quick actions.
- **Flight Admin (`/admin/flights`)**: Create, edit, and delete flights, manage layover stops, seat pricing & flight status (`On Time`, `Delayed`, `Landed`).
- **Admin Bookings (`/admin/bookings`)**: Inspect booked flights vs. ended flights, view passenger manifests & manual check-in toggle.
- **Gate QR Ticket Scanner (`/admin/scanner`)**: Live webcam QR scanner (`jsqr`) that filters by gate/flight, verifies PNRs in real time, checks passengers in & records audit logs.
- **Users & Settings (`/admin/users`, `/admin/settings`)**: Manage registered & Google users and configure admin preferences.

</td>
</tr>
</table>

---

## 🔌 REST API Reference

<details>
<summary><b>Click to expand all Spring Boot API endpoints</b></summary>

| Domain | Base Path | Key Endpoints |
| :--- | :--- | :--- |
| **Auth** | `/api/auth` | `GET /health`, `GET /users`, `POST /register`, `POST /login`, `POST /google`, `PUT /profile` |
| **Flights** | `/api/flights` | `GET /`, `GET /{flightNumber}` |
| **Airports** | `/api/airports` | `GET /`, `GET /{iata}` |
| **Bookings** | `/api/bookings` | `GET /`, `GET /pnr/{pnr}`, `POST /` |
| **Payments** | `/api/payments` | `GET /config`, `POST /create-checkout-session`, `POST /confirm-session` |
| **Support** | `/api/support` | `POST /tickets`, `GET /tickets`, `GET /tickets/user/{email}` |
| **Admin Auth** | `/api/admin/auth` | `POST /login` |
| **Admin Flights** | `/api/admin/flights` | `GET /`, `POST /`, `PUT /{id}`, `PATCH /{id}/status`, `DELETE /{id}` |
| **Admin Bookings** | `/api/admin/bookings` | `GET /`, `GET /logs`, `POST /scan`, `PATCH /{id}/check-in`, `PATCH /{id}/status`, `DELETE /{id}` |
| **Admin Airports** | `/api/admin/airports` | `GET /` |

</details>

---

## 📁 Project Structure

```text
SkyFlow-AMS-react/
├── client/                  # React 19 + Vite + Tailwind CSS Passenger Portal
│   ├── public/              # Animated skyflow-logo.gif & static assets
│   └── src/
│       ├── pages/           # Landing, Flights, TrackFlight, MyBookings, BoardingPass, Help, Profile
│       ├── components/      # Modular FlightHeader, FlightResults, LiveFlightTracker, LoginSidebar
│       └── services/        # REST API clients (authApi, flightApi, bookingApi, airportApi)
├── Admin/                   # React 19 + Vite + Lucide Admin Command Console
│   └── src/
│       ├── pages/           # AdminDashboard, AdminFlights, AdminBookings, AdminScanner, AdminUsers, AdminSettings
│       ├── context/         # AdminFlightsContext & AdminBookingsContext
│       └── services/        # Admin API clients (adminFlightsApi, adminBookingsApi, adminUsersApi)
├── Server/                  # Spring Boot 4.2 + Java 21 + JPA Backend
│   └── src/main/java/com/skyflow/server/
│       ├── auth/            # Email/Password + Google OAuth + BCrypt
│       ├── flight/          # Public Flight catalog & search
│       ├── airport/         # Airport catalog & coordinates for Leaflet radar
│       ├── booking/         # PNR generation, document validation & check-in
│       ├── payment/         # Stripe Checkout session creation & verification
│       ├── support/         # Customer support ticket persistence
│       └── admin/           # Admin controllers, check-in logs & QR scan verification
└── docs/assets/             # Animated SVG banners & workflow diagrams for documentation
```

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js** `v18+`
- **Java 21 LTS** (Maven Wrapper `mvnw` is included in `Server/`)

> [!NOTE]
> The backend is pre-configured to connect to the shared **Clever Cloud MySQL** database, so no local MySQL installation is required.

### 1. Start the Spring Boot Backend (`:8080`)
```powershell
cd Server
.\mvnw.cmd spring-boot:run
```
- API Health Check: `http://localhost:8080/api/auth/health`
- Registered Users: `http://localhost:8080/api/auth/users`

### 2. Start the Passenger Portal (`:5173`)
```powershell
cd client
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

### 3. Start the Admin Console
```powershell
cd Admin
npm install
npm run dev
```

<details>
<summary><b>Shared Cloud Database Reference (Clever Cloud MySQL)</b></summary>

- **Host**: `bfqi1o7y16bhcle8bt1n-mysql.services.clever-cloud.com`
- **Port**: `3306`
- **Schema**: `bfqi1o7y16bhcle8bt1n`
- **Pool Tuning**: HikariCP `maximum-pool-size=2` (optimized for Clever Cloud's 5-connection free tier limit; close external DB GUI tools when idle).

</details>

---

## 👥 Project Team

> Developed as an **MCA Major Project** at **Chitkara University**.

| Member | Roll Number | Role | Core Contributions |
| :--- | :--- | :--- | :--- |
| **Chirag** | `2610987008` | **Team Lead** | Landing Page, Flights Search & Booking, My Bookings (QR System), Admin Bookings, Ticket Scanner System, Flight Admin |
| **Raghav** | `2610987041` | **Member** | Help & Support Section, Google Auth (`authgoogle`), Admin Dashboard, Admin Users, Admin Settings |
| **Aman** | `2610987004` | **Member** | My Bookings UI & Flow, Connecting Frontend & Backend REST APIs |
| **Nitish** | `2610987049` | **Member** | Live Flight Tracking System (Interactive Leaflet Map & Airborne Scanner) |

---

<div align="center">
  <img src="./docs/assets/skyflow-footer.svg" alt="SkyFlow Animated Footer Banner" width="100%" />
</div>
