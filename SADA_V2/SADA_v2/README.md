# SADA V2 | Personal sound observations

Corrected Module 4 interface prototype. Keep the original submission separately.

Extract the entire ZIP, open SADA_v2 and double-click index.html. Keep all files together. No installation, server, login or internet connection is needed. Use synthetic data only. Notes are local to this browser and file location. Some browsers restrict localStorage for local files. In that case changes last for the current page session.

## Walkthrough
1. Open Observations. Filter the three sample cards by instrument or status.
2. Choose Add observation. Select an instrument, check the date, enter a note, optionally suggest an action and select a status. Save observation returns to the list.
3. Choose Edit on any card. Change the prefilled fields and Save changes, or Cancel to discard. Saving clears filters and puts the changed record first.
4. Delete asks for confirmation. Use Tab to check the cyan outline and Enter to activate a button. The Oud card has a right-to-left Arabic note.

## Structure and reuse
The earlier SADA HTML/CSS prototype supplied the dark and gold palette and semantic page structure. The instrument gallery and analyzer preview were replaced by the observation workflow. ChatGPT assisted with the revised HTML, styling, JavaScript and evidence. Bootstrap 5.3.3 CSS (https://getbootstrap.com/docs/5.3/) provides the grid, forms, buttons and cards. Its distribution and MIT license are included. style.css adds the theme, responsive spacing and focus. app.js handles the form, filters and local records. No audio capture, upload, analysis, AI service or backend is used.

At 1280px the list and form use seven and five Bootstrap columns. At 360px the form follows the list. The header button jumps to it.
