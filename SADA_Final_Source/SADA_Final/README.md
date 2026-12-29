# SADA • Personal sound observations
Milestone 5 core · version 5.0.0 · plain JavaScript, Bootstrap, Express and MongoDB

A musician can keep a private rehearsal log. Sign in, choose an instrument and date, write what you heard, and save. Filter the list, edit the next step or status, or delete a note after confirmation. Use only the two synthetic accounts and sample notes.

## 1. Start MongoDB

Use Node.js 24 with npm and a local MongoDB Community Server. The test run used Node 24.24.0 and MongoDB 7.0.14. Stop any older SADA app using port 3001.

If MongoDB already runs on 127.0.0.1 port 27017, skip this step. Otherwise, in PowerShell, use the path to your installed mongod.exe. This example matches the E: drive installation. Keep this terminal open.

~~~powershell
New-Item -ItemType Directory -Force -Path "E:\sada-final-data"
& "E:\mongodb-windows-x86_64-9.0.9\mongodb-win32-x86_64-windows-9.0.9\bin\mongod.exe" --dbpath "E:\sada-final-data" --bind_ip 127.0.0.1 --port 27017
~~~

On macOS or Linux, start your local MongoDB service or run these commands in a separate terminal.

~~~sh
mkdir -p "$HOME/sada-final-data"
mongod --dbpath "$HOME/sada-final-data" --bind_ip 127.0.0.1 --port 27017
~~~

## 2. Install and run

Extract the ZIP. Open **SADA_Final** in VS Code. In a new terminal, make sure this README and package.json are in the current folder. Run each line in order. On macOS or Linux use npm in place of npm.cmd.

~~~powershell
npm.cmd ci
npm.cmd run setup
npm.cmd test
npm.cmd start
~~~

Expect **PASS 30 HTTP checks** followed by a server address after start. Open [SADA](http://127.0.0.1:3001/) through Express. Opening index.html directly skips the API. Leave the server running. Press Ctrl+C to stop it.

## 3. Sign in and check the app

1. Open the generated .env privately. Choose martin and enter the value of MARTIN_PASSWORD.
2. Add an Oud observation such as “Low strings buzz.” Reload the page. The same note should appear.
3. Edit the action to “Moved the mic back.” Select Resolved and save. Filter by Oud and Resolved.
4. Sign out. Choose rana and use RANA_PASSWORD. Martin’s Oud note should be absent.
5. Sign back in as martin and delete the test note. Confirm that it disappears.

## Configuration

Setup creates .env from .env.example and generates two random passwords and a session secret. Running setup again keeps the existing file. Start in a fresh folder. Never publish .env, passwords, session cookies or node_modules. Node loads .env through the start and test scripts. Existing system variables take priority.

| Setting | Purpose |
|---|---|
| MONGODB_URI | Local MongoDB address. Use a disposable development server. |
| DB_NAME | sada_final. MongoDB creates the collection and index on first startup. No seed step. |
| PORT | 3001 on 127.0.0.1 |
| SESSION_SECONDS | Fixed lifetime from sign-in, 1800 seconds by default. Valid range 1 to 86400. |
| SESSION_SECRET | Generated secret, at least 32 characters |
| MARTIN_PASSWORD, RANA_PASSWORD | Different local passwords for the two test accounts |

If setup is missing, check that package.json shows version 5.0.0. If startup fails, check the MongoDB process, port and .env. If login fails after restarting, sign in again using this folder’s passwords.

## Verification and design

- [Architecture](ARCHITECTURE.md) explains the files, database and request flow.
- [API contract](API.md) lists all endpoints and examples.
- [Verification](VERIFICATION.md) gives expected and actual results plus optional browser test instructions.
- [API log](evidence/api.txt) and [browser log](evidence/browser.txt) show separate test runs. Test data is removed after each run. The normal app uses its own database.
- [Checkpoint](CHECKPOINT.txt) identifies this source snapshot. Keep the folder together when adding it to the course repository.
