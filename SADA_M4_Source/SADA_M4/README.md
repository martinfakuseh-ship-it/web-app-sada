# SADA • Milestone 4
Personal sound observations for two synthetic test accounts. Plain JavaScript and Bootstrap run on the same origin as Express. MongoDB is the source of truth. This standalone folder preserves the earlier project versions.

## Windows / VS Code
Use Node.js 24, npm and a local MongoDB server. Leave MongoDB running on 127.0.0.1:27017. If you start mongod manually, use your installed executable with --dbpath pointing to your existing data folder. Only run one server on that port.

Open the folder containing this README and package.json in VS Code. In PowerShell run:

~~~powershell
npm.cmd ci
npm.cmd run setup
npm.cmd test
npm.cmd start
~~~

Open http://127.0.0.1:3001/ in Chrome or Edge. Express serves public/index.html. Opening it as a file or using Live Server bypasses the API.

Setup creates a private .env from .env.example with two random local test passwords and a session secret. It leaves any existing .env intact. Use a fresh M4 folder and do not copy the M3 .env. Open .env privately. Select martin and enter the value of MARTIN_PASSWORD, or select rana and use RANA_PASSWORD. Never publish .env, real credentials, cookie values or password screenshots. Example settings are placeholders only. npm scripts load .env via Node. Existing OS environment variables take priority.

MONGODB_URI defaults in the example to a local development server. DB_NAME is sada_m4. PORT is 3001 so M3 can run separately. The new database uses the M3 model plus ownerId. Records from M3 have no owner and are intentionally not imported into either test account. Do not reuse a production database.

## Verification
- npm test creates a temporary sada_test_<id> DB, launches Express twice on automatic ports and runs real HTTP checks. It drops only its test DB. The local user needs database creation, read/write, index, buildInfo and test DB removal permissions. See evidence/api.txt and evidence/browser.txt. The browser trace came from a separate Chromium run with synthetic data.
- Sign in as martin. An empty account shows the first-observation prompt. Save an Oud note, reload, edit its status and inspect the POST 201, GET 200 and PATCH 200 in DevTools Network. Filter by instrument and status. Delete uses confirmation. Clearing filters after a write exposes the confirmed state.
- Use DevTools Network throttling to observe loading. With the page open, switch to Offline and attempt a save. Restore connectivity and use Retry loading to check whether the write arrived before submitting again. The form survives a failed write.
- To test a 401, leave a draft in tab A. In tab B at the same origin, sign out. Try saving in A. Sign back in as the original user in A. The draft remains until you retry, discard it or reload. Sign out explicitly to clear the form. With rana, martin's records are excluded. An ID from another account receives a generic 404. Restarting Node clears login sessions. Reauthenticate to read the saved records.
- Use only local synthetic data. Sessions use express-session's in-memory store (30-minute cookie, HttpOnly, SameSite Strict, local HTTP). This classroom prototype has no public deployment, registration, account recovery or production session store. Passwords are generated test settings stored locally. Do not deploy this configuration. No audio, uploads or AI analysis.

## Contract
JSON requests and responses except 204. Errors use {"error":{"code":"SESSION","message":"Sign in to access observations."}} with the appropriate code/message. 400 invalid input, 401 missing session or failed login, 403 mismatched account header or origin, 404 absent or inaccessible ID, 413 oversized JSON (16 KiB), 415 unsupported encoding and 500 unexpected server failure.

| Method and path | Input | Success |
|---|---|---|
| GET /api/session | none | 200 {user: string or null} |
| POST /api/session | username, password | 200 {user} and a new session cookie |
| DELETE /api/session | none | 204 logout |
| GET /api/observations | optional instrument, status | 200 {items: [...]} |
| GET /api/observations/:id | 24 hex digits | 200 {item} |
| POST /api/observations | required instrument, date, note, optional action/status | 201 {item} |
| PATCH /api/observations/:id | nonempty subset of writable fields | 200 {item} |
| DELETE /api/observations/:id | ID | 204 empty |

Fields are trimmed strings. Instrument is Oud, Qanun, Nay, Darbuka or Riqq. Date is a real YYYY-MM-DD. Note is 1–500 characters and action 0–300 (default empty). Status is Pending (default), In progress or Resolved. Owner, ID and timestamps are server-controlled. Returned items include ownerId, _id, createdAt and updatedAt. Filters combine with AND. The owner_recent index supports descending updatedAt then _id within an owner.

## Trace and reuse
public/app.js collects the fields and calls fetch. src/session.js enforces authentication on the server and derives identity from the session. X-Sada-User is only a stale-tab check. src/app.js applies src/validation.js rules and calls src/repository.js with that identity. MongoDB insertOne returns the ID. Express sends the saved item, then the UI reloads the owner list and renders cards using textContent. A failed refresh after a successful write reports the two outcomes separately.

Reused the SADA V2 Bootstrap layout, card template, labels, RTL support and theme plus M3 validation, routes, repository and integration tests. Added Fetch, sessions, owner scoping and failure recovery with ChatGPT assistance. Bootstrap 5.3.3 CSS is bundled with its MIT license. See package-lock.json for npm versions. Follow course attribution requirements.
