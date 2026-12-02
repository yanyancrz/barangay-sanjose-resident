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
  const port = 9250;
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

    const catalog=require('../../backend/Data/document-types.json');let admin=true,settings={releaseSchedule:'',claimWindowDays:45,version:1,limits:catalog.map(type=>({documentId:type.id,name:type.name,dailyLimit:null}))},notifications=[],lastLimitPatch=[];
    let request={id:'release-fixture',documentId:'clearance',documentName:'Barangay Clearance',residentId:'resident-fixture',requesterFullName:'Fictional Resident',referenceNumber:'REQ-FICTIONAL',status:'Approved',version:2,values:{},formSnapshot:catalog[0],history:[{eventId:1,toStatus:'Pending',createdAt:new Date().toISOString(),actor:'fictional_resident'},{eventId:2,fromStatus:'Pending',toStatus:'Approved',createdAt:new Date().toISOString(),actor:'fictional_staff'}],supportingDocuments:[],additionalDocuments:[]};
    socket.addEventListener('message',async event=>{const m=JSON.parse(event.data);if(m.method!=='Fetch.requestPaused')return;const {requestId,request:network}=m.params,path=new URL(network.url).pathname;let data={},status=200;
      if(path.endsWith('/auth/me'))data={account:{id:admin?'staff-fixture':'resident-fixture',username:'fictional',email:'fictional@example.invalid',roles:[admin?'Admin':'Resident']},profileComplete:!admin,profile:admin?null:{fullName:'Fictional Resident',address:{barangay:'San Jose'}}};
      else if(path.endsWith('/auth/csrf'))data={token:'fixture-token'};
      else if(path.endsWith('/document-types'))data=catalog;
      else if(path.endsWith('/pending-counts'))data={items:[],totalPending:0};
      else if(path.endsWith('/admin/settings')){if(network.method==='POST'){const input=JSON.parse(network.postData);lastLimitPatch=input.limits;assert.equal(input.version,settings.version);settings={...settings,...(input.updatePickupSettings===false?{}:{releaseSchedule:input.releaseSchedule,claimWindowDays:input.claimWindowDays}),version:settings.version+1,limits:settings.limits.map(row=>({...row,...input.limits.find(update=>update.documentId===row.documentId)}))};data={message:'Saved'};}else data=settings;}
      else if(path.endsWith('/email-notifications'))data={items:[]};
      else if(path.endsWith('/fulfillment'))data={record:null,proposedIssueDate:'2026-11-19'};
      else if(path.endsWith('/release-fixture/status')){const input=JSON.parse(network.postData);assert.equal(input.status,'Ready for Release');request={...request,status:input.status,version:3,paymentRequired:input.paymentRequired,expectedFee:input.expectedFee,releaseSchedule:settings.releaseSchedule,claimWindowDays:settings.claimWindowDays,readyConfirmedAt:new Date().toISOString(),claimExpiresAt:new Date(Date.now()+settings.claimWindowDays*86400000).toISOString()};request.history.push({eventId:3,fromStatus:'Approved',toStatus:'Ready for Release',createdAt:new Date().toISOString(),actor:'fictional_staff',remarks:'Pickup confirmed.'});notifications=[{id:'notification-fixture',requestId:request.id,message:'Your Barangay Clearance is ready to pick up. Release schedule: '+settings.releaseSchedule+'. Please bring PHP '+Number(input.expectedFee).toFixed(2),readAt:null}];data=request;}
      else if(path.endsWith('/requests/release-fixture'))data=request;
      else if(path.endsWith('/requests/summary'))data={totalRequests:1,readyForPickup:1};
      else if(path.endsWith('/requests'))data={items:[request],total:1,page:1,pageSize:20};
      else if(path.endsWith('/notifications'))data=notifications;
      else{status=404;data={message:'Unknown fixture route'};}
      await send('Fetch.fulfillRequest',{requestId,responseCode:status,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify(data)).toString('base64')});
    });
    await send('Fetch.enable',{patterns:[{urlPattern:'*/api/*',requestStage:'Request'}]});
    const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
    const wait=async expression=>{for(let i=0;i<90;i++){if(await evaluate(expression))return;await pause(100);}throw Error('Timed out: '+expression);};
    const click=async selector=>{await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);await pause(100);};
    const fill=async(id,value)=>evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)});Object.getOwnPropertyDescriptor(e.tagName==='SELECT'?HTMLSelectElement.prototype:e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));})()`);
    await send('Page.navigate',{url:baseUrl+'/admin/settings'});await wait("!!document.getElementById('default-release-schedule')");assert.equal(await evaluate("!!document.querySelector('nav a[href=\"/admin/scheduling\"]')"),false);
    await fill('default-release-schedule','Fictional release hours: Monday to Friday, 9 AM to 4 PM. Bring your ID.');await fill('claim-window-days','7');await click('.compact-settings-section:first-child .button');await wait("document.body.innerText.includes('Pickup settings saved.')");assert.equal(settings.version,2);assert.equal(settings.claimWindowDays,7);assert.deepEqual(lastLimitPatch,[]);
    await click('#select-limit-clearance');await click('#select-limit-indigency');await fill('bulk-daily-limit','25');await click('.compact-update-limits');await wait("document.body.innerText.includes('2 document limits updated.')");assert.equal(settings.version,3);assert.deepEqual(lastLimitPatch.map(row=>row.documentId).sort(),['clearance','indigency']);assert.equal(settings.limits.find(row=>row.documentId==='clearance').dailyLimit,25);assert.equal(settings.limits.find(row=>row.documentId==='residency').dailyLimit,null);
    const savedSchedule=settings.releaseSchedule;await fill('default-release-schedule',savedSchedule+' Unsaved pickup draft.');await click('#select-limit-id-new');await fill('bulk-limit-mode','pause');await click('.compact-update-limits');await wait("document.body.innerText.includes('1 document limit updated.')");assert.equal(settings.version,4);assert.equal(settings.releaseSchedule,savedSchedule,'Limit save overwrote pickup instructions');assert.match(await evaluate("document.getElementById('default-release-schedule').value"),/Unsaved pickup draft/);assert.deepEqual(lastLimitPatch,[{documentId:'id-new',dailyLimit:0}]);
    await click('.compact-settings-section:first-child .button');await wait("document.body.innerText.includes('Pickup settings saved.')");assert.equal(settings.version,5);assert.deepEqual(lastLimitPatch,[]);assert.equal(settings.limits.find(row=>row.documentId==='id-new').dailyLimit,0);
    await click('#select-limit-id-new');await fill('bulk-limit-mode','unlimited');await click('.compact-update-limits');await wait("document.body.innerText.includes('1 document limit updated.')");assert.equal(settings.version,6);assert.deepEqual(lastLimitPatch,[{documentId:'id-new',dailyLimit:null}]);
    await click('#select-all-limits');assert.equal(await evaluate("document.querySelectorAll('.compact-limit-row input:checked').length"),catalog.length);await click('#clear-limit-selection');assert.equal(await evaluate("document.querySelector('.compact-update-limits').disabled"),true);assert.equal(settings.version,6);assert.equal(await evaluate("document.querySelectorAll('.settings-apply-button,.settings-save-bar,.settings-document-option').length"),0);
    for(const width of [320,390,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Settings overflow at '+width);}
    await send('Page.navigate',{url:baseUrl+'/admin/requests/release-fixture?section=review'});await wait("!!document.querySelector('.review-action')");assert.match(await evaluate("document.querySelector('.admin-review').innerText"),/Confirm ready to pick up/);await click('.review-action[data-status="Ready for Release"] input');await click('input[name="pickup-payment"][value="yes"]');await fill('pickup-fee','75.50');await wait("!document.querySelector('.admin-review .primary').disabled");await click('.admin-review .primary');await wait("!!document.querySelector('.review-confirmation')");assert.equal(notifications.length,0,'Review must not notify or start pickup');assert.match(await evaluate("document.querySelector('.review-confirmation').textContent"),/75.50/);await click('.admin-review .primary');await wait("document.querySelector('.review-current .badge')?.textContent.includes('Ready for Release')");assert.equal(request.paymentRequired,true);assert.equal(request.expectedFee,75.5);assert.equal(await evaluate("document.querySelectorAll('#claim-payment-receipt,#claimant-arrived,.claim-fulfillment-form').length"),0);assert.equal(notifications.length,1);await click('#request-section-history');await wait("document.querySelector('.admin-status-history')?.textContent.includes('Ready for Release')");assert.equal(await evaluate("document.querySelectorAll('.admin-status-history .saved-history li').length"),3);assert.match(await evaluate("document.querySelector('.admin-status-history').innerText"),/Pending.*Approved|Approved/s);
    admin=false;request.status='Approved';await send('Page.navigate',{url:baseUrl+'/requests/release-fixture'});await wait("document.body.innerText.includes('Please wait for Admin')");assert.equal(await evaluate("!!document.querySelector('.mobile-bottom-nav a[href=\"/schedule\"]')"),false);request.status='Ready for Release';
    await send('Page.navigate',{url:baseUrl+'/requests/release-fixture'});await wait("document.querySelector('.release-notification-alert')?.textContent.includes('ready to pick up')");assert.match(await evaluate('document.body.innerText'),/Fictional release hours/);assert.equal(await evaluate("document.querySelectorAll('input[type=date]').length"),0);
    assert.match(await evaluate('document.body.innerText'),/Claim within 7 days/);assert.match(await evaluate('document.body.innerText'),/75.50/);
    request.status='Expired';request.claimExpiresAt=new Date(Date.now()-1000).toISOString();notifications=[{id:'expired-fixture',requestId:request.id,message:'Your document claim period has expired. Please submit a new request.',requestStatus:'Expired'},...notifications.map(item=>({...item,requestStatus:'Expired'}))];
    await send('Page.navigate',{url:baseUrl+'/requests/release-fixture'});await wait("document.body.innerText.includes('Claim period expired')");assert.equal(await evaluate("document.querySelector('a.button[href=\"/documents/clearance\"]')?.textContent"),'Request this document again');assert.equal(await evaluate("document.querySelector('.release-notification-alert strong').textContent"),'Document claim period expired');
    console.log('PASS: Admin claim-days/schedule/limits settings, ready-only countdown, pickup and expiry alerts, new-request action, and removed scheduling controls (explicit API mock).');
    await send('Browser.close');
  }finally{socket?.close();child.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});

