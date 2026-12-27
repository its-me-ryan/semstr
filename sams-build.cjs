'use strict';
const fs=require('node:fs');
const {zipSync,strToU8}=require('fflate');
const S=require('./sams.js');
const manifest={
 manifest_version:3,name:'Semstr Connect',version:'0.8.0',
 description:'Optional daily SAMS checks for your private Semstr desk. You choose which entries to save.',
 permissions:['storage','alarms'],
 action:{default_title:'Open Semstr'},
 background:{service_worker:'sams-worker.js'},
 content_scripts:[{matches:[S.site+'/*',S.page],js:['sams.js','sams-content.js'],run_at:'document_idle'}]
};
const entries={'manifest.json':strToU8(JSON.stringify(manifest,null,2))};
for(const file of ['sams.js','sams-content.js','sams-worker.js'])entries[file]=fs.readFileSync(file);
fs.writeFileSync('public/Semstr-Connect.zip',zipSync(entries,{level:6}));
for(const file of ['sams.js','sams-panel.js'])fs.copyFileSync(file,'public/'+file);

