# Incident & Runbook Hub

A full-stack MERN operations hub for tracking cloud/production incidents, managing incident lifecycles, running interactive recovery runbooks, and generating structured Markdown postmortem reports.

## What Is This Project? (In Plain English)

When a server or website breaks in production, developers usually scramble through chat messages and scattered notes to figure out what happened and how to fix it. Once it's fixed, those lessons often get forgotten.

**Incident & Runbook Hub** solves that by acting like a **smart logbook and playbook** for engineering teams—not just a static folder of error notes:

1. **Incident Logbook (Track Every Outage):** Every crash or error is saved in MongoDB as a structured **incident snapshot**—recording what broke, which service was affected, severity (`SEV-1` to `SEV-4`), and a timestamped **timeline** as it moves from `INVESTIGATING` → `IDENTIFIED` → `MONITORING` → `RESOLVED`.
2. **Automatic Resolution Timer (MTTR):** The app automatically tracks how long each outage lasted from the moment it was logged until it was marked `RESOLVED`, then rolls those numbers into live dashboard metrics (Active, Resolved, and Average MTTR).
3. **Interactive Fix Playbooks (Runbooks):** Fixes are stored as **step-by-step checkable runbooks** with one-click copyable terminal commands—so the next time the same error happens, anyone on the team can link the runbook and check off each recovery step right in the browser (progress is saved in MongoDB).
4. **One-Click Postmortem Export:** After resolving an incident, the app pulls the snapshot, timeline, root cause, and follow-up action items into a clean **Markdown Postmortem Report** you can copy straight into GitHub, Slack, or Notion.

---

## 1. Features & Functionality
- **Incident Dashboard:** Live stat cards (Total, Active, Resolved, Avg MTTR) with search and filtering by status (`INVESTIGATING`, `IDENTIFIED`, `MONITORING`, `RESOLVED`) and severity (`SEV-1` to `SEV-4`).
- **Incident Lifecycle & Timeline:** Status transitions automatically append timestamped updates with author attribution.
- **Automatic MTTR Calculation:** When an incident is marked `RESOLVED`, the backend records `resolvedAt` and computes duration in minutes.
- **One-Click Postmortem Export:** Generates a structured Markdown postmortem (summary, root cause, timeline, action items) with one-click copy.
- **Interactive Runbook Library:** Browse and create step-by-step recovery checklists persisted in MongoDB, with one-click CLI command copying and progress reset.
- **Centralized Error Handling:** Clean JSON responses for invalid MongoDB ObjectIds (`CastError`), schema validation errors (`ValidationError`), and 404 routes.

---

## 2. Technologies Used
- **Frontend:** React.js (Vite), React Router DOM, Axios, Lucide React, CSS3
- **Backend:** Node.js, Express.js (ES Modules)
- **Database:** MongoDB Atlas with Mongoose ODM
- **Dev Tools:** VS Code, Nodemon, Code0 VS Code Extension (`frigga.code0`)

---

## 3. Application Architecture
```text
incident-runbook-hub/
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── models/            # Incident.js, Runbook.js
│   │   ├── controllers/       # incidentController.js, runbookController.js
│   │   ├── routes/            # incidentRoutes.js, runbookRoutes.js
│   │   ├── middleware/        # errorHandler.js
│   │   ├── seed.js            # Demo DevOps data
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    └── src/
        ├── api.js
        ├── App.jsx
        ├── index.css
        └── pages/             # Dashboard.jsx, IncidentDetail.jsx, Runbooks.jsx


##4. Setup & Installation Instructions
--Prerequisites
-Node.js (v18+ recommended)

-MongoDB Atlas cluster URI (or local MongoDB)

--Backend Setup:
cd backend
npm install

--Create a .env file in backend/
PORT=5000
MONGO_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:5173

--Seed sample DevOps incidents and runbooks:
npm run seed

--Frontend Setup:
cd frontend
npm install

##5. Instructions to Run the Application
--tart the backend server (from backend/):
npm run dev

--Start the frontend dev server (from frontend/):
npm run dev

##6. API Overview
Method      Endpoint                           Description
GET         /api/health                        Health check
GET         /api/incidents                     "List incidents (supports status, severity, search)"
GET         /api/incidents/stats               Aggregated counts and average MTTR
POST        /api/incidents                     Create a new incident
GET         /api/incidents/:id                 Get incident details + linked runbook
PUT         /api/incidents/:id                 "Update incident details, root cause, action items"
POST        /api/incidents/:id/timeline        Add timeline event and transition status
GET         /api/incidents/:id/postmortem      Generate Markdown postmortem report
DELETE      /api/incidents/:id                 Delete an incident
GET         /api/runbooks                      "List runbooks (supports service, search)"
POST        /api/runbooks                      Create a new runbook
PATCH       /api/runbooks/:id/steps/:stepId    Toggle step completion
POST        /api/runbooks/:id/reset            Reset all steps in a runbook
DELETE      /api/runbooks/:id                  Delete a runbook

## 7. AI Development Experience (Code0)
I used the **Code0 VS Code Extension (`frigga.code0`)** during development for code reviews, security/edge-case auditing, test script generation, and React UX checks. Rather than blindly accepting suggestions, I reviewed each finding against the actual codebase, ran the generated smoke test against my live API, and documented which fixes/checks mattered for an MVP.

## 8. Specific Tasks Using Code0
1. **Edge-Case & Input Validation Audit (`backend/src/controllers/incidentController.js`)**
   - *How it helped:* Identified concrete edge cases including unvalidated non-string fields on timeline/query inputs (`note.trim()`, `status.toUpperCase()`), unescaped `$regex` search input, MTTR edge cases when reopening resolved incidents, undocumented status transitions, and unverified `linkedRunbook` IDs.
   - *What I verified:* Checked the flagged lines in `incidentController.js` and tested invalid IDs/queries against the running API. Confirmed that the app currently uses `RESOLVED` → non-resolved clearing for reopening, and noted strict transition rules and payload checks as documented limitations/improvements.
   - *Outcome:* Caught real P1/P2 hardening items and strengthened understanding of validation and MTTR edge cases.

2. **Search Regex & Error Handler Audit (`runbookController.js` & `errorHandler.js`)**
   - *How it helped:* Flagged unescaped user input passed into `$regex` / `new RegExp()` in `runbookController.js` and noted that `errorHandler.js` does not map MongoDB duplicate-key errors (`code === 11000`) to `409` or hide internal 5xx messages in production.
   - *What I verified:* Confirmed the regex issue is directly reachable via the `search` query parameter, while the duplicate-key handler is defensive because no unique index is currently defined on the schemas.
   - *Outcome:* Documented safe regex escaping and production error-message hardening as clear security/reliability checks.

3. **Backend API Smoke Test Generation (`scripts/api-smoke-test.mjs`)**
   - *How it helped:* Inspected the existing routes and response shapes, then generated a standalone, zero-dependency ES module smoke test (`scripts/api-smoke-test.mjs`) that checks `/api/health`, creates a test incident, posts a `RESOLVED` timeline event, verifies `durationMinutes` is calculated, and deletes the test incident in cleanup even if an assertion fails.
   - *What I verified:* Confirmed syntax check (`node --check scripts\api-smoke-test.mjs`) and ran `node scripts\api-smoke-test.mjs` against the live backend connected to MongoDB Atlas.
   - *Outcome:* Added a repeatable end-to-end API smoke test without adding extra npm dependencies.

4. **React UX & Error-State Review (`frontend/src/pages/IncidentDetail.jsx`)**
   - *How it helped:* Identified stale incident state when navigating between incident IDs, lack of a retry button on initial load failure, silent ignoring of whitespace-only timeline notes, missing in-flight submit disabling (risk of duplicate posts), and minimal confirmation feedback after posting updates.
   - *What I verified:* Reviewed `IncidentDetail.jsx` against these findings in the browser to verify form behavior and loading/error flows.
   - *Outcome:* Produced a clear checklist of UX polish items for incident response workflows.
