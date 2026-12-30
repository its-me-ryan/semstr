'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const { unzipSync } = require('fflate')

// Exercise the shipped reader and desk code. No network, live accounts or user data.
const zip = unzipSync(fs.readFileSync('public/Semstr-Connect.zip'))
const worker = Buffer.from(zip['connect-worker.js']).toString()
const now = Date.parse('2027-01-12T10:00:00+05:30')
class Clock extends Date { static now() { return now } }
const sender = 'teacher@example.edu'
const visible = { getClientRects: () => [1] }
async function scan(messages, allow = [sender]) {
  const rows = messages.map(([subject, preview, from = sender]) => ({
    ...visible,
    querySelectorAll: () => [{ getAttribute: () => from }],
    querySelector: q => ({ innerText: q === '.bog' ? subject : preview })
  }))
  const document = {
    querySelector: () => null,
    querySelectorAll: q => q.includes('aria-label')
      ? [{...visible, getAttribute: () => 'Google Account: Demo (demo@snu.edu.in)'}] : rows
  }
  const start = worker.indexOf('async function inboxReader(')
  assert(start >= 0)
  const reader = vm.runInNewContext(worker.slice(start) + '\ninboxReader', {
    crypto: globalThis.crypto, TextEncoder, Date: Clock, document,
    location: new URL('https://mail.google.com/mail/u/0/#inbox')
  })
  const {pin} = await reader(null)
  assert(pin)
  const result = await reader(pin, [], allow)
  assert(!result.error, result.error)
  return structuredClone(result.items)
}

function desk(prefix, items) {
  const document = Object.assign(new EventTarget(), {getElementById: () => ({})})
  const ctx = vm.createContext({
    document, window: new EventTarget(), Date: Clock, crypto: globalThis.crypto,
    hosted: {device: !!prefix, authenticated: () => true},
    DailySams: require('../extension/sams.js'), setInterval() {}, setTimeout, clearTimeout
  })
  const run = js => vm.runInContext(js,ctx)
  for (const name of ['schedule',prefix+'cloud','connect-panel',prefix+'app','term-gpa','academics','parser',prefix+'data','classes'])
    run(fs.readFileSync('public/'+name+'.js','utf8'))
  run("s=db.personal={tasks:[],marks:{},base:false,sections:[],courses:{ABC1001:'Demo'},manual:[{code:'ABC1001',date:'2027-01-18',section:'LEC2',start:'10:00',end:'11:00'}]}; mode='personal'")
  const suggest = run('Connect.suggestion')
  const tasks = run('s.tasks')
  const [work,quiz,exam,otherBatch] = items
  const choices = items.map(suggest)
  assert.equal(tasks.length,0,'Scanning must never add unreviewed work')
  assert.equal(choices[3],undefined,'Ignore another lecture batch')
  assert.equal(otherBatch.batches[0],'L3')
  for (const option of choices.slice(0,3)) option.apply()
  assert.equal(tasks.length,3)
  assert.deepEqual(Array.from(tasks,t=>t.eventType),['Assignment','Quiz','Exam'])
  assert.equal(tasks[0].due,'2027-01-20T23:59')
  assert.equal(tasks[1].due,'2027-01-22T14:00')
  assert.equal(tasks[2].due,'2027-01-29T10:00')
  assert.equal(new Set(tasks.map(t=>t.calendarId)).size,3)
  for (const item of [work,quiz,exam]) assert.equal(suggest(item),undefined)
  const scheduled = run('isScheduled')
  assert.equal(scheduled(tasks[0],'2027-01-12'),false)
  assert.equal(scheduled(tasks[1],'2027-01-14'),true)
  assert.equal(scheduled(tasks[1],'2027-01-15'),false)
  const reminders = () => run('Connect.reminders()').filter(r=>r.type==='deadline')
  assert.equal(reminders().length,3)
  assert.equal(reminders()[0].at,Date.parse('2027-01-19T23:59:00+05:30'))
  tasks[0].done = true
  assert.equal(reminders().length,2)
  assert.equal(suggest(work),undefined)
  assert.equal(tasks.length,3)
}

async function main() {
  const assignment = ['ABC1001 Homework assignment', 'Due on 20 January 2027, 11:59 PM']
  const positive = [
    assignment,
    ['ABC1001 Quiz 2','22 January 2027 at 2 PM'],
    ['ABC1001 Exam','29 January 2027 at 10 AM'],
    ['ABC1001 LECL3 Assignment 5','Deadline 25 January 2027 at 9 AM']
  ]
  const negative = [
    [...assignment,'outside@example.edu'],
    ['Submission received','Assignment 2 submitted on 20 January 2027'],
    ['ABC1001 Assignment 4 cancelled','Due 23 January 2027'],
    ['ABC1001 Assignment 1','Due 5 January 2027'],
    ['ABC1001 Homework','Due 22 January 2027 or 25 January 2027'],
    ['Project poster assessment and submission deadline','The project assessment is scheduled for 24 January 2027. More information follows.'],
    ['Semester dates','The end-term examinations for Spring 2027 will commence on 25 January 2027. Your last examination will vary by course.']
  ]
  assert.deepEqual(await scan(positive,[]),[])
  for (const row of negative) assert.deepEqual(await scan([row]),[],row[0])
  const items = await scan([...positive,assignment,...negative])
  assert.equal(items.length,4)
  for (const prefix of ['','device-']) desk(prefix,items)
  console.log('Gmail previews → review → tasks passed for both desks, including batch matching, repeats, scheduling and reminders.')
}
main().catch(e => { console.error(e); process.exitCode=1 })
