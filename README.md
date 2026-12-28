# Semstr 0.10.2 · Restricted student beta

**Release check · 28 December 2026 IST**  
[App](https://semstr.vercel.app/) · [Privacy](https://semstr.vercel.app/privacy.html) · [Extension ZIP](https://semstr.vercel.app/Semstr-Connect.zip) · [Deployment](https://semstr-jqy18eyg9-ryanbhathija-8237.vercel.app) · [Source](https://github.com/its-me-ryan/semstr/releases/tag/v0.10.2)

The website works without Connect. Google login remains identity-only and External / Testing. Keep the ₹0 setup. No Store registration, paid plan, Google publication or invitations are part of this release.

## Cloud startup fix · 0.10.2

The website waits for validation scripts before opening a desk. The new regression test reproduced the previous failure with a fast response and passed after the fix for saved, new, signed-out and invalid desks. Run `npm run build` with the hosting variables configured before `npm test`. The complete suite passed. Connect stays at 0.10.1.

Production `dpl_GoWJDaqWYmqoCrzKz2api4TsH5kX` is live. One existing SNU account completed Google sign-in, saved a dummy task and reloaded it. The new deployment opened that same desk on the first load. Deleting the dummy task synced and a further refresh confirmed cleanup. No schema or permissions changed. For the previous website use Vercel Instant Rollback to `dpl_5deyo2Q5iADFGYS2YMXJvBUvsswb` (0.10.1).

## Reminder correction · 0.10.1

Version 0.10 scheduled a single one-hour deadline alert in error. This update schedules one alert 24 hours ahead in IST. Alerts whose scheduled time has passed are skipped. There is no second alert at one hour. Reminders remain optional. To preserve your on/off setting, replace the files **in the same unpacked folder** and click Reload on Semstr Connect in Manage extensions. Refresh your signed-in desk. The extension migrates its local alarm schedule without changing any desk records.

## Using Connect

1. On a private desktop browser with the same student account on each site, extract the ZIP. In Chrome 120+ open Manage extensions, enable Developer mode, choose Load unpacked and select the folder containing manifest.json. For upgrades replace the extracted files and click Reload. Refresh the Semstr tab. This is a developer installation.
2. Open a personal desk → Data & connections → Semstr Connect → Pair this browser. Pin Connect. On Blackboard or an SNU report, choose Read this page. On Gmail select only the academic notice first. Review the source, batch, date and time before saving. Dismiss after verifying Synced. A different due date for the same task can move its deadline. Unclear numeric dates, conflicting batches and ambiguous submissions may be skipped.
3. Optional popup settings enable visible Blackboard checks after reload and generic desktop alerts 10 minutes before class and 24 hours before unfinished deadlines, including assignments, exams and quizzes. Open the synced desk to refresh times after changes. Browser sleep, sign-out or an expired SNU session can interrupt checks. Connect does not browse hidden course pages or submit work.
4. Separately enable daily SAMS in Attendance → Import SAMS → Semstr Connect. Disable it there before switching accounts. Disconnect imports and reminders in the popup or desk. Only use these features where permitted by SNU.

| Source | Supported review | Fallback |
| --- | --- | --- |
| Blackboard | Visible due dates, changes, quizzes, exams, exact submission matches, notices and explicit dated cancellations | Paste a notice or use ICS |
| ERP | Seven-column weekly grid, exam schedule rows, term GPA | Print the timetable PDF, use CSV or import a GPA screenshot |
| SAMS | Dated P/A rows including earlier days, plus scheduled same-day checks | Paste a day or course report |
| Gmail | User-selected deadline text | Paste, TXT or EML |

## Verification and open steps

- Timing regression tests covered assignments, exams, quizzes, IST month boundaries, completed tasks, the unchanged class alert and migration with reminders on and off. Browser notifications were simulated.
- Local build and npm test passed, including synthetic portal layouts, compiled reader and simulated extension worker, reminders, opt-in, duplicate handling, batch checks, isolation, backup and rollover. Local Postgres tested two dummy owners, stale writes and denied access.
- Production demo loaded, the manual deadline preview produced the expected time and all ten files in the downloaded ZIP matched the tested package. The extension was not installed in a signed-in student browser. Portal tests use fixtures.
- Live read-only checks verified the public privacy page, enabled signup and identity triggers, the stored Google identity issuer, subject and hosted-domain checks on desk access, owner RLS and anonymous denial. Dummy inputs passed the SNU prefilter and rejected outside and missing-domain cases. The separate dashboard Auth Hooks switch requires sign-in to verify.
- Keep testing restricted. Test installation on a clean Chrome profile and compare each portal with the official result. Live two-student isolation is pending. With consent, use two separate SNU profiles and one distinct dummy task per desk. Wait for Synced, reload both, verify each sees only its own test task, then remove both. Verify a new SNU signup, denial of a real outside account and the Google branding privacy link before wider access. Never share passwords or tokens. Recheck free-project health before January.
- **Rollback** — preserve [v0.9](https://github.com/its-me-ryan/semstr/releases/tag/v0.9) at fb196bf. Back up the desk, disable both sets of checks, remove the new extension and restore the previous Vercel deployment `dpl_HoAWuAxkKmPsL7nxZ6q9e4GUFT9a` using Instant Rollback. Reload the site. No database migration is needed. Reinstall the earlier ZIP only if required.

[Detailed usage and legacy editions](GUIDE.md) · [Hosting guide](HOSTING.md)
