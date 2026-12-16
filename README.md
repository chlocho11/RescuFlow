# RescuFlow

**RescuFlow** is an AI-assisted geospatial platform for flood monitoring, SOS reporting, and volunteer rescue coordination, developed as a Sunway University capstone project.

<!-- Add the RescuFlow project image here. -->

## Project overview

The December 2021 Klang Valley floods highlighted a gap between seeing where flooding was happening and knowing who needed help, who was responding, and which cases were still open. RescuFlow brings these steps into one workflow. Citizens send SOS reports with a confirmed location, administrators can use AI-assisted summaries during review, and approved volunteers can claim and track missions. Each assignment has one owner to help prevent duplicate responses.

## User roles

| Role | What they do |
| --- | --- |
| Citizen | View flood and weather information, send an SOS with a confirmed location, and track its status. |
| Volunteer | Apply for access. Once approved, accept an available rescue mission, open directions in Google Maps, and update mission progress. |
| Administrator | Review volunteer applications and SOS reports, approve or reject reports, and monitor rescue operations and flood data. |

RescuFlow saves the original SOS before acknowledging receipt. AI analysis is stored separately when available. An administrator can review the original and make a decision even when AI analysis is unavailable.

## Technology and project structure

| Layer | Technology and location |
| --- | --- |
| Citizen and Volunteer web app | React, Vite, and TypeScript in [user-web/](user-web/README.md) |
| Administrator web app | React, Vite, and TypeScript in [admin-web/](admin-web/) |
| Identity | Firebase Authentication for sign-in and sessions |
| Application backend | [Supabase](supabase/README.md) with PostgreSQL, private Storage, Edge Functions, and authorised Realtime updates |
| AI service | [Python, FastAPI, Pydantic, and OpenAI](ai-service/README.md), called through the trusted backend |
| Maps | Google Maps JavaScript API for the map and Google Maps for volunteer directions |

## Flood and weather data

| Source | Information shown |
| --- | --- |
| JPS Public Infobanjir | Observed rainfall and river water levels |
| METMalaysia | Official weather warnings |
| Open-Meteo | Weather forecasts, including hourly rain probability |
| RainViewer | Radar imagery where available |
| JKM InfoBencana | Temporary evacuation centres, also known as PPS |
| Google Flood Hub | River flood forecasts where available |

Observed conditions, forecasts, and official warnings serve different purposes. Check each layer's source and timestamp. JPS snapshot updates follow the project's pilot and manual update procedures.

## Run locally

Use Node.js 24 LTS and npm. Follow the [User Web setup guide](user-web/README.md) to configure Firebase, Supabase, and optional Maps settings and start the Citizen and Volunteer app at `http://127.0.0.1:5173`.

To start the Administrator app, open a second terminal at the repository root and run:

```powershell
cd admin-web
npm install
npm run dev
```

Open `http://127.0.0.1:5174/admin/`. The Admin app reads the shared browser configuration from `user-web/`. Protected Admin operations require a provisioned reviewer account.

## Project guides

- [Status and verification checklist](docs/RESCUE_FLOW_CHECKLIST.md) for implementation, deployment, and test evidence.
- [Folder structure](docs/Folder_Structure.md) for navigating the repository.
- [CP2 architecture handover](docs/RescuFlow_CP2_Architecture_Handover_v3.md) for design background and [AGENTS.md](AGENTS.md) for current development decisions.
