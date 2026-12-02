// Frontend browser test with an explicit in-memory API mock. This is not a live backend/database test.
// Start Vite first, then run this file with Node.
// Uses only fictional text and generated in-memory sample files.
const { spawn } = require('node:child_process');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  const browserPath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const baseUrl = process.env.PORTAL_URL || 'http://127.0.0.1:5175';
  const port = 9246;
  const child = spawn(browserPath, ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'kabarangay-registration-'))}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  let socket;
  try {
    let tabs;
    for (let attempt = 0; attempt < 30; attempt++) {
      try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await pause(200); }
    }
    if (!tabs) throw Error('Chrome could not start. Set CHROME_PATH to a locally installed browser.');
    socket = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
    await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }));
    let id = 0; const pending = new Map();
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data); if (!message.id) return;
      const promise = pending.get(message.id); pending.delete(message.id);
      message.error ? promise.reject(message.error) : promise.resolve(message.result);
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const messageId = ++id; pending.set(messageId, { resolve, reject }); socket.send(JSON.stringify({ id: messageId, method, params }));
    });


    let admin=true,claim=null;let residentWrites=0;
    const catalog=require('../../backend/Data/document-types.json');const date=new Date(Date.now()+86400000).toLocaleDateString('en-CA',{timeZone:'Asia/Manila'});const changedDate=new Date(Date.now()+3*86400000).toLocaleDateString('en-CA',{timeZone:'Asia/Manila'});
    const req={id:'ready-demo',documentId:'clearance',documentName:'Barangay Clearance',referenceNumber:'REQ-CLAIM',requesterFullName:'Fictional Resident',residentId:'resident-demo',status:'Ready to Print',version:3,values:{},history:[],supportingDocuments:[],additionalDocuments:[],submittedAt:new Date().toISOString(),formSnapshot:catalog[0]};
    const page=items=>({items,total:items.length,page:1,pageSize:20});
    socket.addEventListener('message',async event=>{const message=JSON.parse(event.data);if(message.method!=='Fetch.requestPaused')return;const {requestId,request}=message.params;const url=new URL(request.url),path=url.pathname;let status=200,data={};
      if(request.method==='POST'&&!admin&&!path.endsWith('/auth/csrf'))residentWrites++;
      if(path.endsWith('/auth/me'))data={account:{id:admin?'staff-demo':'resident-demo',username:admin?'fictional_staff':'fictional_resident',email:'demo@example.invalid',roles:[admin?'Admin':'Resident']},profileComplete:!admin,profile:admin?null:{fullName:'Fictional Resident',supportingDocuments:[]}};
      else if(path.endsWith('/auth/csrf'))data={token:'fixture-csrf'};
      else if(path.endsWith('/document-types'))data=catalog;
      else if(path.endsWith('/requests/pending-counts'))data={items:[],totalPending:0};
      else if(path.endsWith('/requests/summary'))data={totalRequests:1,readyForPickup:1};
      else if(path.endsWith('/notifications'))data=[];
      else if(path.endsWith('/requests'))data=page([req]);
      else if(path.endsWith('/admin/scheduling/requests/ready-demo/claim-date')){
        if(request.method==='GET')data=claim;else{assert.equal(admin,true);const input=JSON.parse(request.postData);assert.equal(input.version,claim?.version||0);claim={...input,rescheduleUntil:new Date(new Date(date+'T00:00:00Z').getTime()+45*86400000).toISOString().slice(0,10),version:(claim?.version||0)+1,status:'Assigned',requestId:req.id,residentId:req.residentId,fullName:'Fictional Resident',documentName:req.documentName,referenceNumber:req.referenceNumber,requestStatus:req.status};data={message:'Saved'};}
      }
      else if(path.endsWith('/admin/scheduling/claim-dates')||path.endsWith('/pickups'))data=page(claim?[claim]:[]);
      else if(path.endsWith('/admin/scheduling/bookings/ready-demo/cancel')){assert.equal(admin,true);const input=JSON.parse(request.postData);assert.equal(input.version,claim.version);claim={...claim,status:'Cancelled',version:claim.version+1,cancellationReason:input.reason};data={message:'Withdrawn'};}
      else if(path.endsWith('/requests/ready-demo/pickup'))data={booking:claim};
      else if(path.endsWith('/requests/ready-demo'))data=req;
      else{status=404;data={message:'Unknown claim date mock endpoint'};}
      try{await send('Fetch.fulfillRequest',{requestId,responseCode:status,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify(data)).toString('base64')});}catch(error){if(error.code!==-32602)throw error;}
    });
    await send('Fetch.enable',{patterns:[{urlPattern:'*/api/*',requestStage:'Request'}]});
    const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
    const wait=async expression=>{for(let i=0;i<100;i++){if(await evaluate(expression))return;await pause(100);}throw Error('Timed out: '+expression);};
    const click=async selector=>{await evaluate('document.querySelector('+JSON.stringify(selector)+').click()');await pause(100);};
    const fill=async(id,value)=>evaluate('(()=>{const e=document.getElementById('+JSON.stringify(id)+');const proto=e.tagName===\'TEXTAREA\'?HTMLTextAreaElement.prototype:e.tagName===\'SELECT\'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,\'value\').set.call(e,'+JSON.stringify(value)+');e.dispatchEvent(new Event(e.tagName===\'SELECT\'?\'change\':\'input\',{bubbles:true}));})()');
    await send('Page.navigate',{url:baseUrl+'/admin/scheduling'});await wait("!!document.querySelector('#claim-request')");await fill('claim-request','ready-demo');await wait("!!document.querySelector('#assigned-claim-date')");await fill('assigned-claim-date',date);await fill('claim-instructions','Bring your valid ID.');await click('.claim-date-form .primary');await wait("!!document.querySelector('.schedule-admin-bookings tbody tr')");assert.equal(claim.claimDate,date);
    admin=false;await send('Page.navigate',{url:baseUrl+'/schedule'});await wait("!!document.querySelector('.schedule-booking-card')");assert.equal(await evaluate("document.querySelectorAll('.resident-schedule-page input,.resident-schedule-page select').length"),0);assert.doesNotMatch(await evaluate("document.querySelector('.resident-schedule-page').innerText"),/\d{1,2}:\d{2}|Confirm pickup|Book a time|Reschedule/);
    await send('Page.navigate',{url:baseUrl+'/requests/ready-demo'});await wait("!!document.querySelector('.pickup-booking-widget .schedule-current')");assert.equal(await evaluate("document.querySelectorAll('.pickup-booking-widget input,.pickup-booking-widget select,.pickup-booking-widget button').length"),0);
    admin=true;await send('Page.navigate',{url:baseUrl+'/admin/scheduling'});await wait("!!document.querySelector('.schedule-row-actions button')");await click('.schedule-row-actions button');await wait("!!document.querySelector('#assigned-claim-date')");assert.equal(await evaluate("document.getElementById('assigned-claim-date').max"),claim.rescheduleUntil);await fill('assigned-claim-date',changedDate);await click('.claim-date-form .primary');await wait("!document.querySelector('.claim-date-form')");assert.equal(claim.claimDate,changedDate);
    await evaluate("Array.from(document.querySelectorAll('.schedule-row-actions button')).find(b=>b.textContent.includes('Withdraw')).click()");await wait("!!document.querySelector('#claim-withdraw-reason')");await fill('claim-withdraw-reason','Fictional office closure.');await click('.schedule-cancel-form .primary');await wait("!document.querySelector('.schedule-cancel-form')");assert.equal(claim.status,'Cancelled');
    for(const width of [320,390,768,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Admin claim date overflow '+width);}
    admin=false;await send('Page.navigate',{url:baseUrl+'/schedule'});await wait("document.querySelector('.schedule-booking-card')?.innerText.includes('Awaiting a new claim date')");
    for(const width of [320,390,768,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Resident claim date overflow '+width);}
    assert.equal(residentWrites,0);assert.equal(await evaluate("document.querySelectorAll('.mobile-bottom-nav>a').length"),5);
    console.log('PASS: Admin date assignment/change/withdrawal, resident date-only read-only page and request detail, zero resident scheduling writes/controls, and responsive layouts at 320/390/768/1280px (explicit API mock).');
    await send('Browser.close');
  }finally{socket?.close();child.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
