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

## Start here

| I want to… | Open |
| --- | --- |
| Set up classes, attendance and grades | [Student manual](MANUAL.md) |
| See what syncs automatically | [Automation map](MANUAL.md#automation-mind-map) |
| Connect Gmail, Blackboard, ERP or SAMS | [Optional Chrome extension](CONNECT.md) |
| Explore the planner | [Feature walkthrough](docs/FEATURES.md) |

## Code map

<details>
<summary>Find a source file</summary>

| Working on | Start here | Follow the data |
| --- | --- | --- |
| Website | [Hosted build](scripts/host-build.cjs) · [Desk builder](scripts/desk-build.cjs) | [Base desk](dist/) → [Cloud](src/host.js) or [device](src/device.js) |
| Classes and attendance | [ERP reader](src/erp.mjs) · [Class editor](src/classes.js) | [SAMS matching](extension/sams.js) · [Time off](src/planner.js) |
| Gmail and Blackboard | [Inbox](extension/inbox.js) · [Portal reader](extension/connect-read.js) | [Notice parser](src/notices.js) → [Worker](extension/connect-worker.js) → [Review](extension/connect-panel.js) |
| Extension | [Manifest and packaging](scripts/sams-build.cjs) · [Popup](extension/popup.js) | [SAMS capture](extension/sams-content.js) · [Alarms](extension/sams-worker.js) |
| Assessments | [Course outline](src/outline.js) · [Review](src/notice-ui.js) | [Tasks](src/tasks.js) · [Grade calculator](dist/academics.js) · [GPA history](src/term-gpa.js) |
| Calendar | [Academic dates](src/academic-dates.json) · [PDF import](src/calendar-pdf.mjs) | [Subscription handler](src/server/registrar.cjs) · [ICS output](src/server/deadlines.cjs) |
| Storage | [Desk schema](database/semstr.sql) · [Calendar schema](database/feed.sql) | [Hosting guide](docs/HOSTING.md) · [Privacy](src/privacy.html) |

`dist/` contains tracked **build inputs**. Edit those sources or their build scripts. The site and extension ZIP in `public/` are generated locally.

</details>

<details>
<summary>Test by feature</summary>


After the hosted build, run `npm test` for the full suite or choose a group. The [test guide](tests/README.md) includes a manual Chrome checklist.

| Command | Coverage |
| --- | --- |
| `npm run test:inbox` | [Gmail preview through task review](tests/inbox.cjs) on both desks |
| `npm run test:connect` | [Portal readers](tests/portals.cjs), [extension worker](tests/worker.cjs), [SAMS date picker](tests/sams-reader.cjs) and Gmail |
| `npm run test:desk` | Startup, local saves, appearance, account switching and refresh |
| `npm run test:academic` | Timetables, calendar imports, attendance planning and grades |
| `npm run test:core` | Base desk, hosted build, ERP and GPA |
| `npm run test:release` | Calendar subscriptions, cloud refresh and connection diagnostics |

</details>

<details>
<summary><strong>Build and test the project</strong></summary>

Use Node.js 22 or later. Configure `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in your build environment. Keep private keys out of the client and repository.

```sh
npm ci --ignore-scripts --include=dev
npm run build
npm test
```

The build outputs the website and extension ZIP in `public/`. See [hosting](docs/HOSTING.md) for deployment steps and [release checks](docs/RELEASE-CHECKS.md) for live test coverage.

</details>

---

[**v0.22.0**](docs/RELEASE-CHECKS.md) · [User guide](docs/GUIDE.md) · [Release checks](docs/RELEASE-CHECKS.md) · [Privacy policy](https://semstr.vercel.app/privacy.html)

