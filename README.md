# RescuFlow · AI-Assisted Flood Monitoring and Rescue Coordination

<!-- Add the RescuFlow logo here. -->

**RescuFlow** is an AI-assisted geospatial platform for flood monitoring, SOS reporting, and volunteer rescue coordination, developed as a Sunway University capstone project.

## 📱 Full Application

- **Citizen and Volunteer web app** · [user-web/](user-web/README.md)
- **Administrator dashboard** · [admin-web/](admin-web/)
- **Backend and AI service** · [supabase/](supabase/README.md) and [ai-service/](ai-service/README.md)

## 🎯 Application Overview

<!-- Add your application screenshot or demo image here. -->

The December 2021 Klang Valley floods highlighted a gap between seeing where flooding was happening and knowing who needed help, who was responding, and which cases were still open. RescuFlow brings these steps into one workflow. Citizens send SOS reports with a confirmed location, administrators can use AI-assisted summaries during review, and approved volunteers can claim and track missions. Each assignment has one owner to help prevent duplicate responses.

### ✨ Key Features

- 🗺️ **Flood monitoring** · View rainfall observations, river levels, weather warnings, forecasts, and evacuation centres.
- 🆘 **SOS reporting** · Submit an emergency report with a confirmed location and receive a reference once the report is saved.
- 🤖 **AI-assisted SOS review** · View a structured assessment alongside the original report when analysis is available.
- 🛟 **Volunteer missions** · Approved volunteers can claim a mission, open directions in Google Maps, and update progress through completion.
- 📍 **Rescue tracking** · Citizens can follow confirmed updates to their own SOS, from Admin review through mission progress.
- 🖥️ **Admin dashboard** · Review volunteer applications, assess SOS reports, and monitor ongoing rescue operations.

### 👥 User Roles

| Role | What they do |
| --- | --- |
| Citizen | View flood and weather information, send an SOS with a confirmed location, and track its status. |
| Volunteer | Apply for access. Once approved, accept an available rescue mission, open directions in Google Maps, and update mission progress. |
| Administrator | Review volunteer applications and SOS reports, approve or reject reports, and monitor rescue operations and flood data. |

RescuFlow saves the original SOS before acknowledging receipt. AI analysis is stored separately when available. An administrator can review the original and make a decision even when AI analysis is unavailable.

## 🏗️ Architecture

```mermaid
flowchart LR
    User["Citizen and Volunteer app"] --> Supabase["Supabase backend"]
    Admin["Admin dashboard"] --> Supabase
    Firebase["Firebase Authentication"] --> User
    Firebase --> Admin
    Supabase -->|Queues assessment| AI["FastAPI AI service"]
    AI --> OpenAI["OpenAI"]
    AI -->|Saves validated assessment| Supabase
```

### Technology Stack

| Layer | Technology and location |
| --- | --- |
| Citizen and Volunteer web app | React, Vite, and TypeScript in [user-web/](user-web/README.md) |
| Administrator web app | React, Vite, and TypeScript in [admin-web/](admin-web/) |
| Identity | Firebase Authentication for sign-in and sessions |
| Application backend | [Supabase](supabase/README.md) with PostgreSQL, private Storage, Edge Functions, and authorised Realtime updates |
| AI service | [Python, FastAPI, Pydantic, and OpenAI](ai-service/README.md), called through the trusted backend |
| Maps | Google Maps JavaScript API for the map and Google Maps for volunteer directions |

## 🚀 Getting Started

### Prerequisites

Use Node.js 24 LTS and npm for the two web apps. For AI service development, see the [Python setup guide](ai-service/README.md).

### Installation

Follow the [User Web setup guide](user-web/README.md) to configure the browser environment and start the Citizen and Volunteer app at `http://127.0.0.1:5173`.

To start the Administrator app, open a second terminal at the repository root and run:

```powershell
cd admin-web
npm install
npm run dev
```

Open `http://127.0.0.1:5174/admin/`. The Admin app reads the shared browser configuration from `user-web/`. Protected Admin operations require a provisioned reviewer account.

## 📁 Project Structure

```text
RescuFlow/
├── user-web/     Citizen and Volunteer web app
├── admin-web/    Administrator dashboard
├── supabase/     Database migrations and Edge Functions
├── ai-service/   FastAPI assessment service and worker
├── scripts/      Data update and build tools
└── docs/         Project guides and verification evidence
```

## 🔑 Key Services

### AI Service

The backend queues AI processing after an SOS is saved. FastAPI validates the assessment before it is stored for Admin review. See the [AI service guide](ai-service/README.md).

### External Integrations

| Source | Information shown |
| --- | --- |
| JPS Public Infobanjir | Observed rainfall and river water levels |
| METMalaysia | Official weather warnings |
| Open-Meteo | Weather forecasts, including hourly rain probability |
| RainViewer | Radar imagery where available |
| JKM InfoBencana | Temporary evacuation centres, also known as PPS |
| Google Flood Hub | River flood forecasts where available |

Observed conditions, forecasts, and official warnings serve different purposes. Check each layer's source and timestamp. JPS snapshot updates follow the project's pilot and manual update procedures.

## 🛠️ Development

Run `npm run build` or `npm run lint` from the relevant web app folder. The [User Web guide](user-web/README.md) also covers manual JPS rainfall and water-level updates.

## 📚 Documentation

- [Status and verification checklist](docs/RESCUE_FLOW_CHECKLIST.md) for implementation, deployment, and test evidence.
- [Folder structure](docs/Folder_Structure.md) for navigating the repository.
- [CP2 architecture handover](docs/RescuFlow_CP2_Architecture_Handover_v3.md) for design background and [AGENTS.md](AGENTS.md) for current development decisions.

## 🔐 Firebase Setup

Firebase Authentication handles sign-in for both web apps. RescuFlow uses the Firebase UID to identify the user, and trusted backend commands enforce application permissions. See the [backend setup checklist](docs/Supabase_Setup_Checklist.md).

## 🌍 API Configuration

Copy the [browser environment template](user-web/.env.example) to `user-web/.env.local` for first-time setup. The User Web and Admin apps share this configuration. Keep server credentials, including the OpenAI key and Supabase service-role key, in the server environment. See the [Google Maps setup guide](docs/Google_Maps_Setup.md).
