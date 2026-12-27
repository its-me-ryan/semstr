'use strict';
// The tour renders the same views with a separate in-memory example.
// The original DOM is detached and restored, preserving any partially filled form.
const chapters=[['Setup',0],['Today',2],['Assignments & tasks',5],['Timetable',9],['Attendance',15],['Personalisation',18],['Grades & imports',21]];
const briefSteps=[
 ['Today','.next','Your next assignment','Browse deadlines here. Mark work done or edit the due date. These are sample records.'],
 ['Timetable','.heading .actions','Build your week','Add a class or choose UWE / CCC to schedule electives. Review the dates before saving to Google Calendar.'],
 ['Attendance','.stats','Know what you can skip','Mark completed classes in Timetable. These hours show what you need for your own attendance target.'],
 ['Tasks','.heading .actions','Capture deadlines','Add a task or review an import. Choose Assignment to show it on Today. Advanced options holds checklists and priority.'],
 ['Grades','.grade-grid .card','Track grades','Add credits and grades here. Use Advanced options for projections. Open Help for detailed walkthroughs.']
];
function quickTour(){steps=briefSteps;tour(0)}
let steps=briefSteps;
const fullSteps=[
 ['Setup','#setup','Choose a starting point','Set your name and attendance target. Start empty or choose the draft ECE timetable. This walkthrough uses examples and won’t change your desk.'],
 ['Setup','#setup div:has(>strong):nth-of-type(2)','Confirm your batches','Review lectures, tutorials and practicals separately. Deselect sections that don’t match before confirming. Add missing batches in Timetable.'],
 ['Today','.next','Assignments come first','Your earliest open assignment appears here. Overdue items stay visible. Use the chevrons to browse deadlines. This tour uses sample records.'],
 ['Today','.next .actions','Edit or finish an assignment','Use the pencil to change a deadline. Mark done removes the assignment from this banner. You can reopen it in Tasks.'],
 ['Today','.cols .card','Your day in one place','Review today’s rooms, times and batches. Select the status beside a class to update it. Other tasks and course attendance have separate widgets.'],
 ['Tasks','.heading [data-action="task"]','Create work','Choose Add task here, or Add assignment on Today. You can change the type before saving.'],
 ['Tasks','#dialog form','Set an assignment deadline','Choose Assignment to show it in the banner or Task for a general reminder. Enter a title, course and due time in IST. Open Advanced options for priority, minutes and checklist steps.','newTask'],
 ['Tasks','.tile','Track progress','The list puts unfinished work first. Tick a box to finish an item. Untick it to restore it, or select the pencil to edit it.'],
 ['Tasks','#dialog [data-action^="remove:"]','Remove an item','Open an existing task to edit its details or delete it. Deletion asks for confirmation.','editTask'],
 ['Timetable','.week','Find a day','Choose a weekday here. Use the date field to jump further, the chevrons to move by week, or Today to return.'],
 ['Timetable','.heading [data-action="class"]','Build your timetable','Add a class for the selected day. Include all planned meetings to give the attendance forecast the full semester.'],
 ['Timetable','#dialog .fields','Choose the right section','Enter a course code and name. Choose lecture, practical or tutorial, then enter your batch, room, date and times.','class'],
 ['Timetable','#dialog [name="count"]','Repeat a class','Set the number of weekly meetings including the first one. Overlapping meetings are flagged. Remove an individual manual session from its details.','class'],
 ['Timetable','.tile [data-action^="mark:"]','Review a class','Select the status beside any session. You can flag a cancellation in advance. Attendance becomes available after class ends.'],
 ['Timetable','#dialog [name="status"]','Record attendance','Pick Present, Absent or Cancelled. Use Unmarked to undo a mark. Cancellation excludes the session from your totals.','mark'],
 ['Attendance','.stats','Read your forecast','These are your personal figures. Must attend and Can skip count complete scheduled classes across the course. Each practical contributes one attendance hour.'],
 ['Attendance','.notice','Resolve missing marks','Forecasts pause when past sessions have no mark. Choose Review to jump to the missing day. Check SAMS for the official record.','missing'],
 ['Attendance','.two [data-action^="target:"]','Override one target','The sliders on a course card set its own percentage. Leave the field empty to return to your default target.'],
 ['Today','nav [data-action="settings"]','Personalise your desk','Open the sliders to change your name, default target, colour and layout.'],
 ['Today','#dialog [name="accent"]','Pick an accent','Choose a colour and save your preferences. Use the sun or moon in the header whenever you want to switch themes.','settings'],
 ['Today','#dialog [name="first"]','Arrange your widgets','Choose the first widget, hide others with the checkboxes or switch to one column. The first widget always stays visible.','settings'],
 ['Grades','.grade-grid .card','Track your grades','Enter credits and a recorded letter grade. What-if grades affect only projections. Use Assessments for weights, best-of-N quizzes and bonus marks.'],
 ['Grades','.grade-grid [data-action^="scores:"]','Assessments','Record scores out of 100 and add a weight for each one. Use your course goal to see what you still need to earn.'],
 ['Grades','.heading [data-action="prior"]','Bring in previous results','Enter prior graded credits and your previous CGPA to combine them with recorded semester grades.'],
 ['Attendance','.heading [data-action="simulate"]','Plan absences','Pick a day or a date range. Select classes to see the impact on your personal targets without changing marks.'],
 ['Attendance','.heading [data-action="upload:sams"]','Reconcile official marks','Paste a date-wise report from SAMS. Review matching sections and select only verified changes before saving.'],
 ['Tasks','.heading [data-action="upload:deadline"]','Import deadlines','Paste an announcement or choose a calendar or email file. Check the course, section and time for each suggested deadline.'],
 ['Today','[data-action="transfer"]','Data and connections','Import timetable rows, export a calendar or save and restore a JSON backup. Always use a private device for personal records.'],
 ['Today','nav [data-action="help"]','Replay any section','The question mark opens Help. Choose a topic or replay the whole tour. Finish to return to your original screen.']
];
let stepIndex=0,highlight;
const coach=document.createElement('aside'),ring=document.createElement('div');
coach.id='coach';coach.setAttribute('role','dialog');coach.setAttribute('aria-modal','true');coach.setAttribute('aria-labelledby','guideTitle');coach.setAttribute('aria-describedby','guideBody');coach.tabIndex=-1;
ring.id='spotlight';ring.setAttribute('aria-hidden','true');
function tour(index){
 if(!guideState){
  const fromHelp=modal.open;
  modal.close();
  guideState={page,mode,s,day,setup,assignmentIndex,scroll:window.scrollY,fromHelp,focus:document.activeElement,original:[...app.childNodes]};
  document.body.append(ring,coach);
  document.body.classList.add('touring');
  app.inert=true;modal.inert=true;
 }
 if(index<0){endTour(true);return}
 if(index>=steps.length){endTour();return}
 const prev=highlight&&coach.isConnected?[coach.getBoundingClientRect(),ring.getBoundingClientRect()]:null;
 modal.close();
 stepIndex=index;
 const [view,selector,title,body,example]=steps[index];
 mode='demo';s=sampleDesk();day=today();page=view;assignmentIndex=0;
 setup={name:'Alex',target:80,seed:'Spring 2027 · ECE draft',step:index===1?2:1};
 if(example==='missing')delete s.marks[draft[0].id];
 render();
 if(example==='newTask')task(undefined,'Assignment');
 if(example==='editTask')task(0);
 if(example==='mark')mark(0);
 if(example==='class')addClass();
 if(example==='settings'){
  settings();
  if(selector.includes('first'))modal.querySelector('details').open=true
 }
 highlight=document.querySelector(selector)||document.querySelector('main');
 coach.innerHTML=`<div class="between"><small class="blue">${view} · ${index+1} / ${steps.length}</small>${btn('endtour','Exit tour','link')}</div>
 <h3 id="guideTitle">${title}</h3><p id="guideBody">${body}</p>
 <div class="between">${btn('tour:'+(index-1),'Back','outline')}<progress aria-label="Tour progress" value="${index+1}" max="${steps.length}"></progress>${btn('tour:'+(index+1),index===steps.length-1?'Finish':'Next','primary')}</div>`;
 coach.scrollTop=0;coach.focus({preventScroll:true});placeTour();
 if(coach.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const timing={duration:270,easing:'cubic-bezier(.2,.75,.25,1)'};
  for(const [i,node] of [coach,ring].entries()){
   node.getAnimations().forEach(a=>a.cancel());
   const box=node.getBoundingClientRect(),old=prev?.[i];
   const move=old?'translate('+(old.left-box.left)+'px,'+(old.top-box.top)+'px)':'translateY(6px)';
   const size=old&&i&&box.width&&box.height?' scale('+old.width/box.width+','+old.height/box.height+')':'';
   node.animate([{transform:move+size,opacity:old?1:0},{transform:'none',opacity:1}],timing)
  }
  for(const text of coach.querySelectorAll('h3,p'))text.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],timing)
 }
}
function placeTour(){
 if(!guideState)return;
 const vh=window.innerHeight,vw=document.documentElement.clientWidth;
 const h=coach.offsetHeight,w=coach.offsetWidth;
 document.body.style.setProperty('--guide-height',h+'px');
 highlight.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
 let box=highlight.getBoundingClientRect();
 // Put the step on the opposite side of tall content, or stack it on phones.
 let side=vw-box.right>w+42||box.left>w+42;
 if(!side&&box.bottom>vh-h-36&&box.top<h+36){
   const delta=box.top-(modal.open?modal.getBoundingClientRect().top+14:18);
   if(modal.open)modal.scrollTop+=delta;
   else window.scrollBy(0,delta);
   box=highlight.getBoundingClientRect();
 }
 const above=!side&&box.bottom>vh-h-36&&box.top>h+35;
 const y=side?Math.max(12,Math.min(vh-h-12,(box.top+box.bottom-h)/2)):above?12:vh-h-12;
 const x=side?(box.left>w+42?box.left-w-24:box.right+24):Math.max(12,Math.min(vw-w-12,box.left+(box.width-w)/2));
 Object.assign(coach.style,{left:x+'px',top:y+'px'});
 const top=Math.max(6,box.top-5),bottom=Math.min(vh-6,box.bottom+5,side||above?vh:y-13);
 Object.assign(ring.style,{top:top+'px',left:Math.max(4,box.left-5)+'px',width:Math.min(vw-10,box.width+10)+'px',height:Math.max(18,bottom-top)+'px'});
}
function endTour(showHelp=false){
 if(!guideState)return;
 const saved=guideState;highlight=null;
 document.body.style.removeProperty('--guide-height');
 modal.close();modal.inert=false;app.inert=false;ring.remove();coach.remove();
 document.body.classList.remove('touring');
 ({page,mode,s,day,setup,assignmentIndex}=saved);guideState=null;
 app.replaceChildren(...saved.original);
 if(onlineBuild&&mode==='personal'&&$('syncLabel'))$('syncLabel').textContent=cloudLabel();
 window.scrollTo(0,saved.scroll);
 saved.focus?.focus({preventScroll:true});
 if(showHelp)help()
}
window.addEventListener('resize',placeTour);
document.addEventListener('keydown',e=>{
 if(!guideState)return;
 if(e.key==='Escape'){e.preventDefault();endTour()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();tour(stepIndex+(e.key==='ArrowLeft'?-1:1))}
 if(e.key==='Tab'){
  e.preventDefault();
  const buttons=[...coach.querySelectorAll('button')];
  const n=buttons.indexOf(document.activeElement);
  buttons[(n+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus({preventScroll:true})
 }
});
