<div align="center">

<img src="./dist/mark.svg" width="60" alt="Semstr logo">

# Semstr

**Your semester, sorted.**

An independent planner for SNU students. See what's due, plan your week and track attendance against your own targets.

[**Student manual**](MANUAL.md) · [**Open a device desk**](https://semstr.vercel.app/device.html) · [Sign in or try the demo](https://semstr.vercel.app/) · [Download Connect](https://semstr.vercel.app/Semstr-Connect.zip) · [Privacy](https://semstr.vercel.app/privacy.html) · [Code map](#code-map)

</div>

<a href="https://semstr.vercel.app/">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/user-attachments/assets/bc7141e5-9de3-4c8e-9751-d9898cb5ebf0">
  <img width="100%" alt="Semstr demo showing Alex’s next assignment, Monday classes and tasks" src="https://github.com/user-attachments/assets/84f8ec8a-38a0-4730-b477-848bb4bd76dc">
</picture>
</a>

## Start your semester

1. **Open a [device desk](https://semstr.vercel.app/device.html).** Enter a first name and set a personal attendance target. All new desks start empty. Sample records appear only if you request a demo or tour.
2. **Build your timetable.** In **Timetable → Import ERP PDF**, choose your weekly schedule. Confirm lecture, tutorial and practical batches separately. Use **Add class** or **Add UWE / CCC** for single meetings and weekly series. Confirmed meetings populate Attendance and Grades. Enter credits in Grades when ERP supplies only a course code.
3. **Add your first deadline.** Choose **Add assignment** or import a notice under **Data & connections**. Check the course and due time in IST before saving.
4. **Send your timetable and deadlines to Google Calendar.** On a cloud desk use **Data & connections → Google Calendar sync** to choose **Timetable and deadlines** or **Deadlines only**. Anyone with the link can see the included events. Semstr never reads Google Calendar automatically. In Google Calendar select **Other calendars → + → From URL**. Keep the link private. Google controls refresh timing. [Setup and privacy](MANUAL.md#schedule-exams-and-sync-google-calendar)
5. **Manage Tasks.** Exams and quizzes enter the list seven days beforehand. See later dates under **Scheduled**. Select tasks to delete or clear completed items after reviewing the list.

| View | What you can do |
| --- | --- |
| **Today** | See the next assignment, today's classes and other tasks. |
| **Attendance** | See how many hours you still need and how many you can skip per course. Mark past classes to resume forecasts. SAMS is the official record. |
| **Tasks** | Track submissions, deadlines and checklists. Export a calendar for classes and unfinished work. |
| **Grades** | Review an ERP GPA screenshot, track weighted grades and keep GPA history with subject grades when starting a new semester. |

> [!TIP]
> One browser profile holds one device desk. Anyone using that profile can open it. Use **Data & connections → Backup JSON** before clearing site data or changing devices. The SNU cloud desk has separate storage. Light or dark mode and accent colour stay in the same browser profile across both desks.

## Plan a break

Under **Attendance → Find time off**, compare up to three breaks against your course targets, unfinished deadlines and known exam dates. **Check dates** simulates a specific absence. Neither action marks attendance. Open **Grades → Edit grades** to record credits and compare what-if results. The same colour identifies a course across tabs.

See the [web manual](https://semstr.vercel.app/manual.html) or choose **Customise desk → Advanced options → Illustrated manual**. The eight-step tour uses demo data.

## Plan around the academic calendar

Open **SNU calendar** from Today or Timetable. The planner checks the [official registrar page](https://snu.edu.in/home/mandatory-disclosure/academic-calendar-all/) on the first successful check each Spring, Summer and Monsoon per browser. Choose **Refresh dates** to check again or **Upload calendar PDF** to review a one-page SNU calendar and use it for your desk. Select a term, choose weekdays and review the dates before saving. **Review closure dates** lets you update affected future meetings. Verify exceptions with your instructor. See the [class guide](GUIDE.md) for half-term CCCs, timetable imports and Google Calendar exports.

## Take your desk with you

Choose **Sign in with SNU Google** on the homepage. On your own browser, tick **Keep me signed in** before signing in to reopen your cloud desk next time. Leave it off on shared devices and sign out when finished.

Already using a device desk? Open **Data & connections → Copy to cloud**. Check the account and the summary before confirming. An existing cloud desk requires a backup and explicit replacement confirmation. There is no automatic merge. The device original stays in this browser. For future updates, work in the desk labelled **Synced**.

## Semstr Connect

Open **Data & connections → Connection check** to see the cloud revision status, calendar link status, extension version, linked tabs and last reads. A signed-in cloud desk checks for changes on return and every 45 seconds while visible and idle. It leaves open forms and unsaved edits alone.

For a notice such as “Quiz 1 on 18 January 2027 at 10 AM carries 10% weightage”, the date and grade component have separate checkboxes. The score remains pending.


**Gmail senders** is under **Data & connections**. Add professor, TA or department addresses without importing slides. Install or reload Connect 0.19 first. Keep **Only check these addresses** on for exact matches.

**Choose sources by course.** In Grades, use [Course setup](CONNECT.md#course-setup-and-inbox-checks) to import first-lecture slides, confirm dates and weights, and choose Gmail professors and Blackboard courses. Connect checks linked tabs every 30 minutes in Automatic mode. You approve each import.

[**Illustrated setup and troubleshooting**](CONNECT.md) · [Download Connect v0.19.2](https://semstr.vercel.app/Semstr-Connect.zip) · [Extension source](CONNECT.md#source)

![Connect installation in three steps](./connect-guide.svg)

In **Connect**, choose **Manual** for file uploads or **Automatic** for recurring checks. Link each open report once from the Chrome popup. Use **Check all now** or **Schedule once** to scan enabled sources. Review each suggestion before saving. [See timing and access limits](CONNECT.md#control-checks-from-your-desk).

The planner works without an extension. The optional Chrome extension reads academic pages you open and queues changes for review.

| Source | With Connect | Without Connect |
| --- | --- | --- |
| Blackboard | Visible deadlines, submissions and dated cancellations | Paste a notice or import ICS |
| ERP | Weekly grid, exam rows and term GPA | Timetable PDF, CSV or GPA screenshot |
| SAMS | Daily attendance checks and review | Paste a daily or course report |
| Gmail | SNU inbox previews by exact address, course contacts or manual selection | Paste text or import TXT or EML |

<details>
<summary><strong>Install Connect on desktop Chrome</strong></summary>

1. [Download the ZIP](https://semstr.vercel.app/Semstr-Connect.zip) and extract it. Open `chrome://extensions` in Chrome 120 or later.
2. Turn on **Developer mode**, choose **Load unpacked** and select the folder containing `manifest.json`.
3. Refresh Semstr and select **Data & connections → Semstr Connect → Pair this browser**. Pair one desk at a time on a private profile.
4. Open a signed-in academic page and select **Read this page** in the extension. For a manual Gmail check, select just the notice first. Review suggestions in Semstr before saving.

Use the switches in Connect to enable Blackboard watch and desktop alerts, then approve the Chrome prompt. Alerts run **24 hours before unfinished deadlines** and **10 minutes before class**. For daily checks, use **Attendance → Import SAMS → Semstr Connect**. Keep Chrome running and stay signed into SNU.

Portal layouts are still being tested. Check the last scan time and compare suggestions with the official page. Disconnect Connect and disable daily SAMS separately before switching accounts.

</details>

## Code map

| Working on | Start here | Follow the data |
| --- | --- | --- |
| Website | [Hosted build](host-build.cjs) · [Desk builder](desk-build.cjs) | [Base desk](dist/) → [Cloud](host.js) or [device](device.js) |
| Classes and attendance | [ERP reader](erp.mjs) · [Class editor](classes.js) | [SAMS matching](sams.js) · [Time off](planner.js) |
| Gmail and Blackboard | [Inbox](inbox.js) · [Portal reader](connect-read.js) | [Notice parser](notices.js) → [Worker](connect-worker.js) → [Review](connect-panel.js) |
| Extension | [Manifest and packaging](sams-build.cjs) · [Popup](popup.js) | [SAMS capture](sams-content.js) · [Alarms](sams-worker.js) |
| Assessments | [Course outline](outline.js) · [Review](notice-ui.js) | [Tasks](tasks.js) · [Grade calculator](dist/academics.js) · [GPA history](term-gpa.js) |
| Calendar | [Academic dates](academic-dates.json) · [PDF import](calendar-pdf.mjs) | [Subscription handler](registrar.cjs) · [ICS output](deadlines.cjs) |
| Storage | [Desk schema](semstr.sql) · [Calendar schema](feed.sql) | [Hosting guide](HOSTING.md) · [Privacy](privacy.html) |

`dist/` contains tracked **build inputs**. Edit those sources or their build scripts. The site and extension ZIP in `public/` are generated locally.

### Test by feature

After the hosted build, run `npm test` for the full suite or choose a group. The [test guide](tests/README.md) includes a manual Chrome checklist.

| Command | Coverage |
| --- | --- |
| `npm run test:inbox` | [Gmail preview through task review](tests/inbox.cjs) on both desks |
| `npm run test:connect` | [Portal readers](tests/portals.cjs), [extension worker](tests/worker.cjs), [SAMS date picker](tests/sams-reader.cjs) and Gmail |
| `npm run test:desk` | Startup, local saves, appearance, account switching and refresh |
| `npm run test:academic` | Timetables, calendar imports, attendance planning and grades |
| `npm run test:core` | Base desk, hosted build, ERP and GPA |
| `npm run test:release` | Calendar subscriptions, cloud refresh and connection diagnostics |

<details>
<summary><strong>Build and test the project</strong></summary>

Use Node.js 22 or later. Configure `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in your build environment. Keep private keys out of the client and repository.

```sh
npm ci --ignore-scripts --include=dev
npm run build
npm test
```

The build outputs the website and extension ZIP in `public/`. See [hosting](HOSTING.md) for deployment steps and [release checks](RELEASE-CHECKS.md) for live test coverage.

</details>

---

[**v0.21.0**](RELEASE-CHECKS.md) · [User guide](GUIDE.md) · [Release checks](RELEASE-CHECKS.md) · [Privacy policy](https://semstr.vercel.app/privacy.html)

