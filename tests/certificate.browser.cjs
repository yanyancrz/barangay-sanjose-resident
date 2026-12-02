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
  const port = 9245;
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

    let admin=true;let fulfillment=null;const issueDate=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
    const isResidency=process.env.CERTIFICATE_KIND==='residency';
    const isParagraph=process.env.CERTIFICATE_KIND==='cohabitation-paragraph';
    const isClearance=process.env.CERTIFICATE_KIND==='clearance';
    const isIndigency=process.env.CERTIFICATE_KIND==='indigency';
    const isCertification=process.env.CERTIFICATE_KIND==='barangay-certification';
    const documentId=isResidency?'residency':isCertification?'barangay-certification':isIndigency?'indigency':isClearance?'clearance':'cohabitation';
    const documentName=isResidency?'Certificate of Residency':isCertification?'Barangay Certification':isIndigency?'Certificate of Indigency':isClearance?'Barangay Clearance':'Certificate of Cohabitation';
    const catalog=require('../../backend/Data/document-types.json');
    const req={id:'request-demo',residentId:'resident-demo',requesterUsername:'fictional_resident',documentId,documentName,referenceNumber:'REQ-DEMO',status:'Ready to Print',version:1,submittedAt:new Date().toISOString(),values:{beneficiaryName:'Fictional Certified Resident',requesterName:'Fictional Processor',office:'Fictional Receiving Office',fullName:'Fictional Partner One',birthdate:'2000-05-15',birthplace:isResidency?'':'Fictional Birthplace',yearsOfResidency:'16',partnerName:'Fictional Partner Two',address:'123 Sample Street, Barangay San Jose',purpose:'COHABITATION (SINCE 2020 UP TO PRESENT)'},formSnapshot:catalog.find(d=>d.id===documentId),supportingDocuments:[],additionalDocuments:[],history:[]};
    const page={items:[req],total:1,page:1,pageSize:20};
    socket.addEventListener('message',async event=>{const message=JSON.parse(event.data);if(message.method!=='Fetch.requestPaused')return;const {requestId,request}=message.params;const path=new URL(request.url).pathname;let data={},status=200;
      if(path.endsWith('/auth/me')||path.endsWith('/auth/login'))data={account:{id:admin?'staff-demo':'resident-demo',username:admin?'fictional_staff':'fictional_resident',email:'demo@example.com',roles:[admin?'Admin':'Resident']},profileComplete:!admin,profile:admin?null:{fullName:'Fictional Resident',supportingDocuments:[]}};
      else if(path.endsWith('/auth/csrf'))data={token:'test-csrf'};
      else if(path.endsWith('/fulfillment'))data={record:fulfillment,proposedIssueDate:issueDate};
      else if(path.endsWith('/print-authorizations')){const input=JSON.parse(request.postData);assert.equal(input.issueDate,issueDate);assert.equal(input.fields.validityDays,'45');fulfillment={...fulfillment,authorizationId:'demo-print',version:(fulfillment?.version||1)+1};data={authorizationId:'demo-print',version:fulfillment.version};}
      else if(path.endsWith('/confirm-printed')){fulfillment={...fulfillment,authorizationId:null,printedAt:new Date().toISOString(),issueDate,version:fulfillment.version+1};data={};}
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
    const click=async selector=>{await evaluate('document.querySelector('+JSON.stringify(selector)+').click()');await pause(100);};
    const fill=async(id,value)=>evaluate('(()=>{const e=document.getElementById('+JSON.stringify(id)+');const proto=e.tagName===\'TEXTAREA\'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,\'value\').set.call(e,'+JSON.stringify(value)+');e.dispatchEvent(new Event(\'input\',{bubbles:true}));})()');
    await send('Page.navigate',{url:baseUrl+'/admin/requests/request-demo'});await wait("!!document.querySelector('.certificate-print-entry button')");assert.equal(await evaluate("!!document.querySelector('.claim-fulfillment-form')"),false);await click('.certificate-print-entry button');await wait("document.querySelector('iframe')?.contentDocument?.querySelector('.certificate')");
    assert.equal(await evaluate("document.querySelector('.certificate-preview-toolbar button').disabled"),true);
    if(documentId==='cohabitation')await evaluate(`(()=>{const e=document.getElementById('couple-type');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,'${isParagraph?'same-sex':'opposite-sex'}');e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    if(isParagraph){await evaluate("(()=>{const e=document.getElementById('cohabitation-layout');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,'paragraph');e.dispatchEvent(new Event('change',{bubbles:true}));})()");await wait("!!document.getElementById('print-cohabitationSince')");}
    await fill('print-captainName','Fictional Captain');
    if(!isClearance&&!isIndigency&&!isCertification&&!isParagraph&&!isResidency){await fill('print-partnerBirthdate','2001-06-20');await fill('print-secretaryName','Fictional Secretary');await fill('print-children','Fictional Child One | 5\nFictional Child Two | 3\nFictional Child Three | 2\nFictional Child Four | 1');}
    else if(isResidency){await fill('print-birthplace','Fictional Birthplace');await fill('print-residencySince','2010');await fill('print-secretaryName','Fictional Secretary');assert.equal(await evaluate("!!document.querySelector('#print-purpose')"),false);}
    else if(isParagraph){await fill('print-partnerAge','29');await fill('print-firstAge','25');await fill('print-cohabitationSince','2021');await fill('print-secretaryName','Fictional Secretary');assert.equal(await evaluate("!!document.querySelector('#print-children')"),false);}
    else if(isCertification){await fill('print-secretaryName','Fictional Secretary');await fill('print-purpose','BOARD EXAM');assert.equal(await evaluate("!!document.querySelector('#print-birthdate')"),false);}
    else if(isIndigency){await fill('print-secretaryName','Fictional Secretary');await fill('print-recipientPosition','Fictional officer');await fill('print-recipientOffice','Fictional organization');assert.equal(await evaluate("!!document.querySelector('#print-ctcNumber')"),false);}
    else assert.equal(await evaluate("!!document.querySelector('#print-partnerBirthdate')"),false);
    await click('.certificate-editor-fields .consent input');await wait("!document.querySelector('.certificate-preview-toolbar button').disabled");
    const box=await evaluate("(()=>{const p=document.querySelector('iframe').contentDocument.querySelector('.certificate');return {width:p.getBoundingClientRect().width,height:p.getBoundingClientRect().height,text:p.innerText};})()");
    assert.equal(box.width,816);assert.equal(box.height,1056);assert.match(box.text,isIndigency?/Fictional Certified Resident/:/Fictional Partner One/);if(isIndigency){assert.doesNotMatch(box.text,/Fictional Processor/);assert.match(box.text,/Noted by/);assert.match(box.text,/Forty-five/);}assert.doesNotMatch(box.text,/DRAFT/);if(isResidency){assert.match(box.text,/RESIDENCY VERIFICATION \(SINCE 2010 UP TO PRESENT\)/);assert.match(box.text,/Issued by:/);assert.doesNotMatch(box.text,/GOOD MORAL CHARACTER/);}if(isParagraph){assert.match(box.text,/since 2021 up to present/);assert.doesNotMatch(box.text,/Thumb mark|Name of Children/);}if(isCertification){assert.match(box.text,/GOOD MORAL CHARACTER/);assert.match(box.text,/BOARD EXAM/);assert.match(box.text,/Noted by/);}
    for(const width of [320,390,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Editor page overflow at '+width);}
    await evaluate("window.__printCalls=0;document.querySelector('iframe').contentWindow.print=()=>{window.__printCalls++};");
    await click('.certificate-preview-toolbar button');await wait('window.__printCalls===1');
    assert.equal(!!fulfillment.printedAt,false,'Opening print dialog must not mark it printed');await evaluate("Array.from(document.querySelectorAll('.certificate-preview-column button')).find(b=>b.textContent.includes('Confirm actual printout')).click()");await wait("!!document.querySelector('.certificate-print-entry').textContent.includes('Print confirmed')");assert.equal(!!fulfillment.printedAt,true);
    req.version=2;await click('.certificate-preview-toolbar button');await wait("document.querySelector('.certificate-preview-column [role=alert]')?.innerText.includes('request changed')");assert.equal(await evaluate('window.__printCalls'),1);
    const approved=await evaluate("document.querySelector('iframe').contentDocument.documentElement.outerHTML");
    await send('Page.navigate',{url:'data:text/html;charset=utf-8,'+encodeURIComponent(approved)});await wait("!!document.querySelector('.certificate')");
    const pdf=await send('Page.printToPDF',{preferCSSPageSize:true,displayHeaderFooter:false,printBackground:true});const bytes=Buffer.from(pdf.data,'base64');const raw=bytes.toString('latin1');assert.match(raw,/MediaBox[^\[]*\[0 0 612 792\]/);assert.equal((raw.match(/\/Type \/Page\b/g)||[]).length,1,'Certificate did not fit one short page');
    console.log('PASS: '+documentName+' Admin editor, required-field/review gate, stale-request denial, empty signatures, responsive editor, and a one-page 8.5 x 11 inch PDF.');
    await send('Browser.close');
  }finally{socket?.close();child.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
