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
  const port = 9251;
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
    socket.addEventListener('message',async event=>{const m=JSON.parse(event.data);if(m.method!=='Fetch.requestPaused')return;const {requestId,request}=m.params,url=new URL(request.url),path=url.pathname;let data={},status=200;
      if(path.endsWith('/auth/me'))data={account:{id:'staff-fixture',username:'fictional_staff',email:'fixture@example.invalid',roles:['Admin']},profileComplete:false};
      else if(path.endsWith('/document-types'))data=catalog;
      else if(path.endsWith('/pending-counts'))data={items:[],totalPending:0};
      else if(path.endsWith('/reports'))data={period:url.searchParams.get('period'),from:url.searchParams.get('from'),to:url.searchParams.get('to'),requests:[{period:'2026-11',total:3}],statusSummary:[{status:'Approved',total:2}],mostRequested:[{documentName:'Barangay Clearance & Residency',total:3}],released:[{referenceNumber:'REQ-FICTIONAL',documentName:'Barangay Clearance',releasedAt:'2026-11-20T12:00:00Z'}]};
      else{status=404;data={message:'Unknown fixture route'};}
      await send('Fetch.fulfillRequest',{requestId,responseCode:status,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify(data)).toString('base64')});
    });
    await send('Fetch.enable',{patterns:[{urlPattern:'*/api/*',requestStage:'Request'}]});
    const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
    const wait=async expression=>{for(let i=0;i<90;i++){if(await evaluate(expression))return;await pause(100);}throw Error('Timed out: '+expression);};
    const fill=async(id,value)=>{await evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)});Object.getOwnPropertyDescriptor(e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));})()`);await pause(150);};
    await send('Page.navigate',{url:baseUrl+'/admin/reports'});await wait("!!document.getElementById('report-export-format')");
    await fill('report-from','2026-11-01');await fill('report-to','2026-11-22');await fill('report-period','monthly');await wait("!!document.getElementById('report-export-format')");
    await evaluate(`(()=>{window.__blobs=new Map();const original=URL.createObjectURL.bind(URL);URL.createObjectURL=blob=>{const url=original(blob);window.__blobs.set(url,blob);return url;};const click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download){window.__file={name:this.download,url:this.href};return;}return click.call(this);};window.__pdfCalls=0;document.addEventListener('load',event=>{if(event.target.tagName==='IFRAME'){event.target.contentWindow.print=()=>{window.__pdfHtml=event.target.contentDocument.documentElement.outerHTML;window.__pdfCalls++;};}},true);})()`);
    for(const extension of ['xlsx','docx']){
      await fill('report-export-format',extension);await evaluate("document.querySelector('.report-export button').click()");await wait(`window.__file?.name.endsWith('.${extension}')`);
      const result=await evaluate("(async()=>{const blob=window.__blobs.get(window.__file.url);return {name:window.__file.name,magic:Array.from(new Uint8Array(await blob.slice(0,4).arrayBuffer())),size:blob.size};})()");
      assert.equal(result.name,`kabarangay-report-monthly-2026-11-01-to-2026-11-22.${extension}`);assert.deepEqual(result.magic,[80,75,3,4]);assert.ok(result.size>1000);
    }
    await fill('report-export-format','pdf');await evaluate("document.querySelector('.report-export button').click()");await wait('window.__pdfCalls===1');const html=await evaluate('window.__pdfHtml');assert.match(html,/2026-11-01 to 2026-11-22/);assert.match(html,/REQ-FICTIONAL/);assert.match(html,/Barangay Clearance &amp; Residency/);
    for(const width of [320,390,768,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Report export overflow at '+width);}
    await send('Page.navigate',{url:'data:text/html;charset=utf-8,'+encodeURIComponent(html)});await wait("!!document.querySelector('table')");const pdf=await send('Page.printToPDF',{preferCSSPageSize:true,displayHeaderFooter:false,printBackground:true});const bytes=Buffer.from(pdf.data,'base64');assert.match(bytes.toString('latin1'),/MediaBox[^\[]*\[0 0 612 792\]/);assert.ok(bytes.length>1000);
    console.log('PASS: report format dropdown, real XLSX/DOCX downloads, active filter filenames, PDF print/export layout, and responsive 320/390/768/1280px controls (explicit API mock).');
    await send('Browser.close');
  }finally{socket?.close();child.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});

