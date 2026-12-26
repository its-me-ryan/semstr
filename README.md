# Semstr • v0.2 private preview

Open dist/index.html in a modern browser or serve dist/ as a static project. No dependencies, build process, analytics or external API calls. Run node test.cjs from this directory for timetable checks.

Try the demo uses a fixed 8 February 2027 clock and synthetic tasks and marks. Personal setup uses current India time. The optional ECE template is a 236-session draft for review only. Start empty for other branches. Complete the full timetable and review any cancellations before relying on forecasts. SAMS remains authoritative.

Storage is browser-local under semstr.local.v1. Use a private device. This is separate from the old Study Desk and does not read or migrate old records. Do not store sensitive records in this preview. Clearing site data deletes entries.

Before student release, add SNU-only identity, per-user storage, sync conflict handling, backup support, offline caching, and approved university imports. No official university sync or authentication is enabled. Keep the project private until reviewed. Never commit student records or credentials.

## Releases

- v0.1 introduced the dashboard, setup, weekly timetable, tasks and attendance.
- v0.2 replaces the next-class banner with open assignments, ordered by deadline. Other tasks remain separate. Existing personal tasks keep their type until edited. The Help centre offers a 22-step guided tour with six entry points, spotlight, Back, Next and Exit. Left and right keys navigate, and Escape returns to the original page.

The walkthrough uses temporary example data. Timetable and attendance figures in the example are illustrative. This build is for private testing only.
