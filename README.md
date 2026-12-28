# Semstr 0.11.0 · Public device desk and SNU cloud beta

**Release check · 28 December 2026 IST**  
[App](https://semstr.vercel.app/) · [Start without an account](https://semstr.vercel.app/device.html) · [Privacy](https://semstr.vercel.app/privacy.html) · [Extension ZIP](https://semstr.vercel.app/Semstr-Connect.zip) · [Deployment](https://semstr-ca68id4je-ryanbhathija-8237.vercel.app) · [Source](https://github.com/its-me-ryan/semstr/releases/tag/v0.11.0)

The website works without Connect. Google login remains identity-only and External / Testing. Keep the ₹0 setup. No Store registration, paid plan, Google publication or invitations are part of this release.

## Public device desk

Anyone can use the device link in a current browser with site storage and Web Locks enabled. One desk per browser profile. Anyone using that profile can open it. Use a private device and export a backup under Data & connections before clearing storage. The public desk loads no Supabase or Google client. It does not merge with the separate SNU cloud desk. Use Backup JSON and Restore backup for an intentional transfer after backing up the destination.

Deployment `dpl_2fW1oJmKXuokFBrV2EfyNWbTsPwE` serves the device route and Connect 0.11.0. The public homepage opened setup without a login. Reload, stale edits, owner changes, quota failures and damaged data passed local simulations. All ten downloaded extension files matched the local build. Run `npm run build` with hosting variables set, then `npm test`.

One existing SNU account completed Google sign-in and a dummy save, reload and cleanup during 0.10.2. Signup and identity triggers and owner access remain in force. No backend changes. To undo this release, back up both desk types separately and restore `dpl_GoWJDaqWYmqoCrzKz2api4TsH5kX` (0.10.2) using Vercel Instant Rollback. That build cannot open device desks. Keep the backup and browser data.

## Using Connect

1. On a private desktop browser with the same student account on each site, extract the ZIP. In Chrome 120+ open Manage extensions, enable Developer mode, choose Load unpacked and select the folder containing manifest.json. For upgrades replace the extracted files and click Reload. Refresh the Semstr tab. This is a developer installation.
2. Open a device or SNU cloud desk → Connect → Pair this browser. Pair only one desk at a time. Pin Connect. On Blackboard or an SNU report, choose Read this page. On Gmail select only the academic notice first. Review the source, batch, date and time before saving. Dismiss after verifying Saved on device or Synced. A different due date for the same task can move its deadline. Unclear numeric dates, conflicting batches and ambiguous submissions may be skipped.
3. Optional popup settings enable visible Blackboard checks after reload and generic desktop alerts 10 minutes before class and 24 hours before unfinished deadlines, including assignments, exams and quizzes. Open the paired desk to refresh times after changes. Browser sleep, sign-out or an expired SNU session can interrupt checks. Connect does not browse hidden course pages or submit work.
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
- The extension was not installed in a signed-in student browser. Portal tests use fixtures.
- Live read-only checks verified the public privacy page, enabled signup and identity triggers, the stored Google identity issuer, subject and hosted-domain checks on desk access, owner RLS and anonymous denial. Dummy inputs passed the SNU prefilter and rejected outside and missing-domain cases. The separate dashboard Auth Hooks switch requires sign-in to verify.
- Keep SNU cloud access in testing. Test installation on a clean Chrome profile and compare each portal with the official result. Live two-student isolation is pending. With consent, use two separate SNU profiles and one distinct dummy task per desk. Wait for Synced, reload both, verify each sees only its own test task, then remove both. Verify a new SNU signup, denial of a real outside account and the Google branding privacy link before wider access. Never share passwords or tokens. Recheck free-project health before January.
- **Legacy rollback** — preserve [v0.9](https://github.com/its-me-ryan/semstr/releases/tag/v0.9) at fb196bf. Back up the desk, disable both sets of checks, remove the new extension and restore the previous Vercel deployment `dpl_HoAWuAxkKmPsL7nxZ6q9e4GUFT9a` using Instant Rollback. Reload the site. No database migration is needed. Reinstall the earlier ZIP only if required.

[Detailed usage and legacy editions](GUIDE.md) · [Hosting guide](HOSTING.md)
