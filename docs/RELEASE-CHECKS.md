# Semstr 0.21.0 · Release checks

## One-way calendar subscriptions

Run the production build followed by npm test. The local database test upgrades an existing deadline link, checks the combined calendar with two fictional desks, and verifies cancellation, link rotation and revocation. The subscription tests cover IST, durations, deduplication and escaping. The desk test uses a mocked subscription to verify the setup screen. Google refresh timing and a real subscription require a separate opt-in test.

## Semstr 0.20.0

Check a single ERP screenshot under Grades. Review the semester, reported GPA, graded credits and course rows. After saving, expand Previous semesters and choose View grades. Scan the same term again to add missing rows. Existing entries should appear once and keep previously confirmed grades. GPA-only backups remain supported.

The reported GPA still determines the term contribution to CGPA. Subject rows are historical details. Test editing, a backup round trip and semester rollover with fictional results. The screenshot stays local. No new permissions or database migration are needed.

## Previous release · 0.19.2

Gmail skips previews with a project presentation schedule that could be mistaken for a submission date, and announcements about when the exam period starts. Check the original notice if the preview omits the actual deadline. Accepted tasks and existing marks stay unchanged.

Run the hosted build and then `npm test`. The [Connect checks](../tests/README.md) use fictional data and simulated browser APIs. Verify the installed version under Data & connections → Connection check, then check a linked inbox in Chrome. An installed background scan and a notification appearing on the desktop require separate live verification.

Blackboard deadlines explicitly labeled for multiple parallel batches can be reviewed by students in either listed batch. Mixed components still require all matches.

Update the files in the current unpacked Connect folder, reload the extension and refresh Semstr. No new permissions or database changes are required.

## Previous release · 0.19.1

Both packaged readers now use the SAMS read-only date picker. Tests replay the daily table with synthetic rows, missing, invalid and conflicting dates, historical reports and an empty day. Automatic checks require today in IST. Review is still required. Permissions and database schema are unchanged.

After updating Connect, reload it and refresh Semstr. Verify a scheduled run in Chrome with an active SNU session. Compare the date and rows in review with the official report before applying any marks.

## Previous release · 0.19.0

Run the hosted build followed by npm test. The suite includes reviewed quiz weights, duplicate and total checks, relative grading boundaries, connection diagnostics, the semester sender filter and protection against refresh races. Connect 0.19.0 uses the same permissions. No SQL migration is required.

The Gmail tests use a simulated inbox. A linked tab does not prove access. Check the source report with an authorized user before relying on any suggestions. Calendar subscription checks verify Semstr feed status only.

## Previous release · 0.18.0

Update the Chrome extension to 0.18 and refresh Semstr for the new sender filter. No additional Chrome permissions or database migration are needed. The sender list starts inactive for existing desks. Use Data & connections to configure it.

Synthetic checks cover exact addresses, mixed threads, duplicates, empty filters, course routing and Blackboard Activity cards. The live SNU portal loaded Activity, Courses and Due Dates. No upcoming due item was available to verify. Live extension delivery and Gmail preview extraction remain unverified. Use the official portals for confirmation.

## Previous release · 0.17.0

Calendar subscriptions are optional on cloud desks. The extension remains at 0.16.0. Run the existing build and test commands. For a new Supabase installation, apply feed.sql after semstr.sql, once. The feed uses the existing Supabase URL and publishable key.

Local tests cover account isolation, invalid links, rotation and revocation, event fields, update identity, calendar escaping, IST conversion and the seven-day window. Test subscription refresh with a consenting test desk before relying on it for urgent updates. Do not paste private feed URLs into bug reports.

## Previous release · 0.16.0

Both desk builds passed local checks for course contacts, quiz dates, pending weights and scored zeroes. Simulated extension checks cover opt-in, account changes, exact sender matching, shared instructors, Blackboard course filters, duplicate suppression, manual pause and disconnect.

Verify with a real first-lecture deck, your own signed-in Gmail Inbox and a Blackboard course before relying on automatic checks. Portal layouts can change. Review all suggestions and keep manual imports available. [Installation and use](../CONNECT.md) · [Live desk](https://semstr.vercel.app/)

## Previous release · 0.15.0

**Release check · 29 December 2026 IST**  
[App](https://semstr.vercel.app/) · [Start without an account](https://semstr.vercel.app/device.html) · [Privacy](https://semstr.vercel.app/privacy.html) · [Extension ZIP](https://semstr.vercel.app/Semstr-Connect.zip) · [Manual](https://semstr.vercel.app/manual.html) · [Source](https://github.com/its-me-ryan/semstr/releases/tag/v0.15.0)

The website works without Connect. The owner reports External / In production, identity-only sign-in, the signup hook enabled and the Google privacy link saved. Complete the outstanding live checks before broad promotion.

## Break planner and desk controls · 0.15.0

The [illustrated manual](../MANUAL.md) uses only demo screenshots. The website build decodes the sample JPEGs from manual-images.json. The code for the December calendar patch is included in this release.

- Local build and test suite passed for device and cloud. Break checks include practical weighting, unmarked and cancelled sessions, competing targets and exams. Grade tests cover weighted SGPA, what-if, bonus, best quizzes, reported GPA and thresholds at 35 and 90.
- Live Chrome sample desk checks covered assignment arrows, completion and reopening, timetable navigation, class entry, ERP and SAMS dialogs, preferences, help, the tour, grades and time-off suggestions. The weighted example produced 7.50 and 9.00. The local PDF override and restore were tested on the preceding calendar build.
- These checks do not certify every device, authenticated campus portal, Google permission, destructive action, or multi-account cloud operation. No personal data or calendar events were changed.

## Calendar PDF and term checks · 0.14.1

Semstr replaced hourly checks with a first successful check per term per browser. The desk can preview a local SNU calendar and restore the registrar dates. All local tests passed, including refresh timing in IST, offline fallback, manual overrides and desk isolation. The public feed and file reader agreed on Spring and Summer 2027 and Monsoon 2026. The browser retains the public feed. Only confirmed calendar entries join the desk. No schema or extension change.

## Class editor and registrar feed · 0.14.0

**Production verified on 29 December 2026 IST.** We tested [Semstr](https://semstr.vercel.app/). The [calendar feed](https://semstr.vercel.app/api/calendar) returned HTTP 200 with Monsoon 2026, Spring 2027 and Summer 2027. In the live sample desk, the calendar showed 11 January through 29 April. A Friday CCC for the second half produced seven meetings, and the course appeared in Attendance and Grades. We closed the Google Calendar export without creating external events. Signed-in cloud saves and university portals were outside this demo check.

[Calendar index](https://snu.edu.in/home/mandatory-disclosure/academic-calendar-all/) · [Class guide](GUIDE.md)

The full suite passed locally, including half terms, multiple weekdays, batch and time conflicts, closure and exam suggestions, updated dates and offline fallback. The registrar parser was checked against Monsoon 2026, Spring 2027 and Summer 2027. The hosted endpoint reads only public PDFs from the university index. There is no student input or credential. Recheck on calendar layout changes. Exam exceptions, changed weekday schedules and external Google Calendar copies need manual review.

Connect stays at v0.13.0. No database migration.

## Desk controls and timetable · 0.13.0

[Connect guide](../CONNECT.md). No database migration or added Chrome permissions.

- Local build and full suite passed on both generated desk variants. Synthetic CSV and ERP review covered empty setup, independent batches, timetable-driven grade and attendance cards, duplicate and conflict rejection, saved grades, targets and marks, and backup-gated sample removal.
- Simulated extension tests covered tab linking, origin changes, account separation, controls, permission confirmation, manual pause, one-time alarms, disabled sources, SAMS and recurring checks skipping Gmail. Live Chrome installation, portal sessions, real alarms and two-account cloud isolation still need student-browser testing. Use only consented dummy data.

## Continuity and Connect · 0.12.0

[Connect setup and source](../CONNECT.md). The developer ZIP is optional. No schema migration, new scopes or paid services.

- Build and full local suite passed. The Supabase SDK used mocked HTTP for the callback, saved session and read. Simulated cases covered tab-only and remembered restarts, sign-out, duplicate clicks, identical copies, mandatory replacement backup, stale revisions, changed device records, account changes, failed readback and four pairing states.
- For the live check, use only synthetic records in a private test profile. Opt in, sign in, review **Copy to cloud**, check **Synced**, close the browser and reopen the homepage. Confirm the record and sign out. Reopen to check sign-out. Testers must each use a synced desk. The earlier device result cannot establish cloud isolation. Recheck a fresh SNU signup, outside rejection and two-way isolation with consent.
- Chrome installation, live portal layouts, actual notifications, remembered SNU sessions and real data transfer remain unverified. Keep manual imports available. No student records are needed for the tests.

## Appearance patch · 0.11.1

This version stores mode and accent independently in the current browser. No academic data is moved. The live demo retained dark/teal and light/blue after reload. The device setup page picked up the same dark/teal selection. The full suite passed including both startup paths and blocked preference storage. Connect stays at 0.11.0.

Use a signed-in desk showing **Synced** on each side of the two-account test. **Saved on device** means local storage only. In 0.11.1 the link opened sign-in separately. In 0.12.0 use Copy to cloud.

## Public device desk

Anyone can use the device link in a current browser with site storage and Web Locks enabled. One desk per browser profile. Anyone using that profile can open it. Use a private device and export a backup under Data & connections before clearing storage. The public desk loads no Supabase or Google client. It does not merge with the separate SNU cloud desk. Use Backup JSON and Restore backup for an intentional transfer after backing up the destination.

This version serves the device route and Connect 0.11.0. The public homepage opened setup without a login. Reload, stale edits, owner changes, quota failures and damaged data passed local simulations. All ten downloaded extension files matched the local build. Run `npm run build` with hosting variables set, then `npm test`.

One existing SNU account completed Google sign-in and a dummy save, reload and cleanup during 0.10.2. Signup and identity triggers and owner access remain in force. No backend changes.

## Acceptance checks · 28 December 2026 IST

The full local suite passed again. The deployed Supabase signup function admitted a synthetic SNU address and returned 403 for a synthetic outside address. The identity check rejected a wrong Workspace domain. Both database triggers and owner row security were enabled. Anonymous desk reads and saves were denied.

| Check | How to verify | State |
| --- | --- | --- |
| Fresh SNU signup | Use a consenting new SNU account with Google sign-in. Confirm setup opens and a dummy task survives reload. | Pending |
| Separate SNU desks | Each student adds a distinct dummy task in their own browser. After both see Synced, reload and confirm only the owner's marker appears. Remove both markers. | Pending |
| Outside Google account | Use a consenting non-SNU account. Confirm denial and no new desk. Record whether Google or Semstr prevented access. | Pending |
| Google branding | Privacy link and production status reported by the project owner. | Owner confirmed |
| Connect | Verify each source below with the installed 0.11.0 build. Save no real records during checks. | Simulated only |

## Live Connect checklist

Use the same account in a private Chrome profile. Do not share passwords, tokens, messages, grades or screenshots of records. Check **Connect** for the last scan time. Dismiss sample suggestions and disable optional checks when done.

- **Blackboard** — Compare a visible deadline with the queued time and batch. Check a submitted item and refresh to rule out duplicates.
- **ERP** — Compare one weekly class and a term GPA in preview. Leave mismatched sections unselected.
- **SAMS** — Select **Check SAMS now** and compare date, section and status. An empty day must produce no absences. Verify the scheduled check two hours after the last class on a teaching day.
- **Gmail** — Select a harmless sample deadline in the message and check that only the selection contributes a suggestion.
- **Reminders** — Enable notifications. Use a dummy task due in 24 hours and a few minutes. Check for a single reminder, then remove the task.

## Verification and open steps

- Timing regression tests covered assignments, exams, quizzes, IST month boundaries, completed tasks, the unchanged class alert and migration with reminders on and off. Browser notifications were simulated.
- Local build and npm test passed, including synthetic portal layouts, compiled reader and simulated extension worker, reminders, opt-in, duplicate handling, batch checks, isolation, backup and rollover. Local Postgres tested two dummy owners, stale writes and denied access.
- The extension was not installed in a signed-in student browser. Portal tests use fixtures.
- Live read-only checks verified the public privacy page, enabled signup and identity triggers, the stored Google identity issuer, subject and hosted-domain checks on desk access, owner RLS and anonymous denial. Dummy inputs passed the SNU prefilter and rejected outside and missing-domain cases. The owner confirmed the dashboard hook is enabled.
- Keep the pilot limited while verifying account isolation. Test installation on a clean Chrome profile and compare each portal with the official result. Live two-student isolation is pending. With consent, use two separate SNU profiles and one distinct dummy task per desk. Wait for Synced, reload both, verify each sees only its own test task, then remove both. Verify a new SNU signup, denial of a real outside account and the Google branding privacy link before wider access. Never share passwords or tokens. Recheck free-project health before January.

[Detailed usage and legacy editions](GUIDE.md) · [Hosting guide](HOSTING.md)
