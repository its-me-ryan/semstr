# Using Semstr

[Open Semstr](https://semstr.vercel.app/) · [Open a device desk](https://semstr.vercel.app/device.html) · [Privacy](https://semstr.vercel.app/privacy.html)

## Start with your desk

**Data & connections → Connection check** shows what is linked on this browser. It checks the cloud and calendar status without creating a subscription or scanning your inbox. To run a scan, select **Open Semstr Connect → Check all now**. If Connect is missing, use the ZIP and setup instructions in Semstr Connect or use manual imports.

Cloud desks refresh on return and every 45 seconds while visible and idle. Save or close your editor first. If changes conflict, export your backup before choosing a cloud copy.

To add an announcement manually, select **Data & connections → Deadlines**. Try “MAT1004 Quiz 1 on 18 January 2027 at 10 AM carries 10% weightage”. Review the course, batch and date. Select the deadline and optionally the separate Grades entry. A pending weight contributes nothing until you enter the score. For one shared weight across multiple quizzes, use Course setup instead.


Choose **Try the demo** for a practice desk. The sample classes and grades stay separate from your own. Choose **Start on this device** to save in the current browser, or sign in with SNU Google for a cloud desk. These are separate desks. Use **Data & connections** to copy between them and check the destination before confirming.

**Today** puts open assignments first. Browse the arrows to move between them. Click a class to see its batch, time, room and attendance status. Look for the same course colour in Timetable, Attendance, Tasks and Grades. All times are in IST.

![Today in the sample desk, with an assignment and the day’s classes](https://semstr.vercel.app/manual-today.jpg)

## Build a timetable

**Wrong timetable?** Open **Timetable or Attendance → Manage classes**. Choose a course, batch or date range and select individual meetings or all matches. Use **Clear attendance** to reset Present and Absent while keeping classes and cancellations. Use **Remove classes** to delete selected meetings and their marks. **Remove entire timetable** includes every batch, even outside the filters. Check the review list and download a backup before confirming. Your tasks, semester and GPA history stay intact. Reimport the correct timetable to repopulate Grades and Attendance.

In **Timetable → Import ERP PDF**, select the printed weekly schedule. Verify your lecture, tutorial and practical batches separately. Set the teaching dates and review the meetings before saving. Check the imported courses in Attendance and Grades. Add missing course credits in Grades.

For a single meeting use **Add class → Once**. For an elective choose **Add UWE / CCC**, enter a course code, name, component and batch, then choose the days and times. Select the full term, a half where available, or custom dates. Open **Review dates**, check the suggested exclusions and add the meetings. Clashes need to be resolved first. Google Calendar exports are separate copies. Avoid adding the same series twice.

![The weekly date selector and colour-coded classes for Monday](https://semstr.vercel.app/manual-timetable.jpg)

## Check the SNU calendar

Choose **SNU calendar** on Today or Timetable. The first successful check per browser in January–May, June–July and August–December fetches the registrar feed. **Refresh dates** checks on demand. The shared feed may be cached for about an hour.

Choose **Upload calendar PDF** for a one-page SNU academic calendar with selectable text, up to 5 MB. Check the term, teaching dates and closures, expand **Review all dates**, then choose **Use these dates**. The PDF stays on your device. Only confirmed dates and labels go into your desk. **Use registrar dates** restores the feed for that term.

Existing meetings require separate confirmation. Check closures, makeup classes, switched weekdays and individual exams against official notices.

## Track attendance and plan time off

After a class ends, select it in Timetable, choose **Present**, **Absent** or **Cancelled**, and save. Use **Unmarked** to undo a mark. Alternatively, open **Attendance → Import SAMS** and review only the exact matching sections and times. A missing entry is never an absence.

Each practical counts as one hour. Other meetings use scheduled duration. All components count toward one target per course. Use the sliders on an attendance card to override your default. Fill past gaps before relying on **Can skip** or **Must attend**. SAMS remains the official record.

Choose **Find time off**, enter your earliest start, latest end and 1–31 days including weekends, then **Compare dates**. Semstr skips known exam days and excludes breaks with missing marks or insufficient attendance in the affected courses. It ranks fewer deadline days first, then fewer missed hours and a larger margin above target. No scheduled classes may also mean an incomplete timetable.

Select **Review break** to inspect the meetings and untick any you can attend. Use **Check dates** for a specific range. Projections assume you attend every other class. Planning a break changes no attendance records.

![Three-day break suggestions in the sample desk](https://semstr.vercel.app/manual-breaks.jpg)

## Complete or reopen tasks

**Blackboard dates in Tasks.** Pair Connect, enable Blackboard, link the signed-in Activity tab and choose your courses under Grades → Course setup. Open Tasks to review detected dates, including exams more than a week away. Suggestions expire after 24 hours. Check the time in IST. Choose Keep in Tasks for a private task or Add to calendar to include it in your cloud subscription. After saving, use the calendar button on the task to change your choice. Google Calendar sync needs a one-time subscription. Google may take hours to refresh.

**Optional automatic saving.** On the cloud desk, open Settings and enable Automatically add high-confidence Blackboard dates. Use Automatic in Connect. When the desk is open, new dates with an enabled course, matching audience and explicit date and time can enter Tasks and your calendar feed. Conflicts, changed dates and uncertain times need review. Anyone with your subscription link can read included dates. Turning the switch off leaves saved events unchanged. Device desks can export a calendar file instead.

Use **Add assignment** for work you want on Today. Use **Tasks → Add task** for other reminders. Choose a course, enter the deadline, and open **Advanced options** for priority, planned time or one checklist step per line. **Import deadlines** lets you review suggested entries before saving.

Tick an item or choose **Mark done**. Completed tasks leave Today immediately and stay under **Tasks → Completed** until you delete them or start a new semester. Untick one to reopen it. To delete a single entry, open its pencil, choose **Delete task** and confirm.

**Delete tasks** lets you select individual entries, including future scheduled dates. **Delete completed tasks** selects only finished items. Both show what will be removed before you confirm. Deleting a date leaves assessment weights and scores in Grades.

## Schedule exams and sync Google Calendar

Choose **Exam** or **Quiz** as the type for a manual date. Semstr also recognises these types on confirmed imports. **Tasks → Scheduled** shows later dates for review and editing. They enter the active list seven calendar days before the date in IST. For example, an exam on 20 March appears on 13 March. Assignments appear immediately. To keep a reminder off the feed, edit its type to **Task**.

On a signed-in cloud desk, open **Data & connections → Google Calendar sync**. Review the event lists. Choose **Create link · Timetable and deadlines** for classes and assessments, or **Create link · Deadlines only** to exclude classes. If you already have a link, select **Replace link** for the scope you want, unsubscribe from the previous calendar in Google and add the new link. Existing links remain deadline-only unless replaced. Copy it before closing the window. Anyone with this link can see current and future open assignments, quizzes and exams, including their titles, courses and times. The timetable option also includes course names, sections, rooms, class times and items marked **Academic date** in Tasks. It skips cancelled classes and built-in sample rows. The link continues across semesters until revoked.

Semstr never looks through your Google Calendar for subjects. To bring deadlines in manually, use **Import deadlines from an .ics file** and review each suggestion. To add subjects, use the ERP timetable PDF, timetable CSV or Add class. The public SNU registrar calendar is a separate source.

In desktop Google Calendar, select **Other calendars → + → From URL**. Paste the link, leave public sharing off and click **Add calendar** once. Avoid importing the same dates from a calendar file. Google periodically refreshes this separate read-only calendar, even with Semstr closed. Updates can take hours. Confirm urgent changes in Semstr. A deadline is a point in time and does not imply an exam duration.

New and edited deadlines update after saving. Completing or deleting one removes it from the feed, and reopening it restores it. Google edits do not flow back into Semstr. To stop sharing, choose **Revoke link** and unsubscribe in Google. If you lose the URL, use **Replace link** and subscribe again. Device-only desks can still use **Export calendar** for a one-time copy.

## Calculate grades

Choose **Grades → Edit grades** for a scheduled course. Enter its ERP credits, recorded letter and optional what-if letter. Pending grades and zero credits don't enter the average. A what-if grade changes the projection only. For example, A in a 3-credit course and B in a 1-credit course give (3 × 8 + 1 × 6) ÷ 4 = **7.50**. Projecting O for the first course gives **9.00**.

Use **Assessments** to record a percentage score and its weight. A score of 80% on a 25% midterm earns 20 points. Add bonuses as points, and use equal quiz weights for best-of-N. Only counted weights can total 100%. Edit your target under **Edit grades → Advanced options**. For relative grading, 35% passes. From 35% through 90% inclusive, the letter depends on the normalized class curve. Only a final score above 90% guarantees O. Confirm the actual grade in ERP.

Choose **Read GPA screenshot** and crop to one ERP term, including the subject rows and the GPA line. Select **Previous semester** for an older report. Check the term, reported GPA and graded credits. Open **Subject grades** and correct course codes, names, credits and letter grades, especially plus signs. Add any missing rows, remove mistakes and choose **Confirm GPA**. The screenshot stays on your device.

Open **Grades → Previous semesters → View grades** to see saved subjects. Choose **Edit** to correct them. To fill in a GPA-only entry, scan that semester again with the same semester name. Semstr keeps the saved GPA and existing subjects, and offers new rows for review. Correct changed grades manually. A previous term does not populate your current timetable.

A reported term GPA takes precedence over the course estimate for CGPA. Use **Prior results** only for credits outside separately recorded terms. Retakes may change the official calculation.

## Import course slides and choose sources

**Set up a course.** Add your timetable first. In **Grades → Course setup · Slides & sources**, choose a text-based PDF, PPTX or TXT file up to 12 MB, or paste slide text and click **Find details**. Use just the relevant slides if the deck mixes courses. Check professor names and addresses, including any other addresses picked up from the file. Separate multiple entries with commas. Select the assessment weights and quiz dates to add, fill in missing times in IST and save. Group weights count as one component. Enter scores later under **Assessments**. A blank score stays pending, while a zero counts.

**Choose Gmail senders.** Open **Data & connections → Gmail senders**. Type or paste full email addresses, separated by commas or new lines. **Add course emails** copies addresses from enabled course settings if you have them. Keep **Only check these addresses** on and choose **Save senders**. Edit or remove a line to update your list. Changes clear pending Inbox suggestions, so review them first. The list can hold 100 unique addresses.

**How it works.** This filter applies to the linked Inbox, including scheduled checks and Check all now. An empty enabled list blocks all Inbox suggestions. Turning the filter off restores course rules. With neither filter, any sender can match. Matching ignores capitalisation and skips mixed senders. A course code or a uniquely matched course email can identify a course. Suggestions without either go to General. You still decide what to add. Manually selected email text and Blackboard have separate controls.

**Update Connect before linking Gmail.** Extract the [new ZIP](https://semstr.vercel.app/Semstr-Connect.zip) over the files in your original extension folder. Reload Semstr Connect in Chrome and refresh Semstr. Open **Data & connections → Semstr Connect** and check the saved sender count. If needed, pair your browser and use **Link SNU inbox** again. Keep the Inbox open. Choose **Automatic** for 30-minute checks or **Check all now** to test. Under **Sources and reminders** you can change which tabs are checked.

**Blackboard.** Open Activity and choose **Link this tab for checks** in the extension. Keep Activity open. For course filtering, enable Blackboard under **Grades → Course setup**. When a visible card lacks a course code, Connect can match an exact course name to one enabled course. Review the date and batch. Check **Calendar → Due Dates** on Blackboard if no suggestion appears.

**Choose sources per course.** Switch on Gmail for specific professors and Blackboard for that course code separately. Save and repeat for every course you want. Course rules apply to Blackboard and to Inbox when the manual sender filter is off. Changing filters clears those two pending queues, so review existing suggestions first. Exact email addresses take priority over names. Display names alone can be imitated. A shared professor needs a matching course code when the course would otherwise be unclear.

**Link your inbox.** Install the [current Connect ZIP](https://semstr.vercel.app/Semstr-Connect.zip) and pair this browser. Refresh Semstr after installing or reloading Connect. Wait for your desk to save. Open your own SNU Gmail Inbox and choose **Link SNU inbox** in the extension. For Blackboard, open a course list with course codes and choose **Link this tab for checks**. Keep the linked tabs open and signed in. In Semstr Connect choose **Automatic** for 30-minute checks or **Manual** and **Check all now**. Review suggestions before saving. Relink after restarting Chrome.

**What gets checked.** Inbox uses up to 100 loaded rows, with subjects and previews only. It can miss dates in message bodies, attachments or ambiguous threads. It never opens messages. Turn off Inbox to clear pending inbox suggestions. To read one notice yourself, select its text and use **Read this page** or paste it into Semstr. Linking a selection on the same tab replaces its inbox link.

## Personalise and back up

Open the sliders in the navigation bar. Choose **Tide**, **Dawn**, **Forest**, **Graph paper** or **Plain** and your accent. Save preferences. The sun or moon switches theme. Appearance is saved in this browser. **Advanced options** contains this manual, widget order and layout. Help also offers an eight-step tour with Back, Next and Exit.

**Data & connections → Semstr Connect** controls the optional Chrome extension. Pair only on a private browser. Use manual uploads if a portal is unavailable. Verify the last check and each suggested import. A scheduled check depends on the browser and active portal sessions.

Open **Data & connections → Backups, exports and storage**. Use **Backup JSON** before clearing browser storage or switching semesters. **Restore backup** replaces the active desk after confirmation. Under **Grades → Start new semester**, confirm your result or mark it pending and keep the backup. GPA history, confirmed subject grades attached to each result and uploaded calendar entries carry forward. The new term starts with an empty timetable and task list.


## Automation mind map

🟢 **Automatic after setup** · 🟡 **Automatic detection, requires confirmation** · 🔵 **Manual or on-demand** · ⚪ **Optional connection**

Follow the arrows from a source to the part of your desk it changes. Yellow means you get the final say. If you enable automatic Blackboard saving, high-confidence dates follow the green path instead.

<pre>
Semstr
├─ Bring information in
│  ├─ ⚪ Connect → 🟡 review
│  │  ├─ ERP → classes
│  │  ├─ Gmail → deadlines
│  │  ├─ Blackboard → dates
│  │  └─ SAMS → attendance
│  ├─ 🟡 SNU → term dates
│  ├─ 🔵 Slides → weights
│  └─ 🔵 GPA image → history
├─ Plan your semester
│  ├─ 🟢 Timetable → subjects
│  │  ├─ Grades → SGPA
│  │  └─ Attendance → time off
│  └─ 🟢 Deadlines → Tasks
│     └─ ⚪ Desktop reminders
├─ Send dates out
│  ├─ ⚪ Calendar link → 🟢 Google
│  └─ 🔵 Calendar file → copy
└─ Keep your work
   ├─ 🟢 Cloud ↔ signed-in desks
   ├─ 🟢 Device → this browser
   └─ 🔵 JSON → backup
</pre>

**⚪ Connect → 🟡 review.** Under **Data & connections → Semstr Connect**, enable only the sources you want. Keep Chrome running and linked tabs open and signed in. Automatic checks ERP, Blackboard and the opted-in SNU Gmail inbox every 30 minutes. SAMS checks two hours after the last class. Review senders, courses, batches and dates before saving. Use **Check all now** for a single pass or switch to Manual for uploads.

**🔵 Timetable → 🟢 Grades and Attendance.** Confirm your ERP PDF, CSV or manually added classes, including UWEs and CCCs. Check credits in Grades. Attendance combines sections by subject and uses your personal target. A practical counts as one attendance hour. Cancelled sessions do not count. Missing past marks pause the forecast used to plan time off.

**🟡 SNU calendar → term dates.** Semstr checks the public registrar calendar once per term in each browser. You can refresh or upload a PDF yourself. Review changes before applying them to classes.

**🔵 Slides and screenshots → Grades.** Review assessment weights and dates separately. Check letters and credits before saving a GPA screenshot. Previous semesters → View grades shows your subjects. The reported GPA feeds the CGPA calculation.

**🟢 Confirmed dates → Tasks.** Assignments appear immediately. Exams and quizzes appear seven days beforehand. They can reach your calendar earlier. Optional desktop deadline reminders default to 24 hours before the event.

**⚪ Semstr → Google Calendar.** Subscribe once under **Google Calendar sync** on a cloud desk. Both links include open assignments, quizzes and exams. **Timetable and deadlines** adds confirmed classes, rooms, sections and items marked Academic date. Keep the link private. Google refreshes on its own schedule. Semstr never scans Google Calendar. To import deadlines, select an .ics file and review the matches.

**🟢 Storage → 🔵 semester change.** Google sign-in identifies you. Supabase syncs your private cloud desk. A device desk saves in this browser only. Vercel hosts the site and GitHub stores its code. Export a JSON backup before starting a new semester. Classes, attendance and tasks start fresh. GPA history and confirmed grade details carry over. Calendar subscriptions continue until revoked.

**Check what is connected.** Open **Data & connections → Connection check**. An enabled source can still be signed out. Verify urgent dates in the original portal.
