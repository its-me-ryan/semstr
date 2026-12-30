'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {unzipSync}=require('fflate')
const S=require('./sams.js')
fs.mkdirSync('public',{recursive:true})
require('./sams-build.cjs')
const zip=unzipSync(fs.readFileSync('public/Semstr-Connect.zip'))
const source=n=>Buffer.from(zip[n]).toString('utf8')
const manifest=JSON.parse(source('manifest.json'))
assert.equal(manifest.version,'0.19.1')
assert(!JSON.stringify(manifest).includes('<all_urls>'))
for(const file of Object.keys(zip))if(file.endsWith('.js'))new vm.Script(source(file))
const bb='https://blackboard.snu.edu.in',snu='https://example.snu.edu.in',gmail='https://mail.google.com'
const now=Date.parse('2027-01-12T10:00:00+05:30')
class Clock extends Date{static now(){return now}}
const fixture = {source,S,bb,snu,gmail,Clock,now}
const data = require('./tests/portals.cjs')(fixture)
require('./tests/worker.cjs')(fixture,data).catch(e=>{console.error(e);process.exitCode=1})
