# CLAUDE.md — Flush Warranty (frontend + backend)

> **Local only — git-ignored, never commit/push.**
> **Standing rule (from the user, 2026-12-09):** Read this file at the start of every task for context.
> After any meaningful change, decision, finding, or new TODO, **update this file without being asked**
> (Changelog + TODO + any section that changed). Keep it current for the life of the project.

---

## 1. What the product is
Septic-system warranty / protection-plan sales site ("Flush Warranty").
Customer flow: landing page (zip + contact) → Shop (pick plans) → Billing (address) →
Agreement `/payment/:id` (fill + sign contract PDF, upload to GHL) → Payment method (NMI recurring
subscription via backend) → Dashboard (logged-in customer).
CRM = **GoHighLevel (GHL)**. Payments = **NMI** gateway.

## 2. Repos & how to run
| Part | Path | Branch | Run |
|---|---|---|---|
| Frontend (React 19 + Vite 6 + Tailwind 4) | `C:\Users\Hurara Akbar\Desktop\360 Projects\flush-warranty-frontend\flush-warrenty-web` | `shahzaib-development` (PR base: `stagging`) | `npm run dev` → http://localhost:5173 |
| Backend (Express 5, CommonJS) | `C:\Users\Hurara Akbar\Desktop\360 Projects\flush-warranty-backend\flush-warrenty-web` | `backend-staging` | `npm run dev` (nodemon) → http://localhost:3000 |

Both point to the same GitHub remote: `https://github.com/AbdulHaye/flush-warrenty-web.git` (different branches).
Git user: AbdulHaye. Old server note in frontend `.env`: `http://195.35.14.71:8080`.

## 3. Structure
### Frontend `src/`
- `App.jsx` — all routes: `/`, `/about-us`, `/contact-us`, `/shop`, `/lost-password`, `/my-account` (login),
  `/signup`, `/billing`, `/payment/:id` (Agreement), `/payment-method`, `/refresh-token`, `/dashboard` (ProtectedRoute).
- `lib/ghl.js` — **shared GHL API v2 client** (new, uncommitted): `getContact`, `searchContacts`,
  `upsertContact`, `updateContact`, `getCustomValue`, `updateCustomValue`. Converts v1 `customField` ⇄ v2 `customFields`.
- `components/` — AboutUs, Billing (billingForm), ContactUs, Footer, Loader, LostPassword, MyAccount (login + SignUp),
  Navbar, ProtectedRoute, Toast, token (tokenUtils = OAuth token stored in GHL custom value, RefreshTokenComponent).
- `pages/` — Home (landing sections, Dashboard), Shop, Agreement (Agrement.jsx ~1076 lines, PdfViewer, product_cards),
  Payment (PaymentMethod → backend `/api/nmi-subscription`).
- `public/Flush_warranty.pdf` — contract template filled via pdf-lib. `rebuild_page4.cjs` = one-off PDF fix script.
- Dead files: `*/backup.js`, `pdfviewbackup.js`, `public/*.bak-before-page4-fix`, `dist/` + `dist.zip` (committed build output).

### Backend
`server.js` → routes: `/api/custom-values/:id` (GET/PUT), `/api/contacts/:id` (GET/PUT),
`/api/refresh-token` (POST), `/api/refresh-and-update-token` (GET), `/api/nmi-subscription` (POST), `/api/nmi-webhook` (POST, HMAC-verified, forwards to GHL webhook).
Layers: `routes/` → `controllers/` → `services/` (ghlService, nmiService), `config/config.js`.

### Key GHL IDs (hardcoded)
- Custom value holding OAuth token JSON: `ZKXV4IYMT4uPQkQ0GV3G`
- Contact custom field "password": `bPKri73yB589zkIAnxeC`
- Upload fields: contract PDF `SQve6zC3OD09c0tyTCH0`, signature `vqQ4QmImBvhSqJuQmOZ5`

### Env var names (values live in `.env`, never copy values here)
- Frontend: `VITE_GHL_API_TOKEN, VITE_NMI_SECURITY_KEY, VITE_NMI_API_URL, VITE_CORS_PROXY, VITE_GHL_FILE_UPLOAD_TOKEN, VITE_GHL_LOCATION_ID, VITE_GHL_CLIENT_ID, VITE_GHL_CLIENT_SECRET, VITE_SERVER_BASE_URL`
- Backend: `VITE_GHL_API_TOKEN, VITE_GHL_CLIENT_ID, VITE_GHL_CLIENT_SECRET, PORT, NMI_API_URL, NMI_SECURITY_KEY, NMI_SIGNING_KEY, GHL_WEBHOOK_URL`
  (⚠ backend config reads `VITE_GHL_LOCATION_ID` but it is **not** in backend `.env`)

### Architecture after 2026-12-09 security fix
Browser → **only** our backend (`VITE_SERVER_BASE_URL/api`) → GHL v2 / NMI. Frontend `src/lib/ghl.js` is now a
backend client (getContact, updateContact, upsertContact, uploadAgreementFiles, login, signup, forgotPassword,
resetPassword, getMe, createSubscription). Only env var the frontend uses: `VITE_SERVER_BASE_URL`.
Backend endpoints: `/api/auth/{login,signup,forgot-password,reset-password,me}`, `/api/contacts/upsert`,
`/api/contacts/:id` (GET/PUT, password field stripped/blocked, body whitelisted), `/api/contacts/:id/agreement-files`
(multer → GHL forms/upload-custom-files; PIT first, falls back to legacy OAuth token), `/api/custom-values/:id`
(needs `x-admin-key` = ADMIN_API_KEY), `/api/refresh-and-update-token` (no token in response), `/api/nmi-subscription`
(backend adds NMI security_key, param whitelist), `/api/nmi-webhook`, `/api/health`.
Auth: scrypt hash stored in GHL password field (`scrypt$salt$hash`); legacy plaintext auto-upgraded on login.
Session = HMAC-signed token (SESSION_SECRET, 7 days) in `localStorage.authToken`. Reset link = signed token
(1h, invalid once password changes) sent via GHL inbound webhook as `resetLink` → page `/reset-password`.
Backend new env: `GHL_API_TOKEN` (falls back to VITE_GHL_API_TOKEN), `GHL_LOCATION_ID`, `SESSION_SECRET`,
`FRONTEND_URL`, `CORS_ORIGINS`, `ADMIN_API_KEY`, `GHL_RESET_WEBHOOK_URL`. See backend `.env.example`.

## 4. Conventions
- Frontend: ESM, `.jsx`, plain CSS per component + Tailwind. Use `src/lib/ghl.js` for every GHL call — no inline axios to GHL.
- Backend: CommonJS, route → controller → service.
- GHL API **v2 only** (`services.leadconnectorhq.com`, header `Version: 2021-07-28`). v1 `rest.gohighlevel.com` is end-of-life.
- Never put secrets in source or in this file.

---

## 5. Code review findings (2026-12-09)
### 🔴 Critical (security)
1. **Secrets shipped to the browser.** Every `VITE_*` var is bundled into public JS: GHL API token, GHL client secret,
   NMI security key. Anyone can read them from devtools → full CRM access / payment-gateway access. Move all GHL + NMI calls behind the backend; rotate the keys afterwards.
2. **Card data + NMI security key assembled in the browser** (`PaymentMethod.jsx`) and sent as a raw param string to the backend,
   which forwards it unchanged. Backend must add `security_key` itself; ideally use NMI Collect.js tokenization (package `@lydiagoulding/react-nmi-collectjs` is already installed) so raw card numbers never touch our code (PCI scope).
3. **Plaintext passwords stored in a GHL custom field**, compared client-side (`MyAccount.jsx`). Since the token is public, anyone can read every customer's password. Need server-side auth with hashing (bcrypt) + session/JWT.
4. **Auth = `localStorage.contactId`** (`ProtectedRoute.jsx`). Setting any contactId in devtools = logged in as that customer.
5. **Backend has no auth at all**: `GET/PUT /api/contacts/:id`, `/api/custom-values/:id`, `/api/refresh-and-update-token` are open to the internet with `cors()` allowing all origins → anyone can read/modify any contact and the stored OAuth token.
6. Backend logs the NMI signing key (`nmiController.js`: `console.log("Configured signing key")`) and full contact/payment data.

### 🟠 Bugs / reliability
7. Backend `.env` lacks `VITE_GHL_LOCATION_ID` → custom-value paths become `/locations/undefined/...` after the v2 migration.
8. Webhook signature compare uses `===` (not timing-safe; use `crypto.timingSafeEqual`).
9. `tempStorage` in nmiController is an in-memory object never read or cleared → memory leak, lost on restart.
10. Multiple plans → multiple NMI subscriptions in a loop; if plan 2 fails, plan 1 is already charged (no rollback / no idempotency).
11. Price parsed from display strings (`plan.price.match(/\d+\.\d+/)`) — client decides amount charged. Amount must be computed server-side.
12. OAuth `redirect_uri` points at a `webhook.site` URL (in both repos) — a temporary test URL.
13. Token refresh happens in the browser (`Agrement.jsx`, `RefreshTokenComponent`, `/refresh-token` route) and duplicates backend logic; race conditions if two users refresh at once (refresh_token rotates).
14. `utils/errorHandler.js` unused; controllers return `error.message` details to clients.
15. ESLint: 12 errors (unused vars etc.).

### 🟡 Structure / hygiene
16. `dist/`, `dist.zip`, `backup.js` files, `.bak` PDF committed — remove from git, add `dist` to `.gitignore`.
17. Frontend and backend share one GitHub repo on different branches — consider separate repos or a monorepo with `frontend/` + `backend/`.
18. `Agrement.jsx` (1076 lines) and `billingForm.jsx` (786) too large — split into hooks/components. Folder name typo `Agrement`.
19. README is the Vite template; no `.env.example` in either repo.
20. `nodemon` in backend `dependencies` (should be devDependency); `body-parser`, `multer`, `ip-range-check` unused.
21. Two signature libs + two PDF viewers installed (`react-signature-canvas` & `react-signature-pad-wrapper`, `react-pdf` & `pdfjs-dist`).

---

### Status of findings (2026-12-09)
FIXED: 1 (no secrets in bundle — verified), 2 partly (security_key server-side; card data still passes through backend), 3, 4, 5, 6, 7, 8, 9, 12 (configurable via GHL_OAUTH_REDIRECT_URI), 13, 14, billing `response` undefined crash, backups removed, `.env.example` both repos, nodemon→devDep, unused deps removed, lint 12→2 errors.
OPEN: 10 (multi-plan partial charge), 11 (amount still decided by browser — needs server price list), Collect.js tokenization, 16 dist/ in git, 17, 18, 19 README, 21, lint `isMobile`/`handleDownload` in Agrement.jsx.
Known limitation: purchase flow (landing→shop→billing→agreement→payment) is unauthenticated by design; anyone with a contactId can read/edit that contact's non-password fields.

## 6. TODO (keep updated)
- [x] Private Integration token added to backend `.env` as `GHL_API_TOKEN` (2026-12-09). Verified: contacts search 200 (7365 contacts), custom values/fields 200, email lookup OK, /api/contacts/:id 200 with password hidden, login unknown email → 401.
- Note: user switches frontend `.env` VITE_SERVER_BASE_URL by hand (localhost:3000 for dev, https://flushwarranty.com for prod build). No `.env.development.local` — user doesn't want it. Before a prod build, make sure it points to the live URL. Restart Vite after env changes.
- [x] Landing form (contacts upsert) works locally against new backend (2026-12-09).
- [ ] Point 4 (reset-email workflow) — user will discuss later.
- [ ] Client: edit GHL "forgot password" workflow email to use `{{inboundWebhookRequest.resetLink}}` (no longer emails password).
- [ ] After token arrives: test login (legacy plaintext → auto-hash), signup, reset, landing form, contact form, billing, agreement upload (PIT vs OAuth fallback), payment, dashboard. Then commit both repos.
- [ ] Deploy: backend env `FRONTEND_URL` + `CORS_ORIGINS` = live domain; `SESSION_SECRET` new random value on server.
- [ ] Rotate leaked keys (were public in old bundle): NMI security key, GHL OAuth client secret, old GHL API key. Remove them from frontend `.env`.
- [ ] Server-side price list + validate amount in `/api/nmi-subscription` (finding 11). Then NMI Collect.js (needs client's tokenization key).
- [ ] Remove dist/ + dist.zip from git (check deploy process first), real README.

## 7. Changelog
- **2026-12-09 (2)** — Security + v2 fix (uncommitted, both repos). Backend: new authController/authRoutes/authService/middleware/auth.js, ghlService rewritten (search by email filter, upsert, upload, deduped OAuth refresh), contacts whitelist + password strip, custom-values admin-only, POST /refresh-token removed, NMI key server-side + param whitelist + timing-safe webhook + no secret logs, CORS env, `.env` got GHL_LOCATION_ID/SESSION_SECRET/FRONTEND_URL/CORS_ORIGINS. Frontend: lib/ghl.js → backend client, MyAccount/SignUp/Dashboard/ProtectedRoute/Agreement/PaymentMethod use backend, new ResetPassword page + `/reset-password` route, `/refresh-token` route + token/ folder deleted, backup files deleted, billing crash fixed. Verified: build OK, no secret in bundle, /me 401, custom-values 403. GHL calls 401 until PIT provided.
- **2026-12-09** — Created this CLAUDE.md (git-ignored). Full code review of frontend + backend (section 5).
  State found: GHL v2 migration uncommitted — frontend: new `src/lib/ghl.js` + 8 files switched to it; backend: `ghlService.js`, `config.js`, `nmiController.js` switched to v2.
- 2026-09-08 and earlier (from git): contract PDF fixes (term, formatting, deductible, page 4 rebuild).
