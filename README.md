# Incident Management Platform · Web client

A React workspace for teams responding to service outages. An engineer can spot a service-level agreement (SLA) warning on the dashboard, find the incident in the queue, and open its history, evidence, and next actions in one place.

**React 19 · TypeScript · TanStack Query · React Router · Vite · Tailwind CSS · Recharts**

[Backend and system architecture](https://github.com/Abdellah0x1/Incident-Management-Platform) · [Dashboard](src/features/dashboard/pages/DashboardPage.tsx) · [Incident workspace](src/features/incidents/pages/IncidentDetailPage.tsx) · [Run locally](#run-locally)

## From alert to resolution

Imagine a payment service starts timing out during checkout.

1. **Assess the impact.** The dashboard shows active incidents, severity distribution, SLA warnings and breaches, service status, and average resolution time. Recent incidents link directly to their details.
2. **Find the right incident.** Search for `checkout` or narrow the queue by severity, service, assignee, status, and date. The API filters and paginates the results.
3. **Coordinate the response.** Open an incident to see ownership, deadlines, comments, and attachments. A manager can acknowledge the incident, move it into investigation, and record resolution.
4. **Review the outcome.** The activity tab shows recorded changes for authorized users. Returning to the dashboard refreshes the data affected by a successful status change.

## Client architecture

The client is organized by feature. Each feature keeps its pages, API calls, and TypeScript types together. The application layer owns routing and providers, while shared code handles HTTP and reusable UI.

```mermaid
flowchart LR
    Router["React Router"] --> Pages["Feature pages"]
    Auth["Session context"] --> Router
    Pages --> Query["TanStack Query"]
    Query --> API["Typed API modules"]
    Auth --> API
    API --> HTTP["Axios client"]
    HTTP --> Server["Spring Boot REST API"]
```

| Design choice | Why it matters |
| --- | --- |
| [Separate identity from query data](src/features/auth/context/AuthContext.tsx) | The app restores the signed-in user through `GET /api/users/me` on reload. The browser sends the HttpOnly cookie, so React never needs to read the token. |
| [Include filters in the query key](src/features/incidents/pages/IncidentsPage.tsx) | Each search and page has its own cache entry. A 300 ms delay groups keystrokes into fewer requests, at the cost of a short pause before results update. |
| [Refresh affected data after writes](src/features/incidents/components/StatusTransitionCard.tsx) | A successful transition invalidates incident and dashboard queries. Refetching takes another request but lets the server determine the final status and SLA values. |
| [Keep notification polling small](src/features/notifications/components/NotificationBell.tsx) | The bell checks the unread count every 30 seconds and loads the list when opened. This avoids a persistent connection but can delay the badge update. |

The [router](src/app/router.tsx) controls navigation and the [HTTP client](src/shared/api/http.ts) handles expired sessions. The API enforces permissions and validates transitions. The client currently uses global roles. Team-specific permissions are planned.

## Run locally

Start the [backend development stack](https://github.com/Abdellah0x1/Incident-Management-Platform#run-locally) first. With Node.js and npm installed, run these commands from the frontend checkout.

```sh
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). Leave `VITE_API_BASE_URL` unset so [Vite](vite.config.ts) proxies `/api` to `http://localhost:8080`. For a separate API host, supply its origin without the `/api` suffix and configure the backend to allow the client origin.

For a local walkthrough, sign in with the administrator created during backend setup. Create a service and an incident, then change the incident status and revisit the dashboard. A fresh database has no sample incidents.

## Verification and current limits

`npm run build` checks TypeScript and produces the production bundle in `dist/`. Automated component and browser tests are planned. The backend has replaced account deletion with deactivation. The user-management screen still offers Delete, which the API rejects with HTTP 410. Use the [account lifecycle API](https://github.com/Abdellah0x1/Incident-Management-Platform#account-lifecycle) until the client controls are updated.
