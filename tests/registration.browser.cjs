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
  const baseUrl = process.env.PORTAL_URL || 'http://127.0.0.1:5173';
  const port = 9242;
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
    // Simulated API contract isolates UI routing/validation from server availability.
    let signedIn = false, profile = null; let createdAccount = false;
    const account = { id: 'browser-test-resident', username: 'demo_resident', email: 'demo@example.com' };
    socket.addEventListener('message', async event => {
      const message = JSON.parse(event.data); if (message.method !== 'Fetch.requestPaused') return;
      const { requestId, request } = message.params; const path = new URL(request.url).pathname;
      let status = 200, data;
      if (path.endsWith('/auth/csrf')) data = { token: 'browser-test-csrf' };
      else if (path.endsWith('/document-types')) data = require('../src/data/documentTypes.js').documentTypes;
      else if (path.endsWith('/requests/summary')) data = {totalRequests:0,inProgress:0,readyForPickup:0,released:0};
      else if (path.endsWith('/requests')) data = {items:[],total:0,page:1,pageSize:20};
      else if (path.endsWith('/notifications')) data = [];
      else if (path.endsWith('/auth/me')) { status = signedIn ? 200 : 401; data = signedIn ? { account, profileComplete: !!profile, profile } : {}; }
      else if (path.endsWith('/auth/signup')) { data = { verificationId: 'browser-signup-challenge', expiresAt: new Date(Date.now()+600000).toISOString(), resendAvailableAt: new Date(Date.now()+60000).toISOString(), requiresEmailVerification: true }; status = 202; }
      else if (path.endsWith('/auth/signup/verify')) { const body = JSON.parse(request.postData || '{}'); if (body.code !== '123456') { status = 400; data = { message: 'The verification code is incorrect.' }; } else { createdAccount = true; data = { message: 'Email verified and account created.' }; status = 201; } }
      else if (path.endsWith('/auth/signup/resend')) { data = { verificationId: 'browser-signup-challenge', expiresAt: new Date(Date.now()+600000).toISOString(), resendAvailableAt: new Date(Date.now()+60000).toISOString() }; }
      else if (path.endsWith('/auth/signup/cancel')) { data = {}; }
      else if (path.endsWith('/auth/login')) {
        const body = JSON.parse(request.postData || '{}');
        if (!createdAccount || body.password !== 'SamplePassword!2026') { status = 401; data = { message: 'Invalid login details.' }; }
        else { signedIn = true; data = { account, profileComplete: !!profile, profile }; }
      }
      else if(path.endsWith('/residents/me/profile/update')) {const body=JSON.parse(request.postData);profile={...profile,...body.profile,fullName:[body.profile.firstName,body.profile.middleName,body.profile.lastName].join(' '),profileVersion:'updated-version'};data={profile};}
      else if(path.endsWith('/residents/me/account')){const body=JSON.parse(request.postData);account.username=body.username;data={passwordChanged:false};}
      else if (path.endsWith('/auth/logout')) { signedIn = false; data = {}; }
      else if (path.endsWith('/residents/me/profile') && signedIn) {
        profile = { ...account, residentId: account.id, profileVersion:'test-version', firstName: 'Edited Demo', middleName: 'Sample', lastName: 'Resident', fullName: 'Edited Demo Sample Resident', birthdate: '2000-05-15', sex: 'Female', contactNumber: '09123456789', email: account.email,
          address: { houseNumber: '123', street: 'Sample Street', subdivision: 'Demo Purok', barangay: 'San Jose', municipality: 'Rodriguez', province: 'Rizal' },
          supportingDocuments: [{ documentId: 'test-id', documentType: 'Valid ID', idType: 'Philippine National ID', fileName: 'demo-id.png', mimeType: 'image/png', uploadedAt: new Date().toISOString(), storageStatus: 'saved' }, { documentId: 'test-hoa', documentType: 'HOA Certification', fileName: 'demo-residency.pdf', mimeType: 'application/pdf', uploadedAt: new Date().toISOString(), storageStatus: 'saved' }],
          informationMatchingDeclaration: { confirmed: true, verificationStatus: 'self-declared' } };
        data = { profileComplete: true, profile };
      } else { status = 404; data = { message: 'Not found' }; }
      if(path.endsWith('/auth/login')||path.endsWith('/auth/logout')) await pause(450);
      await send('Fetch.fulfillRequest', { requestId, responseCode: status, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(data)).toString('base64') });
    });
    await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*', requestStage: 'Request' }] });
    const evaluate = async expression => {
      const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (response.exceptionDetails) throw Error(JSON.stringify(response.exceptionDetails));
      return response.result.value;
    };
    const waitFor = async expression => {
      for (let attempt = 0; attempt < 80; attempt++) { if (await evaluate(expression)) return; await pause(100); }
      throw Error(`Timed out: ${expression}`);
    };
    const click = async selector => { await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`); await pause(80); };
    const fill = async (name, value) => {
      await evaluate(`(()=>{const e=document.querySelector('[name="${name}"]');const proto=e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));})()`);
    };
    const next = () => click('.registration-actions .primary');
    const openRegistration = async () => {
      await send('Page.navigate', { url: `${baseUrl}/setup-profile` });
      await waitFor(`!!document.querySelector('[name="firstName"]')`);
    };
    const fillBasic = async () => {
      for (const [name, value] of Object.entries({ firstName: 'Demo', middleName: 'Sample', lastName: 'Resident', birthdate: '2000-05-15', sex: 'Female', contactNumber: '09123456789' })) await fill(name, value);
      await next();
      for (const [name, value] of Object.entries({ houseNumber: '123', street: 'Sample Street', subdivision: 'Demo Purok' })) await fill(name, value);
      await next();
      await waitFor(`!!document.querySelector('#id-type')`);
    };
    const selectFile = async (slot, kind) => {
      await evaluate(`(()=>{const input=document.querySelectorAll('input[type="file"]')[${slot}];const files=new DataTransfer();let file;
        if(${JSON.stringify(kind)}==='png'){const raw=atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=');file=new File([Uint8Array.from(raw,c=>c.charCodeAt(0))],'demo-id.png',{type:'image/png'});}
        else if(${JSON.stringify(kind)}==='pdf')file=new File(['%PDF-1.4\\nDEMO DOCUMENT ONLY\\n%%EOF'],'demo-residency.pdf',{type:'application/pdf'});
        else if(${JSON.stringify(kind)}==='large')file=new File([new Uint8Array(5*1024*1024+1)],'large.png',{type:'image/png'});
        else file=new File(['<svg/>'],'unsupported.svg',{type:'image/svg+xml'});
        files.items.add(file);input.files=files.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      await pause(150);
    };
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await send('Page.navigate', { url: baseUrl });
    await waitFor(`!!document.querySelector('#auth-login')`);
    assert.equal(await evaluate(`location.pathname`), '/login');
    await send('Emulation.setDeviceMetricsOverride',{width:1280,height:700,deviceScaleFactor:1,mobile:false});
    await pause(550);
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Desktop auth overflow');
    assert.equal(await evaluate("getComputedStyle(document.querySelector('.auth-story')).display!=='none'"),true);
    await fill('login','invalid_fixture');await fill('password','WrongPassword!2026');await click('.auth-submit');
    assert.equal(await evaluate("!!document.querySelector('.auth-activity-overlay')&&document.querySelector('.auth-submit').disabled"),true,'Login loading state missing');
    await waitFor("!!document.querySelector('.auth-error-box')&&!document.querySelector('.auth-activity-overlay')");
    assert.equal(await evaluate("document.querySelector('.auth-submit').disabled"),false,'Failed login left button disabled');
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    for(const width of [320,390,768]){
      await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Mobile login overflow');
    }
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await pause(600);
    if(process.env.CAPTURE_AUTH){const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});require('node:fs').writeFileSync('../backend/artifacts/mobile-login.png',Buffer.from(shot.data,'base64'));}
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    assert.equal(await evaluate("parseFloat(getComputedStyle(document.querySelector('.auth-card')).animationDuration)<0.001"),true,'Reduced-motion setting not respected');
    await send('Emulation.setEmulatedMedia',{features:[]});
    await click('.auth-switch a');
    await waitFor("!!document.querySelector('#auth-username')");
    for(const width of [320,390,768]){
      await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Mobile signup overflow');
    }
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await pause(600);
    if(process.env.CAPTURE_AUTH){const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});require('node:fs').writeFileSync('../backend/artifacts/mobile-signup.png',Buffer.from(shot.data,'base64'));}
    await fill('username', 'demo_resident'); await fill('email', 'demo@example.com'); await fill('password', 'SamplePassword!2026');
    assert.equal(await evaluate(`document.querySelectorAll('.auth-field').length`), 3);
    await click('.auth-submit'); await waitFor(`!!document.querySelector('#signup-otp')`);
    assert.equal(createdAccount, false);
    assert.equal(await evaluate(`document.querySelector('.auth-otp-resend button').disabled`), true);
    await fill('otp', '654321'); await click('.auth-otp-form .auth-submit');
    assert.match(await evaluate(`document.body.innerText`), /verification code is incorrect/);
    assert.equal(createdAccount, false);
    await fill('otp', '123456'); await click('.auth-otp-form .auth-submit');
    await waitFor(`location.pathname === '/login' && document.body.innerText.includes('Account created!')`);
    assert.equal(createdAccount, true);
    assert.equal(signedIn, false);
    assert.equal(await evaluate(`document.querySelector('#auth-login').value`), 'demo_resident');
    console.log('PASS: signup requires email OTP, rejects wrong codes, enforces resend cooldown, creates account only after verification (mock API)');
    await fill('password', 'SamplePassword!2026'); await click('.auth-submit');
    await waitFor(`location.pathname === '/setup-profile' && !!document.querySelector('[name="firstName"]')`);
    console.log('PASS: orange login/signup, three signup fields, login redirects incomplete profile to setup (mock API)');
    await openRegistration(); await next();
    assert.equal(await evaluate(`!!document.querySelector('.registration-error-summary')`), true);
    await fillBasic();
    assert.match(await evaluate(`document.querySelector('.registration-warning').innerText`), /Important: Make Sure Your Information Matches/);
    await click('input[name="document-option"][value="B"]');
    await evaluate(`(()=>{const e=document.querySelector('#id-type');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,'Philippine National ID');e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    await selectFile(0, 'large'); assert.match(await evaluate(`document.body.innerText`), /exceeds 5 MB/);
    await selectFile(0, 'unsupported'); assert.match(await evaluate(`document.body.innerText`), /Select a JPG/);
    await selectFile(0, 'png');
    await next(); assert.match(await evaluate(`document.body.innerText`), /Please select your HOA Certification file/);
    assert.match(await evaluate(`document.body.innerText`), /Please upload the back of your valid ID/);
    await selectFile(1, 'png'); await selectFile(2, 'png'); await selectFile(3, 'pdf'); await next();
    assert.match(await evaluate(`document.body.innerText`), /Please confirm the information matching declaration/);
    await click('input[aria-describedby="matching-error"]'); await next();
    await waitFor(`!!document.querySelector('.registration-review-grid')`);
    assert.match(await evaluate(`document.body.innerText`), /demo-id.png/);
    assert.match(await evaluate(`document.body.innerText`), /demo-residency.pdf/);
    assert.match(await evaluate(`document.body.innerText`), /Confirmed by resident/);
    await click('.resident-document-card .registration-button');
    assert.equal(await evaluate(`document.querySelector('dialog').open`), true);
    assert.equal(await evaluate(`document.querySelector('.resident-preview-image').src.startsWith('blob:')`), true);
    await click('dialog button');
    await click('.registration-review-heading button');
    await fill('firstName', 'Edited Demo'); await next(); await next(); await next();
    assert.match(await evaluate(`document.body.innerText`), /Please confirm the information matching declaration/);
    await click('input[aria-describedby="matching-error"]'); await next(); await next();
    await waitFor(`document.body.innerText.includes('Profile setup complete!')`);
    assert.match(await evaluate(`document.body.innerText`), /saved to your account/);
    assert.equal(await evaluate(`localStorage.length + sessionStorage.length`), 0);
    await click('.registration-success button');
    await waitFor(`!!document.querySelector('.hero')`);
    assert.match(await evaluate(`document.body.innerText`), /Magandang araw, Edited/);
    assert.equal(await evaluate(`document.querySelectorAll('.recent-panel tbody tr').length`), 0);
    await send('Page.navigate', { url: baseUrl }); await waitFor(`!!document.querySelector('.hero')`);
    assert.equal(await evaluate(`location.pathname`), '/');
    await click('.sidebar a[href="/profile"]'); await waitFor(`!!document.querySelector('.resident-details-panel')`);
    assert.match(await evaluate(`document.body.innerText`), /Saved privately/);
    assert.equal(await evaluate("!!document.querySelector('.profile-panel button.profile-logout')"),false);
    await click('.profile-tabs button:nth-child(2)');await fill('firstName','Updated Demo');
    await click('.profile-settings-form .consent input');await click('.profile-form-actions .primary');
    await waitFor("!!document.querySelector('.profile-saved')");
    assert.match(await evaluate('document.querySelector(".resident-details-panel").innerText'),/Updated Demo/);
    await click('.profile-tabs button:nth-child(3)');await fill('username','updated_demo');await fill('currentPassword','SamplePassword!2026');await click('.profile-form-actions .primary');
    await waitFor("document.body.innerText.includes('account username has been updated')");
    await click('.profile-tabs button:first-child');
    for(const width of [320,390,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<768});assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Profile overflow');}
    await click('.profile-session-actions button');
    assert.equal(await evaluate("!!document.querySelector('.auth-activity-overlay')&&document.querySelector('.profile-session-actions button').disabled"),true,'Logout loading state missing');
    await waitFor(`!!document.querySelector('#auth-login')`);
    await fill('login', 'demo_resident'); await fill('password', 'SamplePassword!2026'); await click('.auth-submit');
    await waitFor(`!!document.querySelector('.hero')`);
    assert.equal(await evaluate(`location.pathname`), '/');
    console.log('PASS: setup validation, file preview, declaration reset, saved profile view, logout, complete profile skips setup, session reload, no account mixing (mock API)');
    for (const width of [320, 390, 768, 1280]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
      assert.equal(await evaluate(`document.documentElement.scrollWidth <= innerWidth`), true);
    }
    console.log('PASS: registration has no horizontal overflow at 320, 390, 768, and 1280px');
    await send('Page.navigate', { url: `${baseUrl}/documents` });
    await waitFor(`!!document.querySelector('.documents-page')`);
    assert.equal(await evaluate(`location.pathname`), '/documents');
    console.log('PASS: authenticated account can reload protected pages (mock API)');
    await send('Browser.close');
  } finally { socket?.close(); child.kill(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
