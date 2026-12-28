# Repository Analysis — Handler

> **Review date:** 2026-12-28  
> **Repository:** [sriram290408-sr/handler](https://github.com/sriram290408-sr/handler)  
> **Branch reviewed:** `main`  
> **Review type:** Static source-code and configuration review. No application was executed, no database was connected, and no automated tests were run.

## 1. Executive summary

Handler is a small school administration web application. It manages student and teacher records, daily attendance, attendance summaries, and parent absence notifications through WhatsApp. The repository uses a React/Vite frontend, a FastAPI backend, SQLAlchemy models, PostgreSQL (documented through Supabase), Vercel for the API, and GitHub Pages for the frontend.

The project has a clear separation between frontend, backend, database models, API routers, and WhatsApp integration. It already includes useful safeguards such as password hashing, JWT-protected API routes, request validation, attendance uniqueness constraints, a daily message log, retry limits, and a scheduler secret.

**Overall assessment:** a functional-looking foundation with several deployment and security details that should be addressed before using it with real student and parent information. The most important items are the default administrator credentials, deployment configuration that is tied to a specific deployment, inconsistent student-update HTTP methods, and the unauthenticated attendance WebSocket.

## 2. Technology stack

| Area | Technology / implementation |
|---|---|
| Frontend | React 18, Vite, React Router |
| Styling and UI | Tailwind CSS 4, Lucide React |
| Charts | Recharts |
| CSV support | PapaParse |
| Backend | Python, FastAPI, Uvicorn |
| Validation | Pydantic / pydantic-settings |
| ORM and database | SQLAlchemy, PostgreSQL |
| Authentication | JWT using python-jose; bcrypt password hashing |
| Hosting | Vercel (backend), GitHub Pages (frontend) |
| Database hosting | Supabase PostgreSQL (documented setup) |
| Messaging | Meta WhatsApp Cloud API template messages |
| Automation | GitHub Actions scheduled workflow |

## 3. Architecture and request flow

```text
Browser
  |
  | React SPA (GitHub Pages)
  | - Login and protected routes
  | - Dashboard, students, teachers
  | - Student/teacher attendance
  | - Parent messages and settings
  |
  | HTTPS requests with Bearer JWT
  v
FastAPI application (Vercel)
  |
  +--> Auth router ----------------> User model
  +--> Student router -------------> Student model
  +--> Teacher router -------------> Teacher model
  +--> Attendance router ----------> Attendance model
  |                                  + WebSocket notifications
  +--> Dashboard router -----------> Student aggregation
  +--> Messages router ------------> Message settings/exclusions/logs
  |                                      |
  |                                      v
  |                                WhatsApp service
  |                                      |
  |                                      v
  |                              Meta WhatsApp Cloud API
  |
  v
SQLAlchemy
  |
  v
Supabase PostgreSQL

GitHub Actions
  +--> pages.yml: builds and deploys the frontend
  +--> messages.yml: calls /messages/run on a 15-minute schedule
                         using CRON_SECRET
```

The frontend reads `VITE_API_BASE_URL` at build time. Authenticated API requests attach the JWT stored in browser local storage. The backend verifies the token and resolves the corresponding active user from the database.

## 4. Main functional areas

### Authentication and authorization

- `POST /auth/login` checks the submitted email and password and returns a JWT.
- Passwords are hashed with bcrypt; plaintext passwords are not stored by the model.
- Protected routes use the bearer token and check that the account is active.
- The messages router uses an additional admin-email allowlist when `ADMIN_EMAILS` is configured.
- The frontend protects application routes by checking whether a token exists in local storage.

### Student management

- Create, list, search, filter, retrieve, update, and delete student records.
- Student records include personal and parent contact details, grade, school, blood group, address, and other profile fields.
- List endpoints support pagination and filters for grade, blood group, and community.
- Student phone numbers are normalized and validated as Indian 10-digit numbers.

### Teacher management

- Create, list, retrieve, update, and delete teacher records.
- Teacher subjects and assigned classes are serialized as JSON strings in database columns.
- Teacher listing supports name search, subject filtering, and pagination.
- Teacher attendance supports daily retrieval, bulk save, and a compatibility single-record endpoint.

### Attendance

- Student and teacher attendance support `present`, `absent`, and `leave`.
- Daily attendance can be retrieved and bulk-saved.
- Database uniqueness constraints are intended to prevent duplicate attendance rows for the same person and date.
- Student attendance analysis returns monthly and overall attendance summaries.
- Dashboard endpoints calculate enrollment and attendance statistics.
- The attendance router exposes a WebSocket endpoint for broadcast events after a save.

### Parent messaging

- The Messages page identifies students recorded as absent on a selected date.
- Administrators can exclude students from messaging and add them back.
- Settings include working days, send time, message template, and automatic-send toggle.
- The optional automatic workflow calls `POST /messages/run` with `X-Cron-Secret`.
- The backend checks the configured time and working day, skips excluded students, logs each student's daily attempt, and limits retries.
- Manual WhatsApp opening is supported in the frontend; automatic sending requires Meta WhatsApp Cloud API credentials and an approved template.

## 5. Repository layout

| Path | Responsibility |
|---|---|
| `.github/workflows/pages.yml` | Build and deploy the frontend to GitHub Pages |
| `.github/workflows/messages.yml` | Scheduled call to the backend message runner |
| `SETUP.md` | New-owner setup and deployment instructions |
| `backend/main.py` | FastAPI app, CORS, model initialization, startup seeding, router registration |
| `backend/config.py` | Environment-based application configuration |
| `backend/database.py` | SQLAlchemy engine, session factory, and dependency |
| `backend/core/security.py` | Password hashing and JWT creation |
| `backend/core/dependencies.py` | JWT verification and admin authorization |
| `backend/models/` | SQLAlchemy database models |
| `backend/schemas/` | Pydantic request and response schemas |
| `backend/routers/` | Authentication, student, teacher, attendance, dashboard, and messaging endpoints |
| `backend/services/whatsapp.py` | Meta WhatsApp Cloud API integration |
| `backend/fix_schema.sql` | SQL migration for attendance uniqueness constraints |
| `frontend/src/pages/` | Main application screens |
| `frontend/src/components/` | Navigation and route protection components |
| `frontend/src/services/api.js` | Shared frontend API client and request helpers |
| `frontend/src/routes/routes.jsx` | Browser route configuration |
| `frontend/vercel.json` | Frontend hosting-related configuration |

## 6. Findings and recommended actions

Findings below are based on the reviewed source. They are not claims that an exploit has occurred in a deployed environment.

### High priority

#### H1. Default administrator credentials can be created

**Evidence:** `backend/config.py` provides defaults for `admin_username`, `admin_email`, and `admin_password`. `backend/main.py` seeds a user from those settings when no matching user exists.

**Impact:** If production environment variables are omitted, the application can create an administrator using predictable default credentials.

**Recommendation:**
1. Require explicit production values for all three `ADMIN_*` settings.
2. Fail startup when required production settings are missing or still equal to development defaults.
3. Remove insecure credential defaults from production configuration.
4. Rotate any credentials that may already have been used in a live deployment.
5. Keep `ADMIN_EMAILS` configured to an explicit allowlist where the Messages page must be restricted.

The setup guide already warns that the admin values must be set before first startup; enforce this in code rather than relying only on deployment instructions.

#### H2. Attendance WebSocket has no authentication

**Evidence:** `backend/routers/attendence.py` accepts connections at `/attendance/ws` without checking a JWT or another authorization credential.

**Impact:** Any party able to reach the endpoint can subscribe to attendance-save event notifications. The current broadcast payload contains aggregate counts and a date rather than student names, but the endpoint is still unnecessarily open and could expose future event data.

**Recommendation:** Authenticate WebSocket connections before accepting them, validate the user's active status and authorization, and consider origin restrictions and connection limits. Do not rely on frontend route protection to secure a backend WebSocket.

#### H3. Student update helper uses the wrong HTTP method

**Evidence:** `frontend/src/services/api.js` implements `updateStudent()` with `PUT /students/{id}`, while `backend/routers/student.py` defines only `PATCH /students/{student_id}` for updates.

**Impact:** Calls through `updateStudent()` will receive a method-not-allowed response (405) against the reviewed backend.

**Recommendation:** Change the helper to use PATCH, or deliberately add a PUT endpoint with documented full-replacement semantics. Keep one consistent update contract across the UI and API.

### Medium priority

#### M1. Deployment workflow contains environment-specific URLs

**Evidence:** `.github/workflows/pages.yml` falls back to `https://handler-snowy.vercel.app`; `.github/workflows/messages.yml` calls that same backend URL directly. `backend/main.py` also contains a fixed GitHub Pages origin.

**Impact:** A fork, renamed repository, or new Vercel project can deploy successfully while still calling the previous deployment or failing CORS checks.

**Recommendation:** Use GitHub Actions variables for the frontend API URL and backend scheduler URL. Configure the exact production frontend origin through backend environment configuration. Keep the repository path/base path configurable rather than hard-coded where possible. Update all three locations together when transferring ownership.

#### M2. Frontend route protection only checks token presence

**Evidence:** `frontend/src/components/ProtectedRoute.jsx` checks whether a token string exists in local storage; it does not check token expiry or validate the session with the backend before rendering the protected layout.

**Impact:** A stale token can leave protected UI visible until an API request is made. Backend authorization remains the actual security boundary, but the user experience can be confusing.

**Recommendation:** Handle 401 responses centrally, clear invalid tokens, and redirect to login. Consider a lightweight session-validation endpoint on application startup.

#### M3. Student list query uses a broad wildcard search

**Evidence:** Student search uses `ilike("%...%")` and counts the filtered query before pagination.

**Impact:** On a large dataset, wildcard searches and repeated counts can become expensive.

**Recommendation:** Add appropriate indexes or PostgreSQL search support if data volume grows. Validate and cap query lengths and review query plans with representative data.

#### M4. Teacher filtering and pagination happen in application memory

**Evidence:** `list_teachers()` loads all teachers, decodes JSON strings, filters subjects in Python, then slices the list for pagination.

**Impact:** This approach becomes slower and more memory-intensive as the teacher table grows.

**Recommendation:** Store subjects and assigned classes as PostgreSQL JSON/array columns or normalize them into related tables, then perform filtering and pagination in SQL.

#### M5. Schema changes are partly handled through startup DDL

**Evidence:** `backend/main.py` calls `Base.metadata.create_all()` and manually adds the `auto_enabled` column if it is missing. The repository also contains `fix_schema.sql` for attendance constraints.

**Impact:** Startup-time schema changes are difficult to track, test, and roll back consistently across environments.

**Recommendation:** Adopt a migration tool such as Alembic. Keep schema changes in versioned migrations and make deployment apply them in a controlled step.

#### M6. Sensitive student and parent data needs an explicit retention and access policy

**Evidence:** Student records include date of birth, address, blood group, and parent phone number. The API currently uses a broad authenticated-user dependency for most student, teacher, and attendance operations.

**Impact:** Any authenticated account can access a wide range of student data unless the deployment's account model and controls are kept tightly restricted.

**Recommendation:** Define roles and least-privilege permissions, minimize the fields returned to each screen, use HTTPS everywhere, establish retention/deletion rules, and avoid logging personal data. Review backups and database access policies before entering real records.

### Lower priority / maintainability

#### L1. API client contains debug logging of teacher payloads

**Evidence:** `frontend/src/services/api.js` logs teacher create and update payloads to the browser console.

**Impact:** Payloads may include personal contact details and should not be emitted in production logs.

**Recommendation:** Remove these logs or guard them behind a development-only logger that redacts personal information.

#### L2. API helper duplication and inconsistent request handling

**Evidence:** Some screens use the shared `request()` helper while Attendance performs direct `fetch()` calls.

**Impact:** Error handling, token behavior, and API configuration can drift between screens.

**Recommendation:** Route all HTTP calls through a shared client. Add typed/centralized endpoint contracts and consistent handling for 401, 403, 204, and network failures.

#### L3. Naming and documentation consistency

**Evidence:** The attendance module and model filenames use the spelling `attendence`, and the frontend README is still the default Vite template.

**Recommendation:** Correct spelling in a planned refactor (preserving compatibility imports/routes) and replace the template README with project-specific development instructions.

## 7. Configuration and deployment notes

The repository's `SETUP.md` describes this intended hosting arrangement:

- Supabase PostgreSQL for persistence.
- Vercel project rooted at `backend/`.
- GitHub Pages for the frontend, with Pages source set to GitHub Actions.
- GitHub Actions for scheduled message checks.
- Optional Meta WhatsApp Cloud API integration.

Important environment variables identified in the source and setup guide:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SECRET_KEY` | JWT signing secret |
| `ALGORITHM` | JWT algorithm; documented default is HS256 |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT lifetime |
| `ADMIN_USERNAME` | Initial administrator username |
| `ADMIN_EMAIL` | Initial administrator email |
| `ADMIN_PASSWORD` | Initial administrator password |
| `ADMIN_EMAILS` | Optional comma-separated administrator allowlist |
| `VITE_API_BASE_URL` | Frontend build-time API base URL |
| `CRON_SECRET` | Shared secret for the scheduled message endpoint |
| `WHATSAPP_TOKEN` | Meta API access token |
| `WHATSAPP_PHONE_ID` | WhatsApp Cloud API phone-number ID |
| `WHATSAPP_TEMPLATE` | Approved WhatsApp template name |
| `WHATSAPP_LANGUAGE` | Template language code |

Never commit real secrets or paste them into source files, issues, or chat. Configure them in the appropriate hosting provider's secret/environment-variable settings. The setup guide's database RLS step should be completed and verified before production use.

## 8. Suggested validation plan

The repository tree reviewed did not show a dedicated automated test suite. Add tests before making broad changes.

1. **Authentication:** valid login, invalid password, expired token, inactive user, missing token, and admin allowlist behavior.
2. **Student CRUD:** create, list, filters, pagination, retrieve, PATCH, delete, phone validation, and invalid grade.
3. **Teacher CRUD:** create, duplicate email, JSON serialization, subject filtering, pagination, PATCH, and delete.
4. **Attendance:** daily retrieval, all three statuses, bulk upsert behavior, duplicate prevention, historical dates, and analysis calculations.
5. **Messaging:** excluded students, working-day/time checks, no duplicate daily sends, retry limit, invalid phone numbers, failed Meta API requests, and missing/invalid cron secret.
6. **Frontend integration:** login/logout, route refresh, API 401 handling, student update, teacher update, attendance save, and message settings.
7. **Deployment:** clean frontend build, Pages base path, CORS from the actual Pages origin, Vercel startup with missing settings, and scheduler invocation.
8. **Security:** WebSocket authorization, database RLS, secret rotation, dependency audit, and review of personal-data logging.

## 9. Recommended implementation order

1. Remove unsafe admin defaults and fail safely when production credentials are missing.
2. Add authentication to the attendance WebSocket.
3. Fix the student update method mismatch and add a regression test.
4. Move deployment-specific URLs and origins into environment configuration.
5. Centralize frontend API requests and 401 handling; remove payload console logs.
6. Introduce Alembic migrations and a repeatable test suite.
7. Review role-based access, personal-data exposure, and retention before onboarding real school data.

## 10. Review limitations

- This report reflects the source visible on the `main` branch at review time.
- The review was static; runtime behavior, live infrastructure, deployed environment variables, database policies, and Meta account configuration were not inspected.
- No dependency vulnerability scan, penetration test, load test, or automated test run was performed.
- The report should be updated after fixes and a test run.

---

**Conclusion:** Handler has a sensible initial feature structure and a documented deployment path. Address the high-priority authentication/configuration issues and the frontend/backend update mismatch first. Then add automated tests and migrations, and complete a privacy/security review before storing real student or parent information.
