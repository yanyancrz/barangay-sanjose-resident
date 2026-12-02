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
  const port = 9243;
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

    let admin=true,staff=false;
    const staffAccounts=[];
    const catalog=require('../../backend/Data/document-types.json');
    const req={id:'request-demo',residentId:'resident-demo',requesterUsername:'fictional_resident',documentId:'clearance',documentName:'Barangay Clearance',referenceNumber:'REQ-DEMO',status:'Pending',version:1,submittedAt:new Date().toISOString(),values:{},formSnapshot:catalog[0],supportingDocuments:[],additionalDocuments:[],history:[]};
    const page={items:[req],total:1,page:1,pageSize:20};
    socket.addEventListener('message',async event=>{const message=JSON.parse(event.data);if(message.method!=='Fetch.requestPaused')return;const {requestId,request}=message.params;const path=new URL(request.url).pathname;let data={},status=200;
      if(path.endsWith('/auth/me')||path.endsWith('/auth/login'))data={account:{id:admin||staff?'staff-demo':'resident-demo',username:admin||staff?'fictional_staff':'fictional_resident',email:'demo@example.com',roles:[admin?'Admin':staff?'Staff':'Resident']},profileComplete:!admin&&!staff,profile:admin||staff?null:{fullName:'Fictional Resident',supportingDocuments:[]}};
      else if(path.endsWith('/admin/staff')&&request.method==='POST'){const input=JSON.parse(request.postData);staffAccounts.push({id:'added-staff',username:input.username,email:input.email,active:1,createdAt:new Date().toISOString()});data={id:'added-staff'};}
      else if(path.endsWith('/admin/staff'))data={items:staffAccounts,total:staffAccounts.length,page:1,pageSize:20};
      else if(path.endsWith('/admin/staff/added-staff/access')){staffAccounts[0].active=JSON.parse(request.postData).active?1:0;data={};}
      else if(path.endsWith('/admin/staff/added-staff/password'))data={};
      else if(path.endsWith('/auth/csrf'))data={token:'test-csrf'};
      else if(path.endsWith('/fulfillment'))data={record:null,proposedIssueDate:'2026-11-22'};
      else if(path.endsWith('/email-notifications'))data={items:[]};
      else if(path.endsWith('/admin/settings'))data={releaseSchedule:'Fictional pickup hours',claimWindowDays:7,version:1,limits:[]};
      else if(path.endsWith('/document-types'))data=catalog;
      else if(path.endsWith('/admin/requests/pending-counts'))data={items:req.status==='Pending'?[{documentId:'clearance',pending:1}]:[],totalPending:req.status==='Pending'?1:0};
      else if(path.endsWith('/admin/dashboard'))data={residents:{registeredResidents:1,completedProfiles:1},counts:{totalRequests:1,pendingRequests:1},recent:[req],mostRequested:[{documentName:'Barangay Clearance',total:1}]};
      else if(path.endsWith('/admin/residents/resident-demo'))data={account:{residentId:'resident-demo',username:'fictional_resident',registeredAt:new Date().toISOString(),email:'demo@example.com'},profile:{residentId:'resident-demo',fullName:'Fictional Sample Resident',firstName:'Fictional',middleName:'Sample',lastName:'Resident',address:{barangay:'San Jose'},supportingDocuments:[]},requests:page};
      else if(path.endsWith('/admin/residents'))data={...page,items:[{residentId:'resident-demo',fullName:'Fictional Resident',email:'demo@example.com',hasProfile:1,registeredAt:new Date().toISOString()}]};
      else if(path.endsWith('/admin/requests/request-demo/status')){Object.assign(req,JSON.parse(request.postData),{version:req.version+1});data=req;}
      else if(path.endsWith('/admin/requests/request-demo'))data=req;
      else if(path.endsWith('/admin/requests'))data=page;
      else if(path.endsWith('/admin/reports'))data={from:'2026-11-01',to:'2026-11-30',requests:[{period:'2026-11',total:1}],statusSummary:[{status:'Pending',total:1}],mostRequested:[{documentName:'Barangay Clearance',total:1}],released:[]};
      else if(path.endsWith('/requests/summary'))data={};else if(path.endsWith('/requests'))data={...page,items:[]};else if(path.endsWith('/notifications'))data=[];
      else{status=404;data={message:'Mock route not found'};}
      await send('Fetch.fulfillRequest',{requestId,responseCode:status,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify(data)).toString('base64')});
    });
    await send('Fetch.enable',{patterns:[{urlPattern:'*/api/*',requestStage:'Request'}]});
    const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
    const wait=async expression=>{for(let i=0;i<80;i++){if(await evaluate(expression))return;await pause(100);}throw Error('Timed out: '+expression);};
    const go=async(path,selector)=>{await send('Page.navigate',{url:baseUrl+path});await wait('!!document.querySelector('+JSON.stringify(selector)+')');};
    await go('/admin','.admin-metrics');
    assert.match(await evaluate('document.body.innerText'),/Registered Residents/);
    await go('/admin/residents','.admin-pagination');
    assert.match(await evaluate('document.body.innerText'),/Fictional Resident/);
    await evaluate("document.querySelector('a[href=\"/admin/residents/resident-demo\"]').click()");await wait("!!document.querySelector('.resident-details-panel')");
    assert.match(await evaluate('document.body.innerText'),/Supporting documents/);
    await go('/admin/requests','.admin-document-subnav');
    await wait("document.querySelector('.request-resident-name')?.innerText==='Fictional Sample Resident'");
    assert.equal(await evaluate("getComputedStyle(document.querySelector('.admin-request-table .badge')).color"),'rgb(129, 64, 7)');
    assert.ok(await evaluate("parseFloat(getComputedStyle(document.querySelector('.admin-request-table td')).fontSize)>=14"));
    req.requesterFullName='Fictional Sample Resident';
    await wait("document.querySelector('.admin-document-subnav').innerText.includes('1')");
    await evaluate("document.querySelector('.admin-document-subnav a[href=\"/admin/requests?type=clearance\"]').click()");
    await wait("location.search.includes('type=clearance')");
    assert.equal(await evaluate("document.querySelector('select[aria-label=\"Document type\"]').value"),'clearance');
    await go('/admin/requests/request-demo?section=review','.review-action');
    await wait("!!document.querySelector('.admin-sidebar nav>a .admin-pending-count')");
    await send('Page.reload');await pause(500);await wait("!!document.querySelector('.review-action')&&!!document.querySelector('.admin-sidebar nav>a .admin-pending-count')");
    await evaluate('document.querySelector(\'.review-action[data-status="Approved"] input\').click()');
    await evaluate("document.querySelector('.admin-review .primary').click()");await wait("!!document.querySelector('.review-confirmation')");
    await evaluate("document.querySelector('.admin-review .primary').click()");await wait("document.querySelector('.review-current .badge')?.textContent.includes('Approved')");
    await wait("!document.querySelector('.admin-sidebar nav>a .admin-pending-count')");
    assert.equal(await evaluate("document.querySelector('#request-section-review').getAttribute('aria-selected')"),'true');
    await evaluate("document.querySelector('#request-section-submitted').click()");await wait("!document.querySelector('#request-panel-submitted').hidden");assert.equal(await evaluate("document.querySelector('#request-panel-review').hidden"),true);assert.equal(await evaluate("document.querySelector('#request-panel-submitted').contains(document.querySelector('.certificate-print-entry'))"),true);
    await evaluate("document.querySelector('#request-section-history').click()");await wait("!document.querySelector('#request-panel-history').hidden");
    assert.equal(await evaluate("document.querySelectorAll('.admin-request-tabs [role=tab]').length"),3);assert.equal(await evaluate("document.querySelector('.admin-request-section-footer button:last-child').disabled"),true);
    await evaluate("document.querySelector('#request-section-review').click()");await wait("!document.querySelector('#request-panel-review').hidden");
    await evaluate("(()=>{const e=document.querySelector('#staff-remarks');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'Fictional unsaved draft');e.dispatchEvent(new Event('input',{bubbles:true}));})()");await evaluate("document.querySelector('#request-section-submitted').click()");await evaluate("document.querySelector('#request-section-review').click()");assert.equal(await evaluate("document.querySelector('#staff-remarks').value"),'Fictional unsaved draft');

    await go('/admin/staff','.admin-staff-page');await wait("document.body.innerText.includes('No staff accounts found')");
    await evaluate("document.querySelector('.admin-staff-page .admin-heading button').click()");
    for(const [name,value] of Object.entries({username:'fictional_new_staff',email:'new-staff@example.invalid',password:'FictionalOnly!2026',confirm:'FictionalOnly!2026'}))await evaluate(`(()=>{const e=document.querySelector('#staff-${name}');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await evaluate("document.querySelector('.staff-account-editor form').requestSubmit()");await wait("document.querySelector('.admin-staff-page tbody')?.innerText.includes('fictional_new_staff')");
    await wait("!!document.querySelector('.staff-credentials-notice')");
    await evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.fixtureCopiedCredentials=text;}}});document.querySelector('.staff-credentials-actions button').click()");
    await wait("document.querySelector('.staff-credentials-actions')?.innerText.includes('Copied!')");
    assert.match(await evaluate('window.fixtureCopiedCredentials'),/Username: fictional_new_staff/);assert.match(await evaluate('window.fixtureCopiedCredentials'),/Password: FictionalOnly!2026/);
    assert.equal(await evaluate("document.body.innerText.includes('Password: FictionalOnly!2026')"),false);
    await evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('Fictional clipboard denial');}}});document.querySelector('.staff-credentials-actions button').click()");
    await wait("!!document.querySelector('#staff-credentials-copy')");assert.match(await evaluate("document.querySelector('#staff-credentials-copy').value"),/Password: FictionalOnly!2026/);
    await evaluate("document.querySelector('.staff-credentials-dismiss').click()");assert.equal(await evaluate("!!document.querySelector('.staff-credentials-notice')"),false);
    await evaluate("document.querySelector('.staff-row-actions button:last-child').click()");await evaluate("document.querySelector('.staff-account-editor form').requestSubmit()");await wait("document.querySelector('.admin-staff-page tbody')?.innerText.includes('Disabled')");
    for(const path of ['/admin','/admin/residents','/admin/requests','/admin/requests/request-demo','/admin/residents/resident-demo','/admin/reports','/admin/staff']){
      await go(path,'.admin-heading');
      for(const width of [320,390,768,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});await pause(60);assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Overflow '+path+' at '+width);}
    }
    admin=false;staff=true;await go('/admin','.admin-metrics');assert.equal(await evaluate("!!document.querySelector('a[href=\"/admin/staff\"]')"),false);
    await go('/admin/staff','.admin-metrics');assert.equal(await evaluate("!!document.querySelector('.admin-staff-page')"),false);
    await go('/login','.admin-metrics');
    staff=false;await send('Page.navigate',{url:baseUrl+'/admin'});await wait("document.body.innerText.includes('Admin access required')");assert.equal(await evaluate("!!document.querySelector('.admin-shell')"),false);
    console.log('PASS: Admin dashboard, resident list/details, request review/update, reports, staff creation/disable, Staff login routing and account-management denial, resident route denial, and no page overflow at 320/390/768/1280px (explicit API mock).');
    await send('Browser.close');
  }finally{socket?.close();child.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
