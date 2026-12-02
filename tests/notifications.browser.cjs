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
  const port = 9252;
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

    const catalog=require('../../backend/Data/document-types.json');
    const notes=Array.from({length:25},(_,i)=>({id:'note-'+i,requestId:'request-fixture',message:i===0?'Your Barangay Clearance is ready to pick up. Bring PHP 75.00.':'Your document request is now Approved. Fictional update '+i,createdAt:new Date(Date.now()-i*60000).toISOString(),readAt:null,documentName:'Barangay Clearance',referenceNumber:'REQ-FICTIONAL',requestStatus:i===0?'Ready for Release':'Approved'}));
    const visible=()=>notes.filter(row=>!row.cleared),counts=()=>({total:visible().length,unreadCount:visible().filter(row=>!row.readAt).length});
    socket.addEventListener('message',async event=>{const m=JSON.parse(event.data);if(m.method!=='Fetch.requestPaused')return;const {requestId,request}=m.params,url=new URL(request.url),path=url.pathname;let data={},status=200;
      if(path.endsWith('/auth/me'))data={account:{id:'resident-fixture',username:'fictional',email:'fixture@example.invalid',roles:['Resident']},profileComplete:true,profile:{fullName:'Fictional Resident',address:{barangay:'San Jose'}}};
      else if(path.endsWith('/auth/csrf'))data={token:'fixture-token'};
      else if(path.endsWith('/document-types'))data=catalog;
      else if(path.endsWith('/requests/summary'))data={};
      else if(path.endsWith('/requests'))data={items:[],total:0,page:1,pageSize:20};
      else if(path.endsWith('/notifications')){const offset=Number(url.searchParams.get('cursor')||0),rows=visible();data=process.env.NOTIFICATION_LEGACY==='1'?rows:{items:rows.slice(offset,offset+10),...counts(),hasMore:rows.length>offset+10,nextCursor:rows.length>offset+10?String(offset+10):null};}
      else if(path.endsWith('/notifications/read-all')){notes.forEach(row=>{if(!row.cleared)row.readAt=new Date().toISOString();});data=counts();}
      else if(path.endsWith('/notifications/clear')){notes.forEach(row=>row.cleared=true);data=counts();}
      else if(/\/notifications\/note-\d+\/(read|clear)$/.test(path)){const parts=path.split('/'),note=notes.find(row=>row.id===parts.at(-2));if(parts.at(-1)==='read')note.readAt=new Date().toISOString();else note.cleared=true;data=counts();}
      else{status=404;data={message:'Unknown notification fixture route'};}
      await send('Fetch.fulfillRequest',{requestId,responseCode:status,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify(data)).toString('base64')});
    });
    await send('Fetch.enable',{patterns:[{urlPattern:'*/api/*',requestStage:'Request'}]});
    const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
    const wait=async expression=>{for(let i=0;i<90;i++){if(await evaluate(expression))return;await pause(100);}throw Error('Timed out: '+expression);};
    const click=async selector=>{await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);await pause(100);};
    await send('Page.navigate',{url:baseUrl+'/requests'});await wait("document.querySelector('.resident-unread-badge')?.textContent==='25'");assert.match(await evaluate("document.querySelector('.release-notification-alert').textContent"),/ready to pick up/);
    await click('.resident-notification-bell');await wait("document.querySelectorAll('.resident-notification-item').length===10");assert.equal(await evaluate("!!document.querySelector('.release-notification-alert')"),false);assert.match(await evaluate("document.querySelector('.resident-notification-footer').textContent"),/Showing 10 of 25/);
    await click('[aria-label="Mark notification note-1 as read"]');await wait("document.querySelector('.resident-unread-badge').textContent==='24'");await click('.resident-notification-footer button');await wait("document.querySelectorAll('.resident-notification-item').length===20");await click('.resident-notification-footer button');await wait("document.querySelectorAll('.resident-notification-item').length===25");assert.equal(await evaluate("!!document.querySelector('.resident-notification-footer button')"),false);
    await click('.resident-notification-toolbar button:first-child');await wait("document.querySelectorAll('.resident-notification-item.unread').length===0");assert.equal(counts().unreadCount,0);assert.equal(await evaluate("!!document.querySelector('.resident-unread-badge')"),false);
    await click('[aria-label="Clear notification note-0"]');await wait("document.querySelectorAll('.resident-notification-item').length===24");assert.equal(notes.length,25);
    for(const width of [320,390,768,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});const size=await evaluate("(()=>{const r=document.querySelector('.resident-notification-panel').getBoundingClientRect();return {left:r.left,right:r.right,width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth};})()");assert.equal(size.overflow,false);assert.ok(size.left>=0&&size.right<=size.width,'Notification panel exceeds viewport at '+width);}
    await click('.resident-notification-toolbar button:nth-child(2)');await wait("document.querySelector('.resident-notification-empty')?.textContent.includes('No notifications')");assert.equal(counts().total,0);assert.equal(notes.length,25);
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape'});await wait("!document.querySelector('.resident-notification-panel')");
    console.log('PASS: resident notification alert/panel, first 10 and load-more pages, unread count, individual/all read and clear, retained mock records, Escape dismissal and mobile/desktop panel bounds (explicit API mock).');
    await send('Browser.close');
  }finally{socket?.close();child.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});

