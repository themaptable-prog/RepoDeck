RepoDeck v2026.12.30.1 — Installable Chrome PWA
=================================================

UPDATE YOUR EXISTING GITHUB PAGES PROJECT
1. Extract this ZIP.
2. Upload the contents to the root of your existing RepoDeck repository
   (where index.html and repodeck.json are currently located).
   Keep the icons/ directory intact.
3. Replace index.html and 404.html. Add the manifest, service worker and
   favicon files. Do not delete or replace your existing repodeck.json.
   The release intentionally does not include a configuration JSON file.
4. Wait for GitHub Pages to deploy and open the published RepoDeck URL.
5. Press Install app, or use Chrome > Cast, save and share >
   Install page as app. The app opens in a standalone window.

FIRST-TIME INSTALLATIONS
Use the Developer settings menu to create/export a blank JSON if needed,
then upload it as repodeck.json. No default GitHub owner is imposed.

OFFLINE AND UPDATES
The first visit requires an internet connection. Wait for the Offline-ready
indicator; RepoDeck stores the interface and the last successfully fetched
published configuration. Published cover images are cached in the background
on a best-effort basis (limited by browser storage, file availability, and
a bounded cover cache). Individual linked apps must provide their own offline
support. GitHub scans/commit checks require an internet connection.

On a later deployment, look for the Update app button. Applying an update
reloads the page. Export developer edits before updating. Browser storage
and settings are maintained independently in each Chrome profile; the public
repodeck.json remains shared. Clearing site data removes local offline copies.

DEPLOYMENT PATHS
The manifest and service worker use paths relative to the installation folder.
GitHub Pages project deployments work at /YourRepo/. Custom HTTPS domains can
host RepoDeck at the domain root or an installation folder. For unusual
custom-domain subfolder routes where the root is ambiguous, set the
repodeck-root meta tag in index.html and 404.html to the installation path,
for example /RepoDeck/. Use the same value in both files.
The service worker is scoped to that folder and does not manage sibling apps.

LOGO
Double-click or right-click the new logo to access Developer settings.
The existing keyboard shortcut and swipe gesture still work.
favicon.ico contains 16, 32 and 48 pixel icons; favicon.svg is scalable.
The icons/ folder contains the install icons, maskable icon and touch icon.

VERSION
This update adds PWA installation, offline caching, application updating,
app branding and a logo shortcut. It retains the established RepoDeck JSON
format, existing scanner, image picker, animations, Playground, preferences
and repository context menu. It does not implement the proposed personal
decks or full developer workspace redesign.
