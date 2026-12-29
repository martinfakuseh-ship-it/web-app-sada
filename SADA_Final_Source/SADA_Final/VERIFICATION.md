# Final verification • SADA 5.0.0

All listed checks passed. The API and Chromium runs used separate temporary databases. See evidence/api.txt and evidence/browser.txt. Screenshots in evidence come from the browser test.

| Action | Expected | Actual |
|---|---|---|
| Save an Oud note | Create a Pending record. | 201. MongoDB assigned an ID. |
| Reload the page | Read the same note. | 200. All saved fields matched. |
| Edit the next step and status | Keep the ID and show Resolved. | 200. The card showed the new action and status. |
| Filter by instrument and status | Show only exact matches. | Oud and Resolved returned one. Nay and Resolved returned zero. |
| Delete the Nay note | Remove only that note. | 204. A later GET returned 404. The Oud remained. |
| Send status “Done” | Reject the edit and keep the note. | 400 INVALID_INPUT. A second read matched the original. |
| Send a blank note or impossible date | Reject both requests. | 400 for spaces and for 2026-02-30. |
| Use a wrong password | Deny access. | 401. Valid sign-in returned 200. |
| Sign in as rana | Hide Martin’s records. | Empty list. GET, PATCH and DELETE on his ID each returned 404. |
| Send a new ownerId | Reject an ownership change. | 400. The original owner stayed martin. |
| Sign out and reuse the cookie | Block the old session. | Logout returned 204. A later POST returned 401. |
| Wait past the deadline | Reject the save and keep the draft. | 401. Signing back in restored the text. Retry returned 201. |
| Restart Express | Require login and keep the record. | 401 before login. Then 200 with the same ID and fields. |
| Interrupt a save | Show the failure and keep input. | The editor showed “Draft kept” and retained the Arabic text. |
| Use a 360 px viewport | Fit the page without sideways scrolling. | The list fit within 360 px. Save and delete worked. |
| Press Tab, then Enter | Show focus and reach the editor. | A 3 px outline appeared on Add observation. Enter focused Instrument. |
| Save an Arabic note | Display the original text right to left. | Text matched. The browser reported lang=ar and direction=rtl. |

## Repeat the checks

Run npm.cmd test after setup with MongoDB running. It starts Express on free ports, signs in, creates synthetic records, restarts Express and compares the saved document. The 30 counted requests cover the observation API. Login, logout, session and database assertions are additional. The expiry test uses a two-second session. The normal app uses 30 minutes. Each test database needs create, read, write, index, buildInfo and drop permissions.

For a manual expiry check, temporarily set SESSION_SECONDS=10 in .env, restart Express, sign in, fill a note and wait 11 seconds. Save, sign back in with the same account and retry. Restore 1800 and restart. For the network check, switch DevTools Network to Offline before saving, then return to Online and check the list before retrying.

For a manual display check, use browser device mode at 360 px. Tab from Sign out, press Enter on Add observation and enter صوت الناي ضعيف. Save. Verify the Arabic note reads right to left and the buttons are usable.

## Optional automated browser check

Only this extra test needs Python and Playwright. Run from SADA_Final after setup with MongoDB running. Use python3 instead of python if needed.

~~~sh
python -m pip install playwright==1.62.0
python -m playwright install chromium
python test/browser.py
~~~

The script starts its own Express process with a 10-second session and a unique database. It writes screenshots to browser-results and removes its test database. Set CHROMIUM_PATH only to use an existing Chromium binary. The recorded run used Chromium 131 on Linux. The screenshot test uses a simulated network interruption. The expiry wait is real. Windows and physical phones were not tested.

## Known limits

Only two synthetic users are available. Sessions end on restart. Drafts survive reauthentication in the open tab only. There is no public deployment or audio processing.
