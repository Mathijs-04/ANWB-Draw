// Dependencyvrije browsercontrole via Edge/Chromium DevTools Protocol (Node 22+).
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const delay = ms => new Promise(r => setTimeout(r, ms));
const browser = process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
fs.mkdirSync('.test-output', { recursive: true });
const child = spawn(browser, ['--headless=new', '--disable-gpu', '--disable-sync', '--disable-extensions', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=9222', '--user-data-dir=' + path.resolve('.test-output/browser-' + Date.now()), 'about:blank'], { windowsHide: true, stdio: process.env.ANWB_TEST_DEBUG ? 'inherit' : 'ignore' });
const errors = [];
async function connect(url) {
  const ws = new WebSocket(url); await new Promise((r,j) => { ws.onopen=r; ws.onerror=j; });
  let id=0; const pending = new Map();
  ws.onclose = () => { for (const p of pending.values()) p.reject(Error('Browserverbinding gesloten')); pending.clear(); };
  ws.onmessage = ({data}) => { const msg=JSON.parse(data); if (msg.id) { const p=pending.get(msg.id); pending.delete(msg.id); msg.error ? p.reject(Error(JSON.stringify(msg.error))) : p.resolve(msg.result); } else if(msg.method==='Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails); };
  return { ws, call(method, params={}) { return new Promise((resolve,reject) => { const timer=setTimeout(()=>reject(Error('Timeout: '+method)),15000); pending.set(++id,{resolve:r=>{clearTimeout(timer);resolve(r);},reject:e=>{clearTimeout(timer);reject(e);}}); ws.send(JSON.stringify({id,method,params})); }); } };
}
async function tab() {
  const target=await (await fetch('http://127.0.0.1:9222/json/new?about:blank',{method:'PUT'})).json();
  const c=await connect(target.webSocketDebuggerUrl);
  await c.call('Runtime.enable'); await c.call('Page.enable');
  c.eval=async expression => { const r=await c.call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true}); if(r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
  c.click=selector=>c.eval(`document.querySelector(${JSON.stringify(selector)}).click()`);
  c.nav=async url=>{ await c.call('Page.navigate',{url}); await delay(600); };
  return c;
}
async function run() {
  console.log('Browsercontrole gestart');
  for(let n=0;n<40;n++) { try { await fetch('http://127.0.0.1:9222/json/version'); break; } catch { await delay(200); } }
  let c=await tab();
  const snapshots=[];
  const snapshot=async()=> snapshots.push(await c.eval(`(()=>{const s=document.querySelector('.step:not([hidden])').cloneNode(true); const canvas=s.querySelector('canvas');if(canvas){const img=document.createElement('img');img.src=document.querySelector('canvas').toDataURL();img.style='position:absolute;inset:0;width:100%;height:100%;';canvas.replaceWith(img);}return document.querySelector('body > svg').outerHTML+document.querySelector('.topbar').outerHTML+s.outerHTML;})()`));
  const screen=await tab(); await screen.nav('http://127.0.0.1:5173/scherm/');
  await c.call('Page.bringToFront');
  const check=async label=>{ const x=await c.eval(`({step:document.body.dataset.step, width:innerWidth, scroll:document.documentElement.scrollWidth})`); assert.ok(x.scroll<=x.width, label+': overflow '+JSON.stringify(x)); };
  for(const width of [320,375,390,430]) {
    console.log('Controle '+width+'px');
    await c.call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
    await c.call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
    await c.nav('http://127.0.0.1:5173/teken/');
    await c.eval('sessionStorage.clear(); localStorage.clear()');
    await c.nav('http://127.0.0.1:5173/teken/');
    await check('start');
    if(width===430) await snapshot();
    await c.click('[data-start="nieuw"]'); await check('uitleg');
    await c.click('[data-step="uitleg"] [data-go]'); await check('vertel');
    await c.eval(`document.querySelector('#form-vertel').requestSubmit()`);
    assert.equal(await c.eval('document.activeElement.id'),'f-name');
    await c.eval(`for(const [id,value] of Object.entries({'f-name':'Sanne Mobiel','f-dept':'IT & Innovatie','f-msg':'Ik fiets graag. Wie gaat mee?'})){const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}));} document.querySelector('#form-vertel').requestSubmit()`);
    await check('teken');
    assert.equal(await c.eval('document.activeElement.id'),'h-teken');
    await c.click('#draw-done'); assert.equal(await c.eval('document.querySelector("#e-draw").hidden'),false);
    const r=await c.eval(`(()=>{const r=document.querySelector('canvas').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()`);
    const points=[[.15,.7],[.15,.4],[.4,.4],[.5,.2],[.7,.2],[.8,.4],[.9,.4],[.9,.7],[.15,.7]];
    for(let i=0;i<points.length;i++) await c.call('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:r.x+points[i][0]*r.w,y:r.y+points[i][1]*r.h,id:1}]});
    await c.call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal(await c.eval('window.scrollY'),0);
    const before=await c.eval('document.querySelector("canvas").toDataURL()');
    await c.call('Page.reload'); await delay(500);
    assert.equal(await c.eval('document.body.dataset.step'),'teken');
    assert.equal(await c.eval('document.querySelector("canvas").toDataURL()'),before);
    if(width===320) {
      await c.click('#t-eraser');
      await c.call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.w*.5,y:r.y+r.h*.7,id:1}]});
      await c.call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      assert.notEqual(await c.eval('document.querySelector("canvas").toDataURL()'),before);
      await c.click('#t-undo'); assert.equal(await c.eval('document.querySelector("canvas").toDataURL()'),before);
      await c.click('#t-eraser');
      await c.click('#t-clear'); assert.equal(await c.eval('document.querySelector("canvas").toDataURL()'),before);
      await c.click('#t-clear'); assert.equal(await c.eval('document.querySelector("#t-undo").disabled'),true);
      for(let i=0;i<points.length;i++) await c.call('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:r.x+points[i][0]*r.w,y:r.y+points[i][1]*r.h,id:1}]});
      await c.call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    await c.call('Emulation.setDeviceMetricsOverride',{width:844,height:width,deviceScaleFactor:1,mobile:true});
    assert.equal(await c.eval('document.querySelector("canvas").toDataURL()'),before);
    await c.call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
    if(width===430) await snapshot();
    await c.click('#draw-done'); await check('beweging');
    await c.click('input[value="vliegen"]');
    await c.eval(`const n=document.querySelector('#f-vname'); n.value='Mijn mobiel'; n.dispatchEvent(new Event('input',{bubbles:true}))`);
    await c.click('#move-done'); await check('check');
    assert.equal(await c.eval('document.body.dataset.step'),'check');
    if(width===320) {
      await c.eval(`window.originalSetItem=Storage.prototype.setItem; Storage.prototype.setItem=function(key,value){if(key==='anwbdraw.v1.characters')throw new Error('test quota');return window.originalSetItem.call(this,key,value);}`);
      await c.click('#send');
      assert.equal(await c.eval('document.querySelector("#send-error").hidden'),false);
      assert.equal(await c.eval('document.body.dataset.step'),'check');
      await c.eval('Storage.prototype.setItem=window.originalSetItem');
    }
    if(width===430) await snapshot();
    await c.click('#send'); await delay(1300); await check('klaar');
    assert.equal(await c.eval('document.body.dataset.step'),'klaar');
    const saved=await c.eval(`JSON.parse(localStorage.getItem('anwbdraw.v1.characters'))`);
    assert.equal(saved.length,1); assert.equal(saved[0].movement,'vliegen'); assert.ok(saved[0].image.startsWith('data:image/png'));
    await delay(150); assert.ok(await screen.eval(`document.querySelector('#parade').innerHTML.includes('${saved[0].id}')`),'scherm ontvangt voertuig');
    await c.eval("location.hash='check'"); await delay(100);
    assert.equal(await c.eval('document.body.dataset.step'),'klaar');
    await c.click('[data-step="klaar"] [data-go="start"]');
    await c.click('[data-start="bekend"]');
    assert.equal(await c.eval('document.body.dataset.step'),'vertel');
    assert.equal(await c.eval('document.querySelector("#f-name").value'),'Sanne Mobiel');
    await c.eval('document.querySelector("#form-vertel").requestSubmit()');
    assert.equal(await c.eval('document.querySelector("#t-undo").disabled'),true);
    console.log(width+'px: flow, validatie, touch, herstel, rotatie, verzending en scherm OK');
    await c.call('Page.close'); c.ws.close(); c=await tab(); await c.call('Page.bringToFront');
  }
  await c.call('Emulation.setDeviceMetricsOverride',{width:1290,height:1000,deviceScaleFactor:1,mobile:false});
  await c.call('Page.setDocumentContent',{frameId:(await c.call('Page.getFrameTree')).frameTree.frame.id,html:'<html><body style="margin:0;display:flex"></body></html>'});
  await c.eval(`for(const html of ${JSON.stringify(snapshots)}) {const f=document.createElement('iframe');f.style='width:430px;height:1000px;border:0';f.srcdoc='<html lang="nl"><head><link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@600;700;800;900&display=swap" rel="stylesheet"><link rel="stylesheet" href="http://127.0.0.1:5173/assets/css/base.css"><link rel="stylesheet" href="http://127.0.0.1:5173/assets/css/teken.css"></head><body>'+html+'</body></html>';document.body.append(f);}`);
  await delay(1000);
  fs.mkdirSync('docs',{recursive:true});
  if(process.argv.includes('--screenshot')) fs.writeFileSync('docs/mobile-v1.png', Buffer.from((await c.call('Page.captureScreenshot',{format:'png'})).data,'base64'));
  assert.deepEqual(errors,[],'Geen JavaScript-fouten');
  await c.call('Browser.close'); c.ws.close(); screen.ws.close();
}
run().catch(e=>{ console.error(e); process.exitCode=1; }).finally(()=>child.kill());
