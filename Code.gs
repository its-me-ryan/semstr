/** Semstr student build only. Deploy as the user accessing the app, domain restricted. */
function requireStudent_(){
 var a=Session.getActiveUser().getEmail().trim().toLowerCase();
 var b=Session.getEffectiveUser().getEmail().trim().toLowerCase();
 if(!a||a!==b||!/^[-a-z0-9._+]+@snu\.edu\.in$/.test(a))throw Error('SNU sign-in required');
}
function doGet(){requireStudent_();return HtmlService.createHtmlOutputFromFile('Index').setTitle('Semstr').addMetaTag('viewport','width=device-width, initial-scale=1')}
function readDesk(){requireStudent_();var l=LockService.getUserLock();l.waitLock(10000);try{return readDesk_()}finally{l.releaseLock()}}
function readDesk_(){var p=PropertiesService.getUserProperties(),m=p.getProperty('semstr_manifest');if(!m)return {rev:0,json:null};m=JSON.parse(m);var data='';for(var i=0;i<m.count;i++){var x=p.getProperty('semstr_'+m.rev+'_'+i);if(x===null)throw Error('Saved data incomplete. Keep your backup.');data+=x}return {rev:m.rev,json:Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(data),'application/gzip')).getDataAsString('UTF-8')}}
function writeDesk(json,expectedRev){requireStudent_();
 if(typeof json!=='string'||json.length>350000)throw Error('Data exceeds save limit. Export a backup.');
 var ob=JSON.parse(json);if(!ob||!ob.courses||!Array.isArray(ob.tasks)||!ob.marks)throw Error('Invalid desk data');
 var l=LockService.getUserLock();l.waitLock(10000);
 try{var p=PropertiesService.getUserProperties(),m=p.getProperty('semstr_manifest'),old=m?JSON.parse(m):{rev:0,count:0};if(Number(expectedRev)!==old.rev)return {conflict:true,rev:old.rev};
 var packed=Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(json,'application/json')).getBytes());if(packed.length>200000)throw Error('Saved data too large. Export a backup.');
 var rev=old.rev+1,count=Math.ceil(packed.length/7000),batch={};for(var i=0;i<count;i++)batch['semstr_'+rev+'_'+i]=packed.slice(i*7000,(i+1)*7000);
 p.setProperties(batch);p.setProperty('semstr_manifest',JSON.stringify({rev:rev,count:count}));for(var j=0;j<old.count;j++)p.deleteProperty('semstr_'+old.rev+'_'+j);return {rev:rev,conflict:false};
 }finally{l.releaseLock()}
}
function messageBody_(part){
 var text=[],html=[];function walk(p){if(!p||p.filename||p.mimeType==='message/rfc822')return;if((p.mimeType==='text/plain'||p.mimeType==='text/html')&&p.body&&p.body.data&&!p.filename){try{var s=Utilities.newBlob(Utilities.base64DecodeWebSafe(p.body.data)).getDataAsString('UTF-8');(p.mimeType==='text/plain'?text:html).push(s)}catch(e){}}(p.parts||[]).forEach(walk)}walk(part);
 var body=text.length?text.join('\n'):html.join('\n');return body.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<\/(div|p|tr|td|li|h[1-6])\s*>|<br\b[^>]*>/gi,'\n').replace(/<[^>]+>/g,'').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/gi,'&').replace(/&#39;|&apos;/gi,"'").replace(/&quot;/gi,'"').split('\n').map(function(s){return s.trim()}).filter(Boolean).join('\n').slice(0,22000)
}
function scanUniversityMail(courseList){requireStudent_();
 if(!Array.isArray(courseList))throw Error('Invalid course list');var codes=courseList.slice(0,30).map(function(c){return String(c.code||'').toUpperCase()}).filter(function(c){return /^[A-Z0-9]{2,14}$/.test(c)}),names=courseList.slice(0,30).map(function(c){return String(c.name||'').replace(/[^a-zA-Z0-9 &-]/g,' ').trim().slice(0,70)}).filter(function(x){return x.length>8});
 var terms=codes.concat(names.map(function(x){return '"'+x+'"'}));
 if(!terms.length)return [];var qa='newer_than:30d from:donotreply@blackboard.com {due deadline assignment quiz exam submission retest}',qb='newer_than:30d from:snu.edu.in {'+terms.join(' ')+'} {due deadline assignment quiz exam submission retest}';
 var ids={},messages=[];[qa,qb].forEach(function(q){var page=Gmail.Users.Messages.list('me',{q:q,maxResults:40});(page.messages||[]).forEach(function(m){ids[m.id]=m})});
 var address=Gmail.Users.getProfile('me').emailAddress||'';
 Object.keys(ids).slice(0,80).forEach(function(id){var m=Gmail.Users.Messages.get('me',id,{format:'full'}),hs={};(m.payload.headers||[]).forEach(function(h){if(['subject','from'].indexOf(h.name.toLowerCase())!==-1)hs[h.name.toLowerCase()]=h.value});if(!/@(?:snu\.edu\.in|blackboard\.com)\b/i.test(hs.from||''))return;
 var body=messageBody_(m.payload)||m.snippet||'';if(!body)return;messages.push({subject:String(hs.subject||'').slice(0,180),body:body,anchor:Utilities.formatDate(new Date(Number(m.internalDate)),'Asia/Kolkata','yyyy-MM-dd'),url:'https://mail.google.com/mail/u/?authuser='+encodeURIComponent(address)+'#all/'+m.threadId})});return messages;
}

function calendarChoices(){
 requireStudent_();
 var owned=PropertiesService.getUserProperties().getProperty('semstr_calendar');
 return (Calendar.CalendarList.list({maxResults:100}).items||[]).filter(function(x){return x.id!==owned}).map(function(x){return {id:x.id,title:x.summaryOverride||x.summary||x.id}})
}
function calendarRows(id){
 requireStudent_();
 if(!calendarChoices().some(function(row){return row.id===id}))throw Error('Select a calendar');
 var start=new Date(),end=new Date(start.getTime()+60*86400000);
 return (Calendar.Events.list(id,{timeMin:start.toISOString(),timeMax:end.toISOString(),maxResults:200,singleEvents:true,orderBy:'startTime',showDeleted:false}).items||[]).filter(function(x){return x.start&&x.summary&&x.status!=='cancelled'}).map(function(x){
 var dt=x.start.dateTime?Utilities.formatDate(new Date(x.start.dateTime),'Asia/Kolkata',"yyyy-MM-dd'T'HH:mm"):x.start.date;
 return {title:x.summary.slice(0,90),due:dt.slice(0,10),time:dt.slice(11),evidence:x.summary.slice(0,200)}
 })
}
function selectedToCalendar(items){
 requireStudent_();
 if(!Array.isArray(items)||!items.length||items.length>25)throw Error('Select 1 to 25 entries');
 items.forEach(function(x){if(!x||typeof x.title!=='string'||x.title.length>150||!/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(x.due)||!isFinite(Date.parse(x.due+':00+05:30')))throw Error('Invalid deadline')});
 var lock=LockService.getUserLock();lock.waitLock(12000);
 try{
 var p=PropertiesService.getUserProperties(),id=p.getProperty('semstr_calendar');
 if(!id){id=Calendar.Calendars.insert({summary:'Semstr deadlines',timeZone:'Asia/Kolkata'}).id;p.setProperty('semstr_calendar',id)}
 var n=0;
 items.forEach(function(x){
 var start=new Date(x.due+':00+05:30'),end=new Date(start.getTime()+900000);
 var existing=Calendar.Events.list(id,{timeMin:start.toISOString(),timeMax:end.toISOString(),singleEvents:true}).items||[];
 if(existing.some(function(e){return e.summary===x.title&&Date.parse(e.start.dateTime)===start.getTime()}))return;
 Calendar.Events.insert({summary:x.title,start:{dateTime:start.toISOString()},end:{dateTime:end.toISOString()},visibility:'private'},id);n++
 });
 return n
 }finally{lock.releaseLock()}
}
function courseFolders(codes){
 requireStudent_();
 if(!Array.isArray(codes)||!codes.length||codes.length>30||codes.some(function(x){return !/^[A-Z0-9][A-Z0-9 ]{0,14}$/.test(x)}))throw Error('Check course codes');
 var lock=LockService.getUserLock();lock.waitLock(12000);
 try{
 var p=PropertiesService.getUserProperties();
 function folder(key,name,parent){
 var id=p.getProperty(key);
 if(id)return id;
 var details={name:name,mimeType:'application/vnd.google-apps.folder'};
 if(parent)details.parents=[parent];
 id=Drive.Files.create(details,null,{fields:'id'}).id;p.setProperty(key,id);return id
 }
 var root=folder('semstr_drive','Semstr • Spring 2027');
 codes.forEach(function(c){folder('semstr_course_'+c,c,root)});
 return root
 }finally{lock.releaseLock()}
}

