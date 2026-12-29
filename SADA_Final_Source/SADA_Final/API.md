# SADA API • version 5.0.0

Base URL http://127.0.0.1:3001. Send JSON bodies with Content-Type application/json. Use the same browser session for all requests. Only the list accepts query parameters. The ID is a 24-character hexadecimal string.

| Method and path | Input | Success | Common errors |
|---|---|---|---|
| GET /api/session | None | 200 {"user":"martin"} or {"user":null} | 400 query |
| POST /api/session | username and password strings from local setup | 200 {"user":"martin"} with session cookie | 401 login failed |
| DELETE /api/session | None | 204 empty body | 400 query |
| GET /api/observations | Optional instrument and status, once each | 200 {"items":[...]} or {"items":[]} | 400 invalid filter |
| POST /api/observations | Required instrument, date and note. Optional action and status | 201 {"item":{...}} | 400 invalid fields |
| GET /api/observations/:id | Path ID | 200 {"item":{...}} | 400 malformed ID, 404 missing |
| PATCH /api/observations/:id | Path ID and at least one writable field | 200 {"item":{...}} | 400 invalid ID or fields, 404 missing |
| DELETE /api/observations/:id | Path ID | 204 empty body | 400 malformed ID, 404 missing |

Every observation endpoint requires a valid session. Missing or expired sessions return 401. Other users’ IDs return 404. A different Origin or mismatched X-Sada-User returns 403. JSON parsing errors return 400. The body limit is 16 KiB (413). Unsupported encoding returns 415. Unexpected server errors return 500. Errors use the JSON structure shown below.

## Writable fields

Values are trimmed strings. Unknown fields, including ownerId, are rejected.

| Field | Rule |
|---|---|
| instrument | Oud, Qanun, Nay, Darbuka or Riqq |
| date | A real date in YYYY-MM-DD form |
| note | 1 to 500 characters |
| action | Up to 300 characters. Defaults to an empty string. |
| status | Pending, In progress or Resolved. Defaults to Pending. |

## Examples from the API test

POST /api/observations

~~~json
{"instrument":"Oud","date":"2026-12-20","note":"Low strings buzz.","action":"Move the microphone."}
~~~

HTTP 201

~~~json
{
  "item": {
    "instrument": "Oud",
    "date": "2026-12-20",
    "note": "Low strings buzz.",
    "action": "Move the microphone.",
    "status": "Pending",
    "ownerId": "martin",
    "createdAt": "2026-12-29T17:11:54.972Z",
    "updatedAt": "2026-12-29T17:11:54.972Z",
    "_id": "6b33e9da6cb1934816baf1ce"
  }
}
~~~

PATCH /api/observations/6b33e9da6cb1934816baf1ce

~~~json
{"status":"Resolved","action":"Moved the mic back."}
~~~

HTTP 200

~~~json
{
  "item": {
    "_id": "6b33e9da6cb1934816baf1ce",
    "instrument": "Oud",
    "date": "2026-12-20",
    "note": "Low strings buzz.",
    "action": "Moved the mic back.",
    "status": "Resolved",
    "ownerId": "martin",
    "createdAt": "2026-12-29T17:11:54.972Z",
    "updatedAt": "2026-12-29T17:11:55.589Z"
  }
}
~~~

GET /api/observations?instrument=Nay&status=Resolved combines both filters. Here the Nay was Pending, so the result was HTTP 200.

~~~json
{"items":[]}
~~~

Sending {"status":"Done"} to the same PATCH endpoint produced HTTP 400.

~~~json
{"error":{"code":"INVALID_INPUT","message":"Invalid status."}}
~~~

Trying to save after expiry produced HTTP 401.

~~~json
{"error":{"code":"SESSION","message":"Sign in to access observations."}}
~~~

A valid ID belonging to another account produced HTTP 404.

~~~json
{"error":{"code":"NOT_FOUND","message":"Observation not found."}}
~~~
