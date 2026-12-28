# Semstr 0.11.0 · Release checks and rollback

**Release check · 28 December 2026 IST**  
[App](https://semstr.vercel.app/) · [Start without an account](https://semstr.vercel.app/device.html) · [Privacy](https://semstr.vercel.app/privacy.html) · [Extension ZIP](https://semstr.vercel.app/Semstr-Connect.zip) · [Deployment](https://semstr-ca68id4je-ryanbhathija-8237.vercel.app) · [Source](https://github.com/its-me-ryan/semstr/releases/tag/v0.11.0)

The website works without Connect. Google login remains identity-only and External / Testing. Keep the ₹0 setup. No Store registration, paid plan, Google publication or invitations are part of this release.

## Public device desk

Anyone can use the device link in a current browser with site storage and Web Locks enabled. One desk per browser profile. Anyone using that profile can open it. Use a private device and export a backup under Data & connections before clearing storage. The public desk loads no Supabase or Google client. It does not merge with the separate SNU cloud desk. Use Backup JSON and Restore backup for an intentional transfer after backing up the destination.

Deployment `dpl_2fW1oJmKXuokFBrV2EfyNWbTsPwE` serves the device route and Connect 0.11.0. The public homepage opened setup without a login. Reload, stale edits, owner changes, quota failures and damaged data passed local simulations. All ten downloaded extension files matched the local build. Run `npm run build` with hosting variables set, then `npm test`.

One existing SNU account completed Google sign-in and a dummy save, reload and cleanup during 0.10.2. Signup and identity triggers and owner access remain in force. No backend changes. To undo this release, back up both desk types separately and restore `dpl_GoWJDaqWYmqoCrzKz2api4TsH5kX` (0.10.2) using Vercel Instant Rollback. That build cannot open device desks. Keep the backup and browser data.

## Acceptance checks · 28 December 2026 IST

The full local suite passed again. The deployed Supabase signup function admitted a synthetic SNU address and returned 403 for a synthetic outside address. The identity check rejected a wrong Workspace domain. Both database triggers and owner row security were enabled. Anonymous desk reads and saves were denied.

| Check | How to verify | State |
| --- | --- | --- |
| Fresh SNU signup | Use a consenting new SNU account with Google sign-in. Confirm setup opens and a dummy task survives reload. | Pending |
| Separate SNU desks | Each student adds a distinct dummy task in their own browser. After both see Synced, reload and confirm only the owner's marker appears. Remove both markers. | Pending |
| Outside Google account | Use a consenting non-SNU account. Confirm denial and no new desk. Record whether Google or Semstr prevented access. | Pending |
| Google branding | Check the privacy link in the existing Semstr project before publishing identity-only login. | Pending |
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
- Live read-only checks verified the public privacy page, enabled signup and identity triggers, the stored Google identity issuer, subject and hosted-domain checks on desk access, owner RLS and anonymous denial. Dummy inputs passed the SNU prefilter and rejected outside and missing-domain cases. The separate dashboard Auth Hooks switch requires sign-in to verify.
- Keep SNU cloud access in testing. Test installation on a clean Chrome profile and compare each portal with the official result. Live two-student isolation is pending. With consent, use two separate SNU profiles and one distinct dummy task per desk. Wait for Synced, reload both, verify each sees only its own test task, then remove both. Verify a new SNU signup, denial of a real outside account and the Google branding privacy link before wider access. Never share passwords or tokens. Recheck free-project health before January.
- **Legacy rollback** — preserve [v0.9](https://github.com/its-me-ryan/semstr/releases/tag/v0.9) at fb196bf. Back up the desk, disable both sets of checks, remove the new extension and restore the previous Vercel deployment `dpl_HoAWuAxkKmPsL7nxZ6q9e4GUFT9a` using Instant Rollback. Reload the site. No database migration is needed. Reinstall the earlier ZIP only if required.

[Detailed usage and legacy editions](GUIDE.md) · [Hosting guide](HOSTING.md)
