# Semstr Connect for desktop Chrome

[Download the extension](https://semstr.vercel.app/Semstr-Connect.zip) · [Versioned ZIP and source](https://github.com/its-me-ryan/semstr/releases/tag/v0.12.0) · [Open Semstr](https://semstr.vercel.app/) · [Privacy](https://semstr.vercel.app/privacy.html)

![Extract the ZIP, load the folder and pair your desk](./connect-guide.svg)

### Install once

1. **Extract the ZIP** into a folder you can keep. Use Chrome 120+ in a private browser profile you control. This is an optional developer install. The website works on its own.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select the folder containing `manifest.json`. Pin Semstr Connect from Chrome’s extensions menu.
3. Refresh the [device desk](https://semstr.vercel.app/device.html) or your [SNU cloud desk](https://semstr.vercel.app/). Open **Data & connections → Semstr Connect → Pair this browser**. Check the popup and Semstr for **Connected** and the correct desk type.

### First import

Sign in to the same student account on the academic site. Open the relevant page and choose **Read this page** in the popup. In Gmail, first select just the academic notice. Open Connect in Semstr, check the last scan time, review matches and save only the items you want. Check the save label before dismissing suggestions. Unreviewed imports expire after 24 hours.

| Feature | How it runs | If the format changes |
| --- | --- | --- |
| Blackboard | Read the visible list or enable watch and refresh the page. Check deadlines, submissions and dated cancellations. | Paste the notice or import ICS. |
| ERP | Read your weekly schedule, exams or term results. Confirm each batch. | Import a timetable PDF or CSV, read a GPA screenshot, or enter results manually. |
| SAMS | Read the day view or enable daily checks in **Attendance → Import SAMS → Semstr Connect**. The check runs two hours after the last scheduled class in IST with a possible retry. | Paste the report. Check official attendance before saving. |
| Gmail | Only selected text when you request a scan. | Paste text or choose EML or TXT. |

Extension scans are read-only. They depend on the visible format and an active session. No automatic attendance decisions. Keep Chrome running for scheduled checks. Portal screens have been tested with examples, and live compatibility still needs confirmation.

### Reminders and troubleshooting

- **Reminders** are opt-in under **Automations**. Reopen your desk after enabling. Expect 24 hours for unfinished assignments, exams and quizzes, and 10 minutes for classes. Browser sleep and notification settings can delay delivery.
- **Connect not detected** — confirm the extension is enabled in this profile, refresh the Semstr tab and select **Check again**. Try the manual import options below the guide.
- **Installed · Ready to pair** — open a personal desk and choose **Pair this browser**. Demo desks cannot pair.
- **Paired with another desk** — review pending imports first. Disable SAMS separately and disconnect imports and reminders in the popup. This clears the local queue. Pair again after switching desks. Copying a device desk to the cloud leaves the extension pairing unchanged.
- **Update** — replace the extracted files in the same folder. Choose **Reload** in Manage extensions and refresh Semstr. Before uninstalling, disable checks and disconnect.

### Source

[Build and manifest](sams-build.cjs) · [Reader](connect-read.js) · [Worker](connect-worker.js) · [Popup](popup.js) · [SAMS worker](sams-worker.js) · [Page bridge](sams-content.js) · [Panel](connect-panel.js) · [Tests](connect-test.cjs)

Run `node sams-build.cjs` after installing dependencies and creating the public directory, or use the [full build](README.md). The archive contains the generated manifest, bundled readers, workers, bridge, popup and icon.
