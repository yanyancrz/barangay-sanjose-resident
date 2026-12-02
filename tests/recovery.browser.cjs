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
  const baseUrl = process.env.PORTAL_URL || 'http://127.0.0.1:5176';
  const port = 9244;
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

    let completed=0;
    const challenge={verificationId:'fixture-reset',expiresAt:new Date(Date.now()+600000).toISOString(),resendAvailableAt:new Date(Date.now()+60000).toISOString(),message:'If an account uses this email, a password reset code will be sent.'};
    socket.addEventListener('message',async event=>{const message=JSON.parse(event.data);if(message.method!=='Fetch.requestPaused')return;const {requestId,request}=message.params;const path=new URL(request.url).pathname;let status=200,data={};
      if(path.endsWith('/auth/me'))status=401;
      else if(path.endsWith('/auth/csrf'))data={token:'fixture-csrf'};
      else if(path.endsWith('/password-reset/request')){status=202;data=challenge;}
      else if(path.endsWith('/password-reset/verify')){if(JSON.parse(request.postData).code!=='123456'){status=400;data={message:'The verification code is incorrect.'};}else data={resetToken:'fictional-token',expiresAt:new Date(Date.now()+300000).toISOString()};}
      else if(path.endsWith('/password-reset/complete')){const payload=JSON.parse(request.postData);assert.equal(payload.resetToken,'fictional-token');assert.equal(payload.newPassword,'RecoveryFixture!2026');completed++;data={message:'Password updated.'};}
      else{status=404;data={message:'Unknown mock endpoint'};}
      await send('Fetch.fulfillRequest',{requestId,responseCode:status,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify(data)).toString('base64')});
    });
    await send('Fetch.enable',{patterns:[{urlPattern:'*/api/*',requestStage:'Request'}]});
    const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
    const wait=async expression=>{for(let i=0;i<80;i++){if(await evaluate(expression))return;await pause(100);}throw Error('Timed out: '+expression);};
    const click=async selector=>{await evaluate('document.querySelector('+JSON.stringify(selector)+').click()');await pause(100);};
    const fill=async(id,value)=>evaluate('(()=>{const e=document.getElementById('+JSON.stringify(id)+');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,\'value\').set.call(e,'+JSON.stringify(value)+');e.dispatchEvent(new Event(\'input\',{bubbles:true}));})()');
    async function responsive(){for(const width of [320,390,768,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<768});assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Recovery overflow at '+width);}}
    await send('Page.navigate',{url:baseUrl+'/login'});await wait("!!document.querySelector('.auth-forgot-row a')");await click('.auth-forgot-row a');await wait("!!document.querySelector('#recovery-email')");await responsive();
    assert.equal(await evaluate("!!document.querySelector('#recovery-password')"),false);
    await fill('recovery-email','fictional@example.invalid');await click('.auth-submit');await wait("!!document.querySelector('#recovery-code')");await responsive();
    assert.equal(await evaluate("document.querySelector('.auth-otp-resend button').disabled"),true);
    await fill('recovery-code','000000');await click('.auth-submit');await wait("!!document.querySelector('[role=alert]')");assert.equal(await evaluate("!!document.querySelector('#recovery-password')"),false);
    await fill('recovery-code','123456');await click('.auth-submit');await wait("!!document.querySelector('#recovery-password')");await responsive();
    await fill('recovery-password','RecoveryFixture!2026');await fill('recovery-confirm','WrongFixture!2026');await click('.auth-submit');assert.equal(completed,0);assert.match(await evaluate('document.body.innerText'),/do not match/);
    await fill('recovery-confirm','RecoveryFixture!2026');await click('.auth-submit');await wait("document.body.innerText.includes('Password reset!')");assert.equal(completed,1);assert.equal(await evaluate('localStorage.length+sessionStorage.length'),0);
    await click('.auth-card>a.auth-submit');await wait("!!document.querySelector('#auth-login')");
    console.log('PASS: Forgot Password link, email/OTP/password steps, incorrect OTP denial, resend cooldown, password confirmation, no browser storage, login return, and responsive 320/390/768/1280px (explicit API mock).');
    await send('Browser.close');
  }finally{socket?.close();child.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
