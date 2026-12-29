# SADA observation API
Use application/json on POST and PATCH. The body parser limits JSON to 16 KiB. Responses are JSON except 204. Omit the body on GET and DELETE. The only supported query parameters are the two optional list filters. An id is a 24-character hexadecimal MongoDB ObjectId.

| Method and path | Input | Success | Common errors |
|---|---|---|---|
| POST /api/observations | One object, required instrument/date/note, optional status/action | 201 {item: observation} | 400, 413, 415 |
| GET /api/observations | Optional instrument and/or status (one value each, combined with AND) | 200 {items: observation[]} newest update first, possibly empty | 400 |
| GET /api/observations/:id | id | 200 {item: observation} | 400, 404 |
| PATCH /api/observations/:id | id and nonempty subset of writable fields | 200 {item: updated observation} | 400, 404, 413, 415 |
| DELETE /api/observations/:id | id | 204 no body | 400, 404 |

Errors follow {"error":{"code":"INVALID_INPUT","message":"Invalid status."}}. 400 INVALID_INPUT covers unsupported fields, missing data, invalid values, filters or IDs. 400 BAD_REQUEST covers malformed JSON. Missing JSON bodies fail validation. 404 NOT_FOUND means a valid but absent ID. Unknown routes return 404 ROUTE_NOT_FOUND. Oversize JSON returns 413 TOO_LARGE. Unsupported JSON encoding returns 415 UNSUPPORTED. All endpoints can return 500 INTERNAL for unexpected operation failures. Use %20 in In%20progress.

## observations collection
One document per personal sound observation. Single-user synthetic scope, no accounts or relationships. _id is BSON ObjectId and createdAt/updatedAt are BSON Dates. These server-managed fields serialize as a hex string and ISO UTC strings respectively. Only updatedAt changes on a patch apart from submitted fields. The five client fields are trimmed strings. Unknown fields and nonstrings fail. Limits are measured in JavaScript UTF-16 code units.

- instrument: Oud, Qanun, Nay, Darbuka or Riqq.
- date: real calendar date YYYY-MM-DD, stored as a local day without a time zone.
- note: 1–500 after trimming.
- action: 0–300, defaults to empty, clear by sending an empty string.
- status: Pending (default), In progress or Resolved. Enum values are case-sensitive.

## Queries and index
1. Reviewing an instrument's unresolved issues uses equality on instrument and a selected status. Store each as a separate top-level controlled string so the service can match both directly without parsing notes.
2. Opening a card for editing needs its observation and next step together. Embed note and action as bounded strings on the same document. One findOne reads both and a single update keeps related changes together without joins.
3. The list shows latest edits first, even for older rehearsal dates. Keep updatedAt distinct from date. At startup the repository creates db.observations.createIndex({updatedAt:-1,_id:-1},{name:"recent_first"}). It supports find({}).sort({updatedAt:-1,_id:-1}) by scanning in display order and breaking ties deterministically. Filtering can still scan unrelated keys. This is a small unpaginated list.

src/server.js opens the client and injects the repository. src/app.js handles HTTP and src/validation.js enforces input rules. Only src/repository.js runs application collection operations. See HTTP-EVIDENCE.txt for all requests and responses.

## Recorded JSON examples

### POST /api/observations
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
    "createdAt": "2026-12-26T15:57:01.826Z",
    "updatedAt": "2026-12-26T15:57:01.826Z",
    "_id": "6b2fe3cd1ec8b4bc33d1cc01"
  }
}
~~~

### GET /api/observations/6b2fe3cd1ec8b4bc33d1cc01
HTTP 200
~~~json
{
  "item": {
    "_id": "6b2fe3cd1ec8b4bc33d1cc01",
    "instrument": "Oud",
    "date": "2026-12-20",
    "note": "Low strings buzz.",
    "action": "Move the microphone.",
    "status": "Pending",
    "createdAt": "2026-12-26T15:57:01.826Z",
    "updatedAt": "2026-12-26T15:57:01.826Z"
  }
}
~~~

### GET /api/observations/6b2fe3cd1ec8b4bc33d1cc01
HTTP 200
~~~json
{
  "item": {
    "_id": "6b2fe3cd1ec8b4bc33d1cc01",
    "instrument": "Oud",
    "date": "2026-12-20",
    "note": "Low strings buzz.",
    "action": "Move the microphone.",
    "status": "Pending",
    "createdAt": "2026-12-26T15:57:01.826Z",
    "updatedAt": "2026-12-26T15:57:01.826Z"
  }
}
~~~

### PATCH /api/observations/6b2fe3cd1ec8b4bc33d1cc01
~~~json
{"status":"Resolved","action":"Moved the mic back."}
~~~
HTTP 200
~~~json
{
  "item": {
    "_id": "6b2fe3cd1ec8b4bc33d1cc01",
    "instrument": "Oud",
    "date": "2026-12-20",
    "note": "Low strings buzz.",
    "action": "Moved the mic back.",
    "status": "Resolved",
    "createdAt": "2026-12-26T15:57:01.826Z",
    "updatedAt": "2026-12-26T15:57:02.118Z"
  }
}
~~~

### POST /api/observations
~~~json
{"instrument":"Nay","date":"2026-12-21","note":"صوت ضعيف"}
~~~
HTTP 201
~~~json
{
  "item": {
    "instrument": "Nay",
    "date": "2026-12-21",
    "note": "صوت ضعيف",
    "status": "Pending",
    "action": "",
    "createdAt": "2026-12-26T15:57:02.126Z",
    "updatedAt": "2026-12-26T15:57:02.126Z",
    "_id": "6b2fe3ce3ff8959a423fe5b6"
  }
}
~~~

### GET /api/observations
HTTP 200
~~~json
{
  "items": [
    {
      "_id": "6b2fe3ce3ff8959a423fe5b6",
      "instrument": "Nay",
      "date": "2026-12-21",
      "note": "صوت ضعيف",
      "status": "Pending",
      "action": "",
      "createdAt": "2026-12-26T15:57:02.126Z",
      "updatedAt": "2026-12-26T15:57:02.126Z"
    },
    {
      "_id": "6b2fe3cd1ec8b4bc33d1cc01",
      "instrument": "Oud",
      "date": "2026-12-20",
      "note": "Low strings buzz.",
      "action": "Moved the mic back.",
      "status": "Resolved",
      "createdAt": "2026-12-26T15:57:01.826Z",
      "updatedAt": "2026-12-26T15:57:02.118Z"
    }
  ]
}
~~~

### GET /api/observations?instrument=Oud&status=Resolved
HTTP 200
~~~json
{
  "items": [
    {
      "_id": "6b2fe3cd1ec8b4bc33d1cc01",
      "instrument": "Oud",
      "date": "2026-12-20",
      "note": "Low strings buzz.",
      "action": "Moved the mic back.",
      "status": "Resolved",
      "createdAt": "2026-12-26T15:57:01.826Z",
      "updatedAt": "2026-12-26T15:57:02.118Z"
    }
  ]
}
~~~

### GET /api/observations?instrument=Nay&status=Resolved
HTTP 200
~~~json
{
  "items": []
}
~~~

### DELETE /api/observations/6b2fe3ce3ff8959a423fe5b6
HTTP 204
No body
