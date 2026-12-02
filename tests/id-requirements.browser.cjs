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
  const port = 9248;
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

    const catalog=require('../../backend/Data/document-types.json');let posts=0;
    socket.addEventListener('message',async event=>{const m=JSON.parse(event.data);if(m.method!=='Fetch.requestPaused')return;const {requestId,request}=m.params,path=new URL(request.url).pathname;let data={},status=200;
      if(path.endsWith('/auth/me'))data={account:{id:'fictional-resident',username:'fictional',email:'fictional@example.invalid',roles:['Resident']},profileComplete:true,profile:{fullName:'Fictional Resident',birthdate:'2000-01-01',birthplace:'Fictional Place',contactNumber:'09123456789',address:{houseNumber:'123',street:'Sample Street',barangay:'San Jose',municipality:'Rodriguez',province:'Rizal'}}};
      else if(path.endsWith('/auth/csrf'))data={token:'fixture-token'};
      else if(path.endsWith('/document-types'))data=catalog;
      else if(path.endsWith('/requests/summary'))data={};
      else if(path.endsWith('/notifications'))data=[];
      else if(path.endsWith('/requests')&&request.method==='GET')data={items:[],total:0,page:1,pageSize:20};
      else if(path.endsWith('/requests')&&request.method==='POST'){posts++;status=400;data={message:'Mock submission inspected; no data was saved.'};assert.match(request.headers['Content-Type']||request.headers['content-type'],/multipart\/form-data/);}
      else{status=404;data={message:'Unknown mock route'};}
      await send('Fetch.fulfillRequest',{requestId,responseCode:status,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify(data)).toString('base64')});
    });
    await send('Fetch.enable',{patterns:[{urlPattern:'*/api/*',requestStage:'Request'}]});
    const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
    const wait=async expression=>{for(let i=0;i<90;i++){if(await evaluate(expression))return;await pause(100);}throw Error('Timed out: '+expression);};
    const click=async selector=>{await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);await pause(100);};
    const fill=async(id,value)=>evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)});Object.getOwnPropertyDescriptor(e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));})()`);
    for(const type of ['id-new','id-renewal']){
      await send('Page.navigate',{url:baseUrl+'/documents/'+type});await wait("document.querySelectorAll('.registration-upload').length===5");
      await fill('emergencyName','Fictional Emergency');await fill('emergencyPhone','09123456789');if(type==='id-renewal')await fill('renewalReason','Expired');
      await click('.form-actions .primary');await wait("document.body.innerText.includes('Upload the required Barangay ID')");assert.equal(posts,0);
      const file=async(content,name,mime,slot=0)=>{await evaluate(`(()=>{const input=document.querySelectorAll('input[type=file]')[${slot}],transfer=new DataTransfer();transfer.items.add(new File([${mime==='image/png'?`Uint8Array.from(atob(${JSON.stringify(content)}),c=>c.charCodeAt(0))`:JSON.stringify(content)}],${JSON.stringify(name)},{type:${JSON.stringify(mime)}}));input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()`);await pause(200);};
      await file('<svg/>','bad.svg','image/svg+xml');assert.match(await evaluate('document.body.innerText'),/Select a JPG/);
      await file('%PDF-1.4\nFICTIONAL DOCUMENT ONLY\n%%EOF','fictional-photo.pdf','application/pdf');assert.match(await evaluate('document.body.innerText'),/PDF is not accepted/);
      await file('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=','fictional-photo.png','image/png');await wait("!!document.querySelector('.registration-selected-file')");await click('.form-actions .primary');assert.equal(await evaluate("!!document.querySelector('.review-grid')"),false,'Photo alone must not replace residency proof');
      await file('%PDF-1.4\nFICTIONAL DOCUMENT ONLY\n%%EOF','fictional-voters.pdf','application/pdf',1);await wait("document.querySelectorAll('.registration-selected-file').length===2");
      for(const width of [320,390,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);}
      await click('.form-actions .primary');await wait("document.querySelector('.review-grid')?.textContent.includes('Barangay ID')");assert.match(await evaluate('document.body.innerText'),/fictional-voters.pdf/);assert.match(await evaluate('document.body.innerText'),/fictional-photo.png/);
      await click('.consent input');await click('.form-actions .primary');await wait("document.body.innerText.includes('Mock submission inspected')");assert.equal(posts,1);posts=0;
    }
    console.log('PASS: ID new/renewal upload requirement, rejected file type, PDF selection/review, multipart submission, and mobile/desktop widths (explicit API mock).');
    await send('Browser.close');
  }finally{socket?.close();child.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});

