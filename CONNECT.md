# Semstr Connect for desktop Chrome

[Download the extension](https://semstr.vercel.app/Semstr-Connect.zip) · [Open Semstr](https://semstr.vercel.app/) · [Privacy](https://semstr.vercel.app/privacy.html)

![Extract the ZIP, load the folder and pair your desk](./extension/connect-guide.svg)

### Install once

1. **Extract the ZIP** into a folder you can keep. Use Chrome 120+ in a private browser profile you control. This is an optional developer install. The website works on its own.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select the folder containing `manifest.json`. Pin Semstr Connect from Chrome’s extensions menu.
3. Refresh the [device desk](https://semstr.vercel.app/device.html) or your [SNU cloud desk](https://semstr.vercel.app/). Open **Data & connections → Semstr Connect → Pair this browser**. Check the popup and Semstr for **Connected** and the correct desk type.

### Check the connection

Open **Data & connections → Connection check**. For the SAMS date picker and weight suggestions, install or reload Connect 0.19.2 and refresh Semstr. A linked tab can still be signed out. Use **Open Semstr Connect → Check all now** to run enabled checks. A calendar feed marked active still needs to be subscribed to in your calendar app.

**Gmail** uses visible subject lines and previews. A presentation date can differ from the submission deadline. Check the original message before accepting a suggestion, especially when a notice covers several dates or a general exam period. If a preview cuts off the date, use **Paste a deadline** with the full notice. Confirm a suggested weight only when it belongs to that particular assessment. An enabled list of senders carries forward at semester change. Recheck it before relinking tabs.

### Control checks from your desk

After pairing, open **Connect** in Semstr. Each browser profile has its own pairing and settings. Use the same student account in all linked tabs.

1. **Link a report.** Open an ERP report or Blackboard list in Chrome. From the extension popup, choose **Link this tab for checks**. Repeat for other reports, up to ten tabs. Keep them open and signed in. Chrome grants access per tab. Relink after closing a tab, restarting Chrome or changing sites.
2. **Choose sources.** Switch Blackboard, ERP, selected Gmail text, SNU Gmail inbox, SAMS, live Blackboard watch and desktop reminders on or off. Watch needs Automatic and Blackboard. Approve optional Chrome permissions in the new tab, then return and refresh the queue.
3. **Choose timing.** Manual pauses recurring scans and exposes file uploads. Automatic checks linked ERP, Blackboard and opted-in Inbox tabs every 30 minutes and runs enabled SAMS checks two hours after the last class. An optional live watch also observes visible Blackboard lists. Reminders have their own switch.
4. **Run one check.** Choose **Check all now** or **Schedule once** in IST within the next 31 days. This reads enabled linked tabs and requests SAMS separately if enabled. Keep Chrome running. If Chrome misses a check by over five minutes, run it again. Switching from Automatic to Manual cancels the scheduled run. Refresh for late SAMS results.
5. **Review suggestions.** Check all queues candidates. You decide what to save. For a timetable, choose batches and dates. Weekly reports, PDFs and CSVs add confirmed meetings. A repeated or conflicting slot cannot replace existing marks. Check Grades for credits and Attendance for hours.

## Course setup and inbox checks

**Set up a course.** Add your timetable first. In **Grades → Course setup · Slides & sources**, choose a text-based PDF, PPTX or TXT file up to 12 MB, or paste slide text and click **Find details**. Use just the relevant slides if the deck mixes courses. Check professor names and addresses, including any other addresses picked up from the file. Separate multiple entries with commas. Select the assessment weights and quiz dates to add, fill in missing times in IST and save. Group weights count as one component. Enter scores later under **Assessments**. A blank score stays pending, while a zero counts.

**Choose Gmail senders.** Open **Data & connections → Gmail senders**. Type or paste full email addresses, separated by commas or new lines. **Add course emails** copies addresses from enabled course settings if you have them. Keep **Only check these addresses** on and choose **Save senders**. Edit or remove a line to update your list. Changes clear pending Inbox suggestions, so review them first. The list can hold 100 unique addresses.

**How it works.** This filter applies to the linked Inbox, including scheduled checks and Check all now. An empty enabled list blocks all Inbox suggestions. Turning the filter off restores course rules. With neither filter, any sender can match. Matching ignores capitalisation and skips mixed senders. A course code or a uniquely matched course email can identify a course. Suggestions without either go to General. You still decide what to add. Manually selected email text and Blackboard have separate controls.

**Update Connect before linking Gmail.** Extract the [new ZIP](https://semstr.vercel.app/Semstr-Connect.zip) over the files in your original extension folder. Reload Semstr Connect in Chrome and refresh Semstr. Open **Data & connections → Semstr Connect** and check the saved sender count. If needed, pair your browser and use **Link SNU inbox** again. Keep the Inbox open. Choose **Automatic** for 30-minute checks or **Check all now** to test. Under **Sources and reminders** you can change which tabs are checked.

**Blackboard.** Open Activity and choose **Link this tab for checks** in the extension. Keep Activity open. For course filtering, enable Blackboard under **Grades → Course setup**. When a visible card lacks a course code, Connect can match an exact course name to one enabled course. Review the date and batch. Check **Calendar → Due Dates** on Blackboard if no suggestion appears.

**Choose sources per course.** Switch on Gmail for specific professors and Blackboard for that course code separately. Save and repeat for every course you want. Course rules apply to Blackboard and to Inbox when the manual sender filter is off. Changing filters clears those two pending queues, so review existing suggestions first. Exact email addresses take priority over names. Display names alone can be imitated. A shared professor needs a matching course code when the course would otherwise be unclear.

**Link your inbox.** Install the [current Connect ZIP](https://semstr.vercel.app/Semstr-Connect.zip) and pair this browser. Refresh Semstr after installing or reloading Connect. Wait for your desk to save. Open your own SNU Gmail Inbox and choose **Link SNU inbox** in the extension. For Blackboard, open a course list with course codes and choose **Link this tab for checks**. Keep the linked tabs open and signed in. In Semstr Connect choose **Automatic** for 30-minute checks or **Manual** and **Check all now**. Review suggestions before saving. Relink after restarting Chrome.

**What gets checked.** Inbox uses up to 100 loaded rows, with subjects and previews only. It can miss dates in message bodies, attachments or ambiguous threads. It never opens messages. Turn off Inbox to clear pending inbox suggestions. To read one notice yourself, select its text and use **Read this page** or paste it into Semstr. Linking a selection on the same tab replaces its inbox link.

**Earlier desks.** If you used the old sample schedule, open **Timetable → Remove sample timetable**. Download and verify the backup before confirming. Saved manual meetings, grades, targets and marks remain stored. Only courses with scheduled meetings appear in the two tabs.

### First import

Sign in to the same student account on the academic site. Open the relevant page and choose **Read this page** in the popup. In Gmail, first select just the academic notice. Open Connect in Semstr, check the last scan time, review matches and save only the items you want. Check the save label before dismissing suggestions. Unreviewed imports expire after 24 hours.

| Feature | How it runs | If the format changes |
| --- | --- | --- |
| Blackboard | Read the visible list or enable watch and refresh the page. Check deadlines, submissions and dated cancellations. | Paste the notice or import ICS. |
| ERP | Read your weekly schedule, exams or term results. Confirm each batch. | Import a timetable PDF or CSV, read a GPA screenshot, or enter results manually. |
| SAMS | Read the day view or enable daily checks in **Attendance → Import SAMS → Semstr Connect**. The check runs two hours after the last scheduled class in IST with a possible retry. | Paste the report. Check official attendance before saving. |
| Gmail | Opt-in SNU Inbox previews or a manual selection. | Paste text or choose EML or TXT. |

Extension scans are read-only. They depend on the visible format and an active session. No automatic attendance decisions. Keep Chrome running for scheduled checks. Portal screens have been tested with examples, and live compatibility still needs confirmation.

### Reminders and troubleshooting

- **Reminders** are opt-in under **Automations**. Reopen your desk after enabling. Expect 24 hours for unfinished assignments, exams and quizzes, and 10 minutes for classes. Browser sleep and notification settings can delay delivery.
- **Connect not detected** — confirm the extension is enabled in this profile, refresh the Semstr tab and select **Check again**. Try the manual import options below the guide.
- **Installed · Ready to pair** — open a personal desk and choose **Pair this browser**. Demo desks cannot pair.
- **Paired with another desk** — review pending imports first. Disable SAMS separately and disconnect imports and reminders in the popup. This clears the local queue. Pair again after switching desks. Copying a device desk to the cloud leaves the extension pairing unchanged.
- **Update** — replace the extracted files in the same folder. Choose **Reload** in Manage extensions and refresh Semstr. Before uninstalling, disable checks and disconnect.

### Source

[Build and manifest](scripts/sams-build.cjs) · [Reader](extension/connect-read.js) · [Worker](extension/connect-worker.js) · [Popup](extension/popup.js) · [SAMS worker](extension/sams-worker.js) · [Page bridge](extension/sams-content.js) · [Panel](extension/connect-panel.js) · [Tests](tests/connect-test.cjs)

Run `node scripts/sams-build.cjs` after installing dependencies and creating the public directory, or use the [full build](README.md). The archive contains the generated manifest, bundled readers, workers, bridge, popup and icon.
