// Run after production build with Playwright available through NODE_PATH.
// All external requests are blocked and lead responses are simulated. No real applications.
const {chromium}=require('playwright');
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
(async()=>{
 const root=path.resolve(__dirname,'../dist');
 const server=http.createServer(async(req,res)=>{try{let file=path.join(root,decodeURIComponent(new URL(req.url,'http://local').pathname));if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');res.setHeader('Content-Type',({'.css':'text/css','.js':'text/javascript','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,channel:process.env.TEST_BROWSER_CHANNEL||'msedge'}),origin='http://127.0.0.1:'+server.address().port;
 const errors=[];let verified=0;
 async function setup(route='/',mode='success',metric='normal',configMode='success'){
  const page=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{window.goalCalls=[];window.ym=(...args)=>{window.goalCalls.push({args,thanks:!!document.querySelector('.thank-you')});};});
  let requests=[],release,configRequests=0;const gate=new Promise(r=>release=r);
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
   if(u.pathname==='/site-config.json'){
    configRequests++;
    if(configMode==='pending')return;
    if(configMode==='network')return r.abort('failed');
    if(configMode==='server')return r.fulfill({status:503,json:{}});
    if(configMode==='html')return r.fulfill({body:'Unavailable',contentType:'text/html'});
    if(configMode==='null')return r.fulfill({json:null});
    if(configMode==='array')return r.fulfill({json:[]});
    if(configMode==='string')return r.fulfill({json:'invalid'});
    return r.fulfill({json:{metrikaId:113425011,leadEndpoint:'/mock-leads'}});
   }
   if(u.pathname==='/mock-leads'){
    const lead=r.request().postDataJSON();requests.push(lead);
    if(mode==='network')return r.abort('failed');
    if(mode==='timeout')return;
    if(mode==='pending')await gate;
    if(mode==='server')return r.fulfill({status:503,json:{ok:true}});
    if(mode==='rejected')return r.fulfill({json:{ok:false,message:'Тестовая ошибка'}});
    if(mode==='truthy')return r.fulfill({json:{ok:'true'}});
    if(mode==='html')return r.fulfill({status:503,body:'Unavailable',contentType:'text/html'});
    if(mode==='null')return r.fulfill({json:null});
    return r.fulfill({json:{ok:true,mode:mode==='preview'?'preview':'live',id:lead.requestId}});
   }
   return r.continue();
  });
  await page.goto(origin+route,{waitUntil:configMode==='pending'?'domcontentloaded':'networkidle'});
  if(configMode==='pending')await page.waitForFunction(()=>document.querySelector('[data-lead-form] [type=submit]'));
  if(metric==='missing')await page.evaluate(()=>delete window.ym);
  if(metric==='throwing')await page.evaluate(()=>{window.ym=(...args)=>{window.goalCalls.push({args,thanks:!!document.querySelector('.thank-you')});throw Error('Simulated Metrika failure');};});
  return {page,requests,release,setMode:value=>mode=value,setConfigMode:value=>configMode=value,configRequestCount:()=>configRequests};
 }
 const goals=page=>page.evaluate(()=>window.goalCalls.filter(c=>c.args[1]==='reachGoal'&&c.args[2]==='form_submit'));
 async function prepare(page,index){
  const forms=page.locator('[data-lead-form]'),form=forms.nth(index);
  await form.evaluate(el=>{const dialog=el.closest('dialog');if(dialog&&!dialog.open)dialog.showModal();const project=el.querySelector('[name=project]');if(project&&!project.value)project.value='Тестовая работа / подарок';const trigger=el.querySelector('[name=trigger]');if(el.dataset.leadForm==='callback-popup'&&trigger&&!trigger.value)trigger.value='time-on-site';});
  const inline=await form.evaluate(el=>el.hasAttribute('data-inline-estimate'));
  if(await form.getAttribute('data-lead-form')==='quiz'){
   for(let n=0;n<12;n++){
    if(await form.locator('[type=submit]').isVisible())break;
    const step=form.locator('[data-step]:visible');
    if(inline){
     const current=form.locator('[data-step="'+n+'"]');
     await current.locator('label').first().click();
     await current.waitFor({state:'hidden'});
     continue;
    }
    for(const group of await step.locator('input[type=radio][required]').evaluateAll(nodes=>[...new Set(nodes.map(n=>n.name))]))await step.locator('input[type=radio]').filter({visible:true}).evaluateAll((nodes,name)=>{const first=nodes.find(n=>n.name===name);first.checked=true;first.dispatchEvent(new Event('change',{bubbles:true}));},group);
    for(const field of await step.locator('input[required]:not([type=radio]):not([type=checkbox])').all())await field.fill((await field.getAttribute('name'))==='size'?'3':'Тест');
    const next=form.locator('.quiz-next-button');if(await next.isDisabled())throw Error('Quiz cannot advance');await next.click();
   }
  }
  const name=form.locator('[name=name]');if(await name.count())await name.fill('Технический тест');await form.locator('[name=phone]').fill('+7 999 123 45 67');await form.locator('[name=consent]').check();
  assert.equal(await form.locator('[type=submit]').isEnabled(),true,'Initialized lead form must enable its submit button');
  return form;
 }
 async function submit(form){await form.evaluate(el=>el.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));}
 try{
  // An unavailable script must never expose contacts in a native GET submission.
  for(const javaScriptEnabled of [false,true]){
   const page=await browser.newPage({viewport:{width:375,height:812},javaScriptEnabled,reducedMotion:'reduce'});
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    return url.origin===origin&&url.pathname!=='/app.js'?route.continue():route.abort();
   });
   await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('[data-lead-form] [type=submit]').evaluateAll(buttons=>buttons.every(button=>button.disabled)),true,'Uninitialized lead submit is active');
   if(!javaScriptEnabled)assert.ok(await page.locator('main noscript a[href="tel:+74951653905"]').count()>0,'No-JavaScript fallback must show a callable phone number');
   let navigations=0;page.on('request',request=>{if(request.isNavigationRequest())navigations++;});
   await page.locator('[data-lead-form=contact]').evaluate(form=>{
    form.elements.name.value='Технический тест';form.elements.phone.value='9991234567';form.elements.consent.checked=true;
    form.querySelector('[type=submit]').click();form.elements.phone.focus({preventScroll:true});
   });
   await page.keyboard.press('Enter');await page.waitForTimeout(100);
   assert.equal(navigations,0,'Uninitialized form sent a native request');
   assert.equal(page.url(),origin+'/','Uninitialized form changed the URL');
   await page.close();
  }
  // Cover every generated page carrying own forms, not only the listed service routes.
  const routes=[];async function walk(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())await walk(file);else if(entry.name==='index.html'&&(await fs.readFile(file,'utf8')).includes('data-lead-form'))routes.push(('/'+path.relative(root,path.dirname(file)).split(path.sep).filter(Boolean).join('/')+'/').replace('//','/'));}}
  await walk(root);
  for(const route of process.env.GOAL_EXTRA_ONLY?[]:routes){
   const probe=await setup(route),count=await probe.page.locator('[data-lead-form]').count();await probe.page.close();
   for(let index=0;index<count;index++){
    const {page,requests}=await setup(route),form=await prepare(page,index),before=await goals(page),url=page.url();
    assert.equal(before.length,0,'Opening a form sent form_submit');
    await submit(form);await form.locator('.thank-you').waitFor();
    assert.equal(requests.length,1);assert.equal((await goals(page)).length,1,route+' form '+index);
    assert.deepEqual((await goals(page))[0].args,[113425011,'reachGoal','form_submit']);assert.equal((await goals(page))[0].thanks,true);
    assert.equal(page.url(),url,'Success changed address');
    await submit(form);await page.waitForTimeout(30);assert.equal(requests.length,1);assert.equal((await goals(page)).length,1);
    assert.equal(await page.evaluate(()=>window.dataLayer?.filter(x=>x.event==='form_submit').length||0),0,'Second tracking path through dataLayer');
    assert.equal(await page.locator('script[src="https://cdn.callibri.ru/callibri.js"]').count(),1);
    verified++;await page.close();
   }
  }
  for(const mode of ['network','timeout','server','rejected','truthy','html','null','preview']){
   const {page}=await setup('/',mode),index=await page.locator('[data-lead-form]').evaluateAll(forms=>forms.findIndex(f=>f.closest('#callback-modal'))),form=await prepare(page,index);
   await submit(form);await form.locator(mode==='preview'?'.thank-you':'.form-error:not(:empty)').waitFor();assert.equal((await goals(page)).length,0,mode);
   if(mode!=='preview'){assert.equal(await form.locator('.thank-you').count(),0);assert.equal(await form.locator('[type=submit]').isEnabled(),true);}
   await page.close();
  }
  // Config loading must finish or fail independently of the lead POST timer.
  for(const configMode of ['pending','network','server','html','null','array','string']){
   const {page,requests,setConfigMode,configRequestCount}=await setup('/','success','normal',configMode),index=await page.locator('[data-lead-form]').evaluateAll(forms=>forms.findIndex(f=>f.closest('#callback-modal'))),form=await prepare(page,index);
   const originalLabel=await form.locator('[type=submit]').textContent();
   await submit(form);
   if(configMode==='pending'){
    await page.waitForTimeout(100);
    assert.equal(configRequestCount(),1,'Submission started a second pending config request');
    assert.equal(await form.locator('[type=submit]').isDisabled(),true);
   }
   await form.locator('.form-error:not(:empty)').waitFor({timeout:10000});
   assert.match(await form.locator('.form-error').textContent(),/Не удалось загрузить настройки отправки/);
   assert.equal(requests.length,0,'Config failure must not post to a fallback endpoint');
   assert.equal((await goals(page)).length,0,'Config failure counted a conversion');
   assert.equal(await form.locator('.thank-you').count(),0);
   assert.equal(await form.locator('[type=submit]').isEnabled(),true,'Config failure left the submit button disabled');
   assert.equal(await form.locator('[type=submit]').getAttribute('aria-busy'),null);
   assert.equal(await form.locator('[type=submit]').textContent(),originalLabel);
   assert.equal(await form.locator('[name=name]').inputValue(),'Технический тест','Config retry lost entered values');
   const failedRequests=configRequestCount();setConfigMode('success');
   await submit(form);await form.locator('.thank-you').waitFor();
   assert.equal(configRequestCount(),failedRequests+1,'Next submission must retry config once');
   assert.equal(requests.length,1);assert.equal((await goals(page)).length,1);
   assert.deepEqual((await goals(page))[0].args,[113425011,'reachGoal','form_submit'],'Config retry lost Metrika settings');
   await page.close();
  }
  {
   const {page,requests,release}=await setup('/','pending'),index=await page.locator('[data-lead-form]').evaluateAll(forms=>forms.findIndex(f=>f.closest('#callback-modal'))),form=await prepare(page,index);
   await form.locator('[name=name]').fill('');await submit(form);assert.equal(requests.length,0);assert.equal((await goals(page)).length,0);
   await form.locator('[name=name]').fill('Тест');await form.locator('[name=consent]').uncheck();await submit(form);assert.equal(requests.length,0);
   await form.locator('[name=consent]').check();await submit(form);await submit(form);await page.waitForTimeout(100);assert.equal(requests.length,1);assert.equal((await goals(page)).length,0);assert.equal(await form.locator('.thank-you').count(),0);
   release();await form.locator('.thank-you').waitFor();assert.equal((await goals(page)).length,1);await page.close();
  }
  for(const metric of ['missing','throwing']){
   const {page,requests}=await setup('/','success',metric),index=await page.locator('[data-lead-form]').evaluateAll(forms=>forms.findIndex(f=>f.closest('#callback-modal'))),form=await prepare(page,index);
   await submit(form);await form.locator('.thank-you').waitFor();assert.equal(requests.length,1);assert.equal((await goals(page)).length,metric==='missing'?0:1);await submit(form);assert.equal(requests.length,1);await page.close();
  }
  // Reinitialization must not attach another own-form sender.
  {
   const {page,requests}=await setup('/');await page.addScriptTag({url:origin+'/app.js?v=repeat'});
   const index=await page.locator('[data-lead-form]').evaluateAll(forms=>forms.findIndex(f=>f.closest('#callback-modal'))),form=await prepare(page,index);
   await submit(form);await form.locator('.thank-you').waitFor();assert.equal(requests.length,1);assert.equal((await goals(page)).length,1);await page.close();
  }
  {
   const {page,requests,setMode}=await setup('/','rejected'),index=await page.locator('[data-lead-form]').evaluateAll(forms=>forms.findIndex(f=>f.closest('#callback-modal'))),form=await prepare(page,index);
   await submit(form);await form.locator('.form-error:not(:empty)').waitFor();assert.equal((await goals(page)).length,0);
   setMode('success');await submit(form);await form.locator('.thank-you').waitFor();assert.equal((await goals(page)).length,1);assert.equal(requests[0].requestId,requests[1].requestId);await page.close();
  }
  {
   const {page,requests}=await setup('/');
   await page.addInitScript(()=>{crypto.randomUUID=()=> 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';});await page.reload({waitUntil:'networkidle'});
   const index=await page.locator('[data-lead-form]').evaluateAll(forms=>forms.findIndex(f=>f.closest('#callback-modal')));
   let form=await prepare(page,index);await submit(form);await form.locator('.thank-you').waitFor();assert.equal((await goals(page)).length,1);
   await page.reload({waitUntil:'networkidle'});form=await prepare(page,index);await submit(form);await form.locator('.thank-you').waitFor();assert.equal((await goals(page)).length,0,'Same accepted request counted again after reload');assert.equal(requests[0].requestId,requests[1].requestId);await page.close();
  }
  assert.deepEqual(errors,[],'JavaScript errors');
  console.log('PASS: '+verified+' form/page combinations; success once, no early goal, validation, network/server errors, config timeout/validation/retry/shared loading, preview, repeated handlers, missing/throwing Metrika, unchanged Callibri tag. No real leads sent.');
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});
