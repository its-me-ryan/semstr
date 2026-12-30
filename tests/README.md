# Semstr tests

Run commands from the repository root with Node.js 22 or later. After `npm ci --ignore-scripts --include=dev`, run `npm run build` and then `npm test`. The hosted build uses the two public variables described in [hosting](../docs/HOSTING.md). Never use a service key.

## Inbox checks

Use fictional messages in a simulated Gmail list. The extension reads the visible subject and preview only. A selected message can provide more context when the preview omits the deadline.

| Case | Expected result |
| --- | --- |
| One assignment with a clear date and time | A suggestion, followed by a task only after review |
| Duplicate preview or repeated scan | No duplicate task |
| Unlisted sender, wrong account, or wrong batch | No change to the desk |
| Receipt, cancelled work, conflicting dates, or past work | No new deadline |
| Submission deadline in the subject with a presentation date in the preview | Skip the ambiguous preview |
| General exam period announcement | Skip the start of the exam period |
| Completed task | Exclude from upcoming deadline reminders |

For a live smoke test, pair Connect in desktop Chrome, open the signed-in SNU Gmail inbox and link that tab. Allow a consenting test sender and keep a fictional assignment visible in the inbox. Use **Check all now**. Verify the source, course, date and IST time before accepting it on a test desk. Repeat the check, compare the task count and mark the test task complete. Verify the next scheduled scan separately. Never commit mailbox contents, account data or a private calendar link.
