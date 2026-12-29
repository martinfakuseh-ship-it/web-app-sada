# SADA | Milestone 3 | Personal sound observations

Standalone local backend for the individual project. A single synthetic sound engineer records a note, the next action and progress for an instrument. Earlier interface files remain separate. No audio, AI, accounts or UI integration.

## Run in VS Code on Windows
Open this folder (the one containing package.json). Use Node.js 24 and a running MongoDB Community server. The recorded run used Node v24.24.0, npm 11.21.3 and MongoDB 7.0.14. The app does not start mongod.

1. Start your local MongoDB service from Windows Services if it is stopped. If installed manually, create a dedicated data folder and run mongod --dbpath "C:\path\to\data" in a separate terminal with a real path. Leave that process running.
2. Open a PowerShell terminal here and run these once.

~~~powershell
npm ci
Copy-Item .env.example .env
~~~

3. The sample targets the default local MongoDB server. Adjust MONGODB_URI and DB_NAME privately if needed. PORT defaults to 3000. Both scripts use Node's --env-file-if-exists=.env flag. Existing environment variables take precedence. No dotenv package is required. Never commit .env or share your database URI. Use a local development database, never production. Startup creates the observations collection and recent_first index if absent. There is no seeding.
4. Run npm test. Expect PASS 20 HTTP checks. Run npm start for manual use. Open http://127.0.0.1:3000/api/observations in your browser. An empty items array is normal on the first run. The server binds to loopback. There is no homepage.
5. For manual verification leave npm start running and open a second PowerShell terminal.

~~~powershell
$base = 'http://127.0.0.1:3000/api/observations'
$body = @{ instrument='Oud'; date='2026-12-20'; note='Low strings buzz.' } | ConvertTo-Json
$saved = Invoke-RestMethod -Method Post -Uri $base -ContentType 'application/json' -Body $body
$id = $saved.item._id
$id
Invoke-RestMethod -Uri "$base/$id" | ConvertTo-Json
~~~

Stop only the app with Ctrl+C in the first terminal. Run npm start there again with the same .env. In the second terminal run the GET again, then update and delete the synthetic record.

~~~powershell
Invoke-RestMethod -Uri "$base/$id" | ConvertTo-Json
Invoke-RestMethod -Method Patch -Uri "$base/$id" -ContentType 'application/json' -Body '{"status":"Resolved"}' | ConvertTo-Json
Invoke-RestMethod -Uri "${base}?status=Resolved" | ConvertTo-Json
Invoke-RestMethod -Method Delete -Uri "$base/$id"
curl.exe -i "$base/$id"
~~~

## Test design
test/verify.js starts two successive Node processes on OS-selected ports and calls them with fetch. It uses one fresh sada_test_<ObjectId> database on MONGODB_URI, overriding DB_NAME for isolation. It requires permission to create and drop that temporary database, inspect indexes and read the server version. It removes only that test database at the end. It never needs a separately running Express server. HTTP-EVIDENCE.txt contains the captured run. New runs generate new IDs, ports, timestamps and process numbers. A failed connection means you should check the MongoDB service and URI. A port conflict on manual startup can be resolved by changing PORT.

## Source and reuse
See API.md for the contract, document model and decisions. The field names, allowed values and recent-first behavior follow the existing SADA V2 interface. Module 9–11 concepts informed the separation between routes and repository. ChatGPT assisted in writing this implementation, tests and documentation. Express and the official MongoDB driver are npm dependencies. The project does not import the course lab source. Review and follow the course rules for assistance and attribution.
