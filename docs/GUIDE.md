# [Open the illustrated student manual](../MANUAL.md)

# Semester changes and GPA in the hosted beta

Choose Grades → Read GPA screenshot. Choose a PNG, JPEG or WebP showing one ERP Student term information page. The browser loads Tesseract.js, its WebAssembly engine and English data from this site. Verify the term, reported GPA, graded credits and subject rows, and select the current or a previous term. Open Grades → Previous semesters → View grades to see confirmed subjects. Scan a saved semester again to add missing subjects. You can also enter a result manually. Only confirmed fields are saved. A reported GPA takes precedence over the current course estimate. The estimated CGPA weights each result by graded credits. Keep terms already covered by Prior results out of individual entries. Retakes and rounding can change the official value.

Choose Grades → Start new semester. Check your final result or mark it pending, name the next term and download the full backup. Verify you have the file before confirming. The new desk keeps GPA summaries and their saved subject grades, earlier CGPA and preferences. To add a pending term later, use Enter term GPA and choose Previous semester. To go back, back up any new work and use Data & connections → Restore backup. Restoring replaces the active desk.

## Daily attendance in the hosted beta

Choose Attendance → Import SAMS → Daily Attendance View. Copy the dated table from SAMS or enter the report date when pasting rows without a date. Every row needs a course code, numbered component, start and end, and a P or A. Semstr compares the exact completed meeting in IST. It ignores missing records, conflicting statuses, cancellations and wrong sections. Only checked changes are saved. Course-wise report remains available.

### Optional daily attendance checks

Extract Semstr-Connect.zip from the hosted beta, go to Manage extensions, enable Developer mode and load the extracted folder. On a private desktop browser, sign in to SNUlinks and your personal Semstr desk with the same student account. Open Attendance → Import SAMS → Semstr Connect and explicitly enable it. Use Check SAMS now and Refresh queue to test. Compare the date, times and statuses with the official page before saving. The report cannot verify whose account is open. Never use this on shared profiles.

Checks use the last timetable sent from Semstr on this device. Reopen the desk after changes elsewhere. The alarm targets two hours after the last non-cancelled meeting in IST and can run late if asleep. A second check may run an hour later on the same date. A day that has rolled over needs a manual paste. The browser opens a background tab at the exact daily view and closes it on success if still inactive. Sign-in prompts and unsupported pages can remain open. No attendance is submitted to SNU. Disable checks and clear the queue from the same panel before switching accounts.

The extension is experimental. Live SAMS sign-in, DOM compatibility and cross-browser behavior need validation. Only use it where permitted. The ZIP is built from sams-build.cjs, sams.js, sams-content.js and sams-worker.js. There are no third-party services or remote scripts in the extension.

## Import a weekly ERP PDF in the hosted beta

In ERP, print My Weekly Schedule to one PDF page with selectable English text and all seven columns. In Timetable, choose Import ERP PDF. Review the detected dates, course codes, section numbers, times and rooms. Only courses with selected meetings are added. Course codes stand in for missing names. Verify credits separately.

The printed week is the default. To create a weekly pattern, choose Repeat weekly or skip dates and enter teaching dates and exclusions. Review the resulting meetings, uncheck exceptions and confirm. A holiday week may omit classes. Use separate imports for varying weeks. Existing meetings and attendance are preserved. Duplicates, clashes and different batches of a known component are skipped. Review changes manually if ERP updates an existing meeting.

Mozilla PDF.js loads on demand from this site and reads the PDF in the browser. No ERP password, external parser or stored PDF is needed. This is a snapshot, with no automatic ERP updates. Scans and multi-page layouts are unsupported. Run node tests/erp-test.mjs with an optional local PDF path to test an export privately.

## Elective calendars and quick tour

Choose **Timetable → Add class** or **Add UWE / CCC**. Pick Regular, UWE (university-wide elective) or CCC (common core curriculum). Enter your course code, name, component, batch and time in IST. A saved course can fill in those details. Choose **Once** for a single class or **Weekly** for a series. For different times or batches, add each slot separately.

For weekly meetings, choose an SNU teaching term or custom dates and select the weekdays. When the registrar lists the two halves, choose the correct half for a short course. **Review dates** shows every proposed meeting. University closures and exams start unchecked. Restricted holidays remain selectable. Time clashes are blocked. Check your registration before saving. **Edit details** takes you back without adding classes.

Open **SNU calendar** from Today or Timetable. Semstr checks the [registrar’s calendar list](https://snu.edu.in/home/mandatory-disclosure/academic-calendar-all/) once per term in each browser on opening (January, June and August in IST). Failed checks retry on a later open. **Refresh dates** checks on demand. The shared feed may be cached for about an hour.

Choose **Upload calendar PDF** for an original, one-page SNU academic calendar with selectable text (up to 5 MB). Check the teaching dates, open **Review all dates** and choose **Use these dates**. Back or Close discards the preview. Only the extracted entries are saved in your desk. They take priority for this term across refreshes. Choose **Use registrar dates** to restore the published version, or **Remove uploaded dates** for a term that has no online version yet. Use **Import ERP PDF** separately for your personal weekly timetable.

 If a document changes format or is unavailable, verify the source PDF. Saved dates remain available. A new calendar never changes existing meetings by itself. Review affected closure dates and choose which future classes to cancel. Make-up days and schedule swaps need manual confirmation.

In an ERP PDF or Connect week import, use **Use teaching dates** when a matching term is available. Verify the range and exclusions. Imports and manual classes populate Grades and Attendance. Check course credits separately.

**One-way Google Calendar setup** is under Data & connections → Google Calendar sync on a cloud desk. The timetable link includes confirmed classes, open deadlines and entries marked Academic date. Copy the link to Google Calendar → Other calendars → + → From URL. Keep it private. Skip any separate exports for the same events. To import deadlines, explicitly choose an .ics file and review the matches.

**Elective calendar** groups upcoming UWE and CCC meetings. Download the calendar file or open an event draft in Google Calendar. Save each series once. Edit existing Google events separately after timetable changes.

New desks get a five-step tour with Back, keyboard navigation and reduced-motion support. Open Help for the detailed walkthroughs. Advanced options groups extra task, grade, layout and connection controls. Existing backups, draft IDs and storage keys are unchanged.


A personal academic dashboard for SNU. Tested against a draft Spring 2027 timetable covering 236 meetings across 11 sections. The demo uses a fixed clock on 8 February 2027. Personal desks use IST. Confirm your own batches, credits and schedule.

## Local use and hosting

Open dist/index.html in a browser. Use a private device and make a JSON backup before clearing site data or switching browsers. The local build stores your desk in semstr.local.v1. No AI or external asset requests are needed. The Sites preview is private. The static service worker caches the app shell only on a standalone HTTPS origin or localhost, outside the owner-only Sites host. It does not implement cloud sync.

Run node tests/test.cjs and node tests/verify.cjs with Node 18+. Run node scripts/build.cjs to generate build/Semstr.html and the separate SNU Apps Script package in build/snu. Open Setup.html in that folder for setup. No package installation is required.

## Student deployment

Create a separate Apps Script project with the SNU account. Keep the source private. The web app is designed to run as the accessing user with DOMAIN access, never as the owner. The server checks the active and effective addresses and rejects missing, mismatched or non-snu.edu.in accounts. This is a domain restriction, not an enrolment check. SNU account access, service scopes and real two-account isolation require live validation before sharing the URL. The release does not include passwords, tokens or private academic records.

The cloud build uses per-user properties and checks revision numbers to prevent silent overwrites. Personal desk data syncs on save. Wait for Synced before closing. If a revision conflicts, export the local version before loading the cloud copy. Cloud use needs a connection. Local and cloud versions are separate, with JSON backup transfer between them. Demo records are examples.

Optional Google actions require authorisation. Read-only Gmail scans recent matching course and Blackboard notification text on demand for review. It does not modify mail or import attachments. Direct Blackboard and ERP access are not connected. Calendar import reads selected calendars for review. Export sends selected deadlines to a separate calendar and skips identical entries in that calendar. It does not maintain live two-way edits. Drive creates folders only for selected courses. Test these features with sample data before distribution. No external services are contacted by the automated tests.

## Review and limits

SAMS is authoritative. Use complete timetables for forecasts. Each practical counts as one hour, with all components pooled by course. The simulator changes no marks. Import only matching sections. The course-wise SAMS parser recognises P and A and requires matching dates and section labels. Timetable CSV uses one row per meeting without embedded commas. Deadline parsing is best effort. Check all candidates, especially missing times, relative dates and ambiguous section references. Calendar files with recurrences or unsupported time zones may be skipped. Backups support Semstr desks, separate from the previous personal Study Desk.

## History

- v0.1 introduced local onboarding, the timetable, attendance and tasks.
- v0.2 added the assignments banner and guided tour.
- v0.3 adds a glass interface, course grades, weighted assessments, absence simulation, deadline and timetable imports, backup and restore, calendar export, expanded tutorials and the separate Google Apps Script build.

