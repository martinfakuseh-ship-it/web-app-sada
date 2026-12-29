# How SADA works

| File | Responsibility |
|---|---|
| public/index.html and style.css | Labelled forms, responsive layout, focus outline and observation card template |
| public/app.js | Reads form fields, calls fetch, displays loading and error messages, and renders saved observations with textContent |
| src/server.js | Connects to MongoDB, prepares the repository and starts Express on the local computer |
| src/session.js | Checks the login, sets the session deadline and protects observation routes |
| src/app.js | Connects HTTP methods and paths to functions and sends JSON or a status code |
| src/validation.js | Checks allowed fields, dates, lengths, choices and IDs on the server |
| src/repository.js | Performs all observation reads and writes and creates the index |

## Example edit

1. Martin changes an Oud note to Resolved and selects Save changes.
2. The browser sends PATCH /api/observations/:id with the form fields and session cookie.
3. Express checks the session and validates the ID and fields. It takes the owner from the signed-in session. A client cannot set ownerId.
4. The repository calls findOneAndUpdate with both ownerId and _id. It sets the submitted fields and updatedAt. A missing match returns 404, including a record owned by Rana.
5. Express returns HTTP 200 and the updated item. The browser clears the form and filters, loads the saved list again and shows the result. If only the refresh fails, it explains that the save succeeded and offers Retry loading.

## Stored data

Each document in observations holds one issue. The _id is a MongoDB ObjectId. The ownerId is the test username. Instrument, date, note, action and status are strings. The rehearsal date stays in YYYY-MM-DD form so the calendar day stays the same across time zones. MongoDB stores createdAt and updatedAt as BSON dates. The API returns them as UTC strings.

- Musicians normally read the issue and next step together. Keeping both in one document lets one edit update both fields.
- A musician opens a personal list with recent changes first. The owner_recent index uses { ownerId: 1, updatedAt: -1, _id: -1 }. The owner comes first for the account lookup. The ID breaks ties when two updates have the same time. Instrument and status are optional exact filters.

## Sessions and limits

The two test accounts come from local configuration. Express keeps sessions in memory. Its HttpOnly, SameSite=Strict cookie identifies the session. Sign-out destroys the session. Expiry and server restart require another login. MongoDB keeps the observations. If another tab changes the account, the browser’s X-Sada-User header helps detect the mismatch. Only the session grants access.

The app is for local coursework. No account registration, audio capture, file upload, AI processing or public deployment. A failed save keeps the draft in the current tab. Closing or reloading the tab loses unsaved input. After a network interruption check the list before retrying to avoid a duplicate.

## Reuse

SADA builds on the earlier Bootstrap interface, the Milestone 3 Express routes and MongoDB repository, and Milestone 4 browser integration. The final version adds a fixed session deadline, expiry tests, keyboard focus changes and browser checks. ChatGPT assisted with the code, tests and documentation. Bootstrap 5.3.3 CSS and its MIT license are in public. The npm lockfile records dependency versions.
