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
  const port = 9253;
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

    const catalog=require('../../backend/Data/document-types.json');let signedIn=true;
    const request={id:'request-fixture',documentId:'clearance',documentName:'Barangay Clearance',referenceNumber:'REQ-FICTIONAL',status:'Pending',submittedAt:new Date().toISOString(),version:1,values:{fullName:'Fictional Resident'},history:[],formSnapshot:catalog[0],supportingDocuments:[],additionalDocuments:[]};
    socket.addEventListener('message',async event=>{const m=JSON.parse(event.data);if(m.method!=='Fetch.requestPaused')return;const {requestId,request:network}=m.params,path=new URL(network.url).pathname;let data={},status=200;
      if(path.endsWith('/auth/me')){if(!signedIn){status=401;data={message:'Signed out'};}else data={account:{id:'resident-fixture',username:'fictional',email:'fixture@example.invalid',roles:['Resident']},profileComplete:true,profile:{fullName:'Fictional Resident',firstName:'Fictional',lastName:'Resident',birthdate:'2000-01-01',contactNumber:'09123456789',address:{houseNumber:'123',street:'Sample Street',barangay:'San Jose',municipality:'Rodriguez',province:'Rizal'},supportingDocuments:[]}};}
      else if(path.endsWith('/document-types'))data=catalog;
      else if(path.endsWith('/requests/summary'))data={totalRequests:1,inProgress:1};
      else if(path.endsWith('/requests/request-fixture'))data=request;
      else if(path.endsWith('/requests'))data={items:[request],total:1,page:1,pageSize:20};
      else if(path.endsWith('/notifications'))data={items:[],total:0,unreadCount:0,hasMore:false,nextCursor:null};
      else{status=404;data={message:'Unknown readability fixture route'};}
      await send('Fetch.fulfillRequest',{requestId,responseCode:status,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify(data)).toString('base64')});
    });
    await send('Fetch.enable',{patterns:[{urlPattern:'*/api/*',requestStage:'Request'}]});
    const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
    const wait=async expression=>{for(let i=0;i<90;i++){if(await evaluate(expression))return;await pause(100);}throw Error('Timed out: '+expression);};
    for(const [path,selector] of [['/','.hero p'],['/documents','.catalog-grid .quick-document p'],['/documents/clearance','.field label'],['/requests','.table-document strong'],['/requests/request-fixture','.page-heading p'],['/profile','.page-heading p'],['/help','details p']]){
      await send('Page.navigate',{url:baseUrl+path});await wait(`!!document.querySelector(${JSON.stringify(selector)})`);
      for(const width of [320,390,768,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});await pause(100);assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Resident overflow '+path+' at '+width);}
      const style=await evaluate(`(()=>{const s=getComputedStyle(document.querySelector(${JSON.stringify(selector)}));return {size:parseFloat(s.fontSize),color:s.color,line:parseFloat(s.lineHeight)};})()`);assert.ok(style.size>=14,'Text remains too small at '+path);assert.ok(style.line>=style.size*1.4,'Line spacing too tight at '+path);assert.ok(Number(style.color.match(/\d+/)[0])<130,'Resident text remains too pale at '+path);
    }
    signedIn=false;for(const path of ['/login','/signup','/forgot-password']){await send('Page.navigate',{url:baseUrl+path});await wait("!!document.querySelector('.resident-auth')");for(const width of [320,390,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Auth overflow '+path+' at '+width);}assert.ok(await evaluate("parseFloat(getComputedStyle(document.querySelector('.auth-card>p')).fontSize)>=16"));}
    console.log('PASS: larger resident text/line spacing across dashboard, catalog, forms, requests, profile/help and resident auth, with no page overflow at mobile/tablet/desktop widths (explicit API mock).');
    await send('Browser.close');
  }finally{socket?.close();child.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});

