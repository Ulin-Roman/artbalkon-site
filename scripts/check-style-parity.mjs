// Compare the published CSS profiles against the complete CSS on identical, independently rendered pages.
// This is an offline PR check. No counter, lead handler or external widget runs.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {transform} from 'esbuild';
import {chromium} from 'playwright';

const read=path=>readFile(path,'utf8');
const css=await read('public/styles.css')+'\n'+await read('public/styles-extra.css');
const {code:complete}=await transform(css,{loader:'css',minify:true,target:['chrome100','firefox100','safari15.4']});
const files=(await readdir('dist',{recursive:true})).filter(file=>file.endsWith('.html'));
const widths=[320,375,412,640,1280];
const sheets=new Map();
const browser=await chromium.launch();
let count=0,consentCount=0;
try{
 // Serve fonts and images from the build. Block all external connections.
 const localAssets=route=>{
  const url=new URL(route.request().url());
  if(url.origin==='https://layout.test'&&/^\/assets\/(?:[\w-]+\/)*[\w.-]+\.(?:woff2|webp|avif|jpe?g|png|svg)$/i.test(url.pathname)){
   return route.fulfill({path:'dist'+url.pathname,headers:{'Access-Control-Allow-Origin':'*'}});
  }
  return route.abort();
 };
 for(const file of files){
  const html=await read('dist/'+file);
  if(html.includes('http-equiv="refresh"'))continue;
  const links=[...html.matchAll(/<link rel="stylesheet" href="\/(styles(?:-services|-documents)?\.css)\?v=([a-f0-9]{12})">/g)];
  assert.equal(links.length,1,file+' should request one versioned stylesheet');
  const [tag,sheet,version]=links[0];
  if(!sheets.has(sheet))sheets.set(sheet,await read('dist/'+sheet));
  const optimized=sheets.get(sheet);
  assert.equal(createHash('sha256').update(optimized).digest('hex').slice(0,12),version);
  assert.ok(optimized.length<complete.length,file+' should have a smaller stylesheet');
  const callibri='<script src="https://cdn.callibri.ru/callibri.js" defer></script>';
  const app=html.indexOf('<script defer src="/app.js?');
  assert.equal(html.split(callibri).length,2,file+' one Callibri script');
  assert.ok(app>0&&app<html.indexOf(callibri)&&html.indexOf(callibri)<html.indexOf('</head>'),file+' preserve deferred script order');
  assert.equal(html.split('https://mc.yandex.ru/metrika/tag.js?id=113425011').length,2);
  assert.equal(html.split("ym(113425011, 'init'").length,2);
  assert.ok(html.includes('<link rel="preconnect" href="https://cdn.callibri.ru">'),file+' warm widget connection');
  const fixture=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')
   .replace(/<link rel="(?:preconnect|preload|dns-prefetch)"[^>]*>/g,'')
   .replace(/loading="lazy"/g,'loading="eager"')
   .replace('<head>','<head><base href="https://layout.test/">')
   .replace(tag,'<style id="checked-sheet"></style><style>*,*::before,*::after{transition:none!important;animation:none!important}</style>');
  // Lay out both fixtures at the target width from the first parse. Resizing
  // an existing document may temporarily display the previous srcset variant.
  const render=async(page,index)=>{
   const sheetText=index===0?complete:optimized;
   await page.setContent(fixture.replace('<style id="checked-sheet"></style>',()=>'<style>'+sheetText+'</style>'),{waitUntil:'load'});
   await page.waitForFunction(()=>[...document.querySelectorAll('.certificate-paper img')].every(el=>el.complete&&el.naturalWidth>0));
  };
  const snapshot=page=>page.evaluate(async()=>{
   void document.body.offsetWidth;
   await document.fonts.ready;
   await Promise.all([...document.images].filter(el=>el.currentSrc&&el.clientWidth&&!el.complete).map(el=>el.decode().catch(()=>{})));
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const props=['display','position','color','backgroundColor','font','lineHeight','padding','margin','gap','border','borderRadius','gridTemplateColumns','alignItems','justifyContent','transform','opacity','visibility','overflow','objectFit','zIndex'];
   const elements=document.querySelectorAll('body,body *:not(svg *)');
   const rows=[];
   for(const el of elements){
    const r=el.getBoundingClientRect(),s=getComputedStyle(el);
    rows.push([el.tagName,el.getAttribute('class'),r.x,r.y,r.width,r.height,el.currentSrc,el.naturalWidth,el.naturalHeight,...props.map(prop=>s[prop])].join('|'));
   }
   return rows;
  });
  for(const width of widths){
   // Do not carry a previous viewport's larger responsive images into a new comparison.
   const context=await browser.newContext({locale:'ru-RU',reducedMotion:'reduce',viewport:{width,height:width>=1000?800:844}});
   await context.route('**/*',localAssets);
   const pages=await Promise.all([context.newPage(),context.newPage()]);
   await Promise.all(pages.map(render));
   const [reference,actual]=await Promise.all(pages.map(snapshot));
   assert.equal(actual.length,reference.length);
   const different=reference.findIndex((value,i)=>value!==actual[i]);
   if(different!==-1)throw Error(file+' at '+width+'px: '+reference[different]+' vs '+actual[different]);
   if(html.includes('class="container landing-hero')){
    const hero=await pages[1].evaluate(()=>{
     const root=document.querySelector('.landing-hero');
     const box=selector=>root.querySelector(selector).getBoundingClientRect();
     const rows=[...root.querySelectorAll('.hero-benefits > li')];
     const list=box('.hero-benefits'),cta=box('[data-quiz-open]');
     const photo=box('.landing-photo'),heading=box('h1'),ratings=box('.hero-rating-badges');
     const header=document.querySelector('.site-header .header-inner').getBoundingClientRect();
     const grid=box('.landing-grid');
     const expected=Math.min(1392,document.documentElement.clientWidth*.92);
     const sections=[...document.querySelectorAll('main .container,footer .container')]
      .filter(el=>el.offsetWidth&&!el.closest('dialog'));
     const offGrid=sections.filter(el=>{
      const r=el.getBoundingClientRect();
      return Math.abs(r.width-expected)>1||Math.abs(r.left-grid.left)>1||Math.abs(r.right-grid.right)>1;
     }).map(el=>el.className);
     const badge=root.querySelector('.gift-badge-icon')?.getBoundingClientRect();
     const stacked=root.classList.contains('insulation-hero');
     return {
      offGrid,aligned:Math.abs(header.left-grid.left)<1 && Math.abs(header.right-grid.right)<1,
      count:rows.length,last:rows.at(-1)?.textContent.trim(),
      checks:rows.every(li=>li.clientHeight && parseFloat(getComputedStyle(li,'::before').borderLeftWidth)>0),
      ordered:heading.height>0 && heading.bottom<=list.top && list.bottom<=cta.top && cta.bottom<=ratings.top,
      clear:!root.querySelector('.hero-description,.landing-price,.landing-utp'),
      fits:document.documentElement.scrollWidth<=document.documentElement.clientWidth,
      mobile:innerWidth>640 || ((!badge||badge.bottom<=heading.top) &&
       (stacked?photo.bottom<=heading.top:ratings.bottom<=photo.bottom+1))
     };
    });
    assert.deepEqual(hero,{offGrid:[],aligned:true,count:4,last:'Вывозим мусор после работ',checks:true,ordered:true,clear:true,fits:true,mobile:true},file+' benefits at '+width+'px: '+JSON.stringify(hero));
   }
   const legal=await pages[1].evaluate(()=>{
    const footer=document.querySelector('footer');
    const links=[...footer.querySelectorAll('.footer-grid > :first-child > p + .footer-legal a')];
    const visible=links.every(a=>{
     const r=a.getBoundingClientRect();
     return r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth+1;
    });
    return {hrefs:links.map(a=>a.getAttribute('href')),visible,compact:footer.children.length===1&&!footer.querySelector('.footer-bottom')};
   });
   assert.deepEqual(legal,{hrefs:['https://romanulin.ru/','/privacy/','/consent/'],visible:true,compact:true},file+' footer at '+width+'px');
   const badEmail=await pages[1].evaluate(()=>{
    if(document.querySelector('.site-header a[href^="mailto:"]'))return 'header';
    if(document.querySelector('#retention-modal a[href^="mailto:"]'))return 'callback popup';
    const links=Array.from(document.querySelectorAll('a[href^="tel:"]')).filter(a=>!a.closest('.site-header,#retention-modal'));
    if(!links.length||links.length!==document.querySelectorAll('a.phone-mail').length)return 'count';
    for(const phone of links){
     const email=(phone.closest('.quiz-phone,.header-direct')||phone).nextElementSibling;
     const where=phone.className||phone.parentElement.parentElement.className;
     if(!email?.matches('a.phone-mail[href="mailto:balkonart@yandex.ru"]')||email.textContent!=='balkonart@yandex.ru')return 'link '+where;
     if(getComputedStyle(email).textDecorationLine!=='none')return 'decoration '+where;
     if(phone.closest('.footer-grid')){
      for(const link of [phone,email]){
       const icon=getComputedStyle(link,'::before');
       if(icon.content==='none'||icon.maskImage==='none'||icon.width!=='20px'||icon.height!=='20px'||link.scrollWidth>link.clientWidth+1)return 'footer icon '+where;
      }
     }
     if(!phone.getClientRects().length||phone.closest('.mobile-menu'))continue;
     email.scrollIntoView({block:'center',behavior:'instant'});
     const r=email.getBoundingClientRect(),p=phone.getBoundingClientRect();
     if(!r.width||r.top<p.bottom-1||r.right>innerWidth+1||r.left< -1)return 'placement '+where+' '+JSON.stringify([p.bottom,r.top,r.left,r.right]);
     if(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('a')!==email)return 'hit area '+where;
    }
    return '';
   });
   assert.equal(badEmail,'',file+' '+width+'px email: '+badEmail);
   if(width===1280){
    const hit=await pages[1].evaluate(()=>{
     for(const label of document.querySelectorAll('.quiz-phone')){
      if(!label.getClientRects().length)continue;
      label.scrollIntoView({block:'center'});
      const r=label.getBoundingClientRect();
      const target=document.elementFromPoint(r.left+6,r.top+6);
      if(!target||target.closest('a')!==label.querySelector('strong > a[href^="tel:"]'))return false;
     }
     return true;
    });
    assert.ok(hit,file+' quiz phone caption must dial the same link as the number');
   }
   if(width===1280){
    const forms=await pages[1].evaluate(()=>Array.from(document.querySelectorAll('form[data-lead-form]'),form=>{
     const inputs=form.querySelectorAll('input[type="checkbox"][name="consent"]');
     const box=inputs[0];
     if(inputs.length!==1||!box.required||!box.defaultChecked||!box.checked||box.disabled)return false;
     const style=getComputedStyle(box);
     if(style.appearance!=='none'||style.backgroundColor!=='rgb(119, 119, 119)'||style.color!=='rgb(255, 255, 255)'||style.borderTopColor!==style.backgroundColor)return false;
     box.click();
     const invalid=!box.checked&&box.validity.valueMissing&&!box.checkValidity()&&getComputedStyle(box).backgroundColor==='rgb(255, 255, 255)';
     form.reset();
     return invalid&&box.checked;
    }));
    assert.ok(forms.length&&forms.every(Boolean),file+' consent must be monochrome, checked, editable and required');
    consentCount+=forms.length;
    if(file==='index.html'||file==='otdelka-balkona-pvh-panelyami/index.html'){
     const sizes=[320,350,360,361,374,375,390,412,430,431,480,540,640,641,700,701,760,761,768,820,899,900,901,930,931,960,961,980,1000,1024,1025,1100,1101,1200,1201,1280,1331,1332,1348,1366,1424,1440,1450,1451,1513,1514,1536,1776,1920,2048];
     const failures=[];
     for(const viewport of sizes){
      await pages[1].setViewportSize({width:viewport,height:900});
      const metrics=await pages[1].evaluate(async()=>{
       const header=document.querySelector('.site-header .header-inner');
       void header.offsetWidth;
       await document.fonts.ready;
       const r=header.getBoundingClientRect();
       const items=Array.from(header.children,el=>el.getBoundingClientRect()).filter(b=>b.width).sort((a,b)=>a.left-b.left);
       const grid=document.querySelector('.landing-grid').getBoundingClientRect();
       const expected=Math.min(1392,document.documentElement.clientWidth*.92);
       const title=document.querySelector('.landing-copy h1').getBoundingClientRect();
       const photo=document.querySelector('.landing-photo').getBoundingClientRect();
       const aligned=Math.abs(r.left-grid.left)<1&&Math.abs(r.right-grid.right)<1&&
        Math.abs(items[0].left-grid.left)<1&&Math.abs(items.at(-1).right-grid.right)<1&&
        (innerWidth<=640||(Math.abs(title.left-r.left)<1&&Math.abs(photo.right-r.right)<1));
       const fits=items.every((b,i)=>b.left>=r.left-1&&b.right<=r.right+1&&(!i||b.left>=items[i-1].right-1));
       const menuFits=Array.from(header.querySelectorAll('.desktop-nav .nav-service-group')).every(group=>{
        const rect=group.getBoundingClientRect();
        return !rect.width||Array.from(group.children).every(el=>el.getBoundingClientRect().right<=rect.right+1);
       });
       const phone=header.querySelector('.header-contact .phone').getBoundingClientRect();
       const messages=header.querySelector('.header-messengers').getBoundingClientRect();
       const contact=header.querySelector('.header-contact').getBoundingClientRect();
       const handset=header.querySelector('.header-phone-icon').getBoundingClientRect();
       const hours=header.querySelector('.header-hours').getBoundingClientRect();
       const phoneFits=phone.width>0&&phone.top>=r.top-1&&handset.width>=12&&handset.left>=contact.left-1&&
        handset.right<=phone.left&&hours.height>0&&hours.top>=phone.bottom-1&&hours.bottom<=r.bottom+1&&
        hours.left>=contact.left-1&&Math.abs(hours.right-phone.right)<1&&
        phone.right<=messages.left+1&&messages.right<=contact.right+1;
       return {width:r.width,expected,aligned,fits,menuFits,phoneFits,centered:Math.abs(r.left+r.right-document.documentElement.clientWidth)<1,overhang:items.at(-1).right-r.right};
      });
      if(!metrics.aligned||!metrics.fits||!metrics.menuFits||!metrics.phoneFits||!metrics.centered||Math.abs(metrics.width-metrics.expected)>1)failures.push({viewport,...metrics});
     }
     assert.deepEqual(failures,[],'Header geometry '+JSON.stringify(failures));
     console.log(file+' header and content aligned with the reference grid at '+sizes.length+' widths.');
    }
   }
   await context.close();
   count++;
  }
  console.log(file+' matches full CSS at '+widths.join(', ')+'px');
 }
 console.log('Checked consent defaults and required state on '+consentCount+' forms.');
 assert.equal(sheets.size,3);
 assert.ok(count>=20*widths.length);
 console.log('CSS parity: '+count+' comparisons passed. Tracking tags and hashes verified.');
 await checkFirstPhoto(browser);
 await checkInteractions(browser);
}finally{await browser.close();}

// Walk a fresh consultation without submitting any data.
async function checkConsultation(form){
 const steps=form.locator('[data-step]'),back=form.locator('.back-button');
 const count=await steps.count();
 assert.ok(count>=2);
 assert.equal(await form.locator('.quiz-next-button').count(),0);
 assert.equal(await form.locator('input[type="radio"]:checked').count(),0);
 for(let i=0;i<count-1;i++){
  const step=steps.nth(i);
  assert(await step.isVisible());
  assert.equal(await back.isVisible(),i>0);
  assert.equal(await form.locator('[type="submit"]').isVisible(),false);
  await step.locator('.quiz-option').first().click();
  await steps.nth(i+1).waitFor({state:'visible'});
  assert.equal(await form.locator('progress').evaluate(el=>el.value),i+2);
 }
 assert(await steps.last().isVisible());
 assert(await form.locator('[type="submit"]').isVisible());
 assert(await form.locator('input[name="consent"]').isChecked());
 await back.click();
 const previous=steps.nth(count-2);
 assert(await previous.locator('input[type="radio"]').first().isChecked());
 await previous.locator('.quiz-option').first().click();
 await steps.last().waitFor({state:'visible'});
 await back.click();
 await previous.locator('input[type="radio"]').last().press('Enter');
 await steps.last().waitFor({state:'visible'});
 assert(await previous.locator('input[type="radio"]').last().isChecked());
 await form.evaluate(el=>el.reset());
 await steps.first().waitFor({state:'visible'});
 assert.equal(await form.locator('input[type="radio"]:checked').count(),0);
 assert.equal(await back.isVisible(),false);
 assert(await form.locator('input[name="consent"]').isChecked());
}

async function checkFieldFocus(control){
 const actual=await control.evaluate(el=>{
  el.focus({preventScroll:true});
  const frame=el.closest('.retention-phone-field')||el;
  const css=getComputedStyle(frame),input=getComputedStyle(el);
  return {
   focused:document.activeElement===el,border:css.border,outline:css.outlineStyle,shadow:css.boxShadow,
   single:frame===el||(input.borderWidth==='0px'&&input.outlineStyle==='none'&&input.boxShadow==='none')
  };
 });
 assert.deepEqual(actual,{focused:true,border:'1px solid rgb(0, 119, 126)',outline:'none',shadow:'none',single:true},
  'Expected a single thin focus border on '+control+' '+JSON.stringify(actual));
}

// Exercise the actual bundle with local assets only. Never contact tracking or lead services.
async function checkInteractions(browser){
 const context=await browser.newContext({locale:'ru-RU',reducedMotion:'reduce'});
 const published=new Map();
 await context.route('**/*',route=>{
  const u=new URL(route.request().url());
  if(u.origin!=='https://interaction.test'||route.request().method()!=='GET')return route.abort();
  if(published.has(u.pathname))return route.fulfill({contentType:'text/html; charset=utf-8',body:published.get(u.pathname)});
  if(u.pathname==='/site-config.json')return route.fulfill({json:{leadEndpoint:'/disabled'}});
  if(/^\/(?:[\w-]+\.(?:css|js)|assets\/(?:[\w-]+\/)*[\w.-]+\.(?:woff2|webp|avif|jpe?g|png|svg))$/i.test(u.pathname))return route.fulfill({path:'dist'+u.pathname});
  return route.abort();
 });
 for(const path of ['/','/otdelka-balkonov/']){
  const source=await read('dist'+path+'index.html');
  const cases=[...source.matchAll(/data-comparison data-case="([^"]+)"/g)].map(m=>m[1]);
  assert.ok(cases.length>=6);
  const html=source.replace(/<script\b(?![^>]*src="\/app\.js\?)[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link rel="(?:preconnect|dns-prefetch)"[^>]*>/g,'');
  published.set(path,html);
  for(const width of [375,1280]){
   const p=await context.newPage();
   await p.setViewportSize({width,height:844});
   p.setDefaultTimeout(7500);
   const errors=[];
   p.on('pageerror',err=>errors.push(err.message));
   const last=cases.at(-1);
   await p.goto('https://interaction.test'+path+'?utm_source=fixture&case='+last);
   const gallery=p.locator('#comparison-modal');
   await gallery.waitFor({state:'visible'});
   const firstSix=await p.locator('[data-comparison]').evaluateAll(els=>els.map(el=>el.dataset.case));
   assert.deepEqual(firstSix,cases.slice(0,6));
   const initial=await p.locator('*').count();
   const info=await p.evaluate(()=>{
    const tail=document.querySelector('template[data-gallery-tail]')?.content;
    return {lastTitle:[...(tail||document).querySelectorAll('[data-comparison]')].at(-1).dataset.title,
     phones:[...document.querySelectorAll('a[href^="tel:"]')].map(a=>a.href),hidden:tail?.querySelectorAll('*').length||0};
   });
   assert.ok(info.phones.length>=4&&new Set(info.phones).size===1);
   // Parse the phone anchors the same way a selector-scoped tracker sees them.
   const checkPhones=()=>p.evaluate(()=>{
    const links=[...document.querySelectorAll('a[href^="tel:"]')];
    const addresses=[...document.querySelectorAll('a.phone-mail')];
    if(document.querySelector(':is(header,#retention-modal) a[href^="mailto:"]')||addresses.length!==links.filter(a=>!a.closest('header,#retention-modal')).length||addresses.some(a=>a.href!=='mailto:balkonart@yandex.ru'||a.textContent!=='balkonart@yandex.ru'))return {invalidMail:true};
    const invalid=links.filter(a=>a.textContent.replace(/\D/g,'')!==a.href.replace(/\D/g,'')||a.dataset.event!=='phone_click');
    const labels=[...document.querySelectorAll('.quiz-phone')];
    const invalidLabels=labels.filter(label=>!label.querySelector('strong > a[href^="tel:"]')||!label.textContent.includes('Или просто позвоните'));
    const phones=links.filter(a=>{
     const block=a.closest('.header-direct');
     return block?.querySelector('svg.header-phone-icon path')&&
      block.querySelector('.header-hours')?.textContent==='Ежедневно с 9:00 до 21:00'&&!a.hasAttribute('data-phone-status');
    });
    return {count:links.length,invalid:invalid.length,labels:labels.length,invalidLabels:invalidLabels.length,withHours:phones.length};
   });
   const initialPhones=await checkPhones();
   assert.deepEqual(initialPhones,{count:info.phones.length,invalid:0,labels:path==='/'?1:2,invalidLabels:0,withHours:2});
   // Reproduce a tracker replacing all the contents of the matched anchors, without placing a call.
   const swapped=await p.evaluate(original=>{
    const targets=document.querySelectorAll('a[href="'+original+'"]');
    for(const a of targets){
     a.textContent='+7 (495) 000-00-01';
     a.href='tel:+74950000001';
    }
    return targets.length;
   },info.phones[0]);
   assert.equal(swapped,initialPhones.count);
   assert(await p.locator('.footer-grid a.phone').evaluate(el=>getComputedStyle(el,'::before').maskImage!=='none'),'Footer phone icon survives number replacement');
   assert.deepEqual(await checkPhones(),initialPhones);
   assert.equal(await p.locator('#comparison-title').textContent(),info.lastTitle);
   await gallery.locator('.comparison-next').click();
   assert.equal(new URL(p.url()).searchParams.get('case'),cases[0]);
   await p.keyboard.press('ArrowLeft');
   assert.equal(new URL(p.url()).searchParams.get('case'),last);
   await gallery.locator('.comparison-close').click();
   await p.waitForFunction(()=>!new URL(location.href).searchParams.has('case'));
   assert.equal(new URL(p.url()).searchParams.get('utm_source'),'fixture');
   const more=p.locator('[data-before-after-more]');
   for(let i=6;i<cases.length;i+=6){
    const changes=await p.evaluate(()=>{
     const observer=new MutationObserver(()=>{});
     observer.observe(document.querySelector('.before-after-grid'),{childList:true,subtree:true});
     document.querySelector('[data-before-after-more]').click();
     const records=observer.takeRecords();observer.disconnect();return records.length;
    });
    assert.equal(changes,1,'Append the entire batch in one operation');
    assert.equal(await p.locator('.before-after-card:not([hidden])').count(),Math.min(i+6,cases.length));
   }
   assert.deepEqual(await p.locator('[data-comparison]').evaluateAll(els=>els.map(el=>el.dataset.case)),cases);
   assert.equal(await more.isVisible(),false);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
   await p.locator('[data-comparison]').last().click();
   await p.waitForFunction(()=>['before','after'].every(side=>document.querySelector('#comparison-'+side).naturalWidth>0));
   assert.equal(new URL(p.url()).searchParams.get('case'),last);
   await p.keyboard.press('Escape');
   const cta=p.locator('.before-after-card [data-application]').last();
   await cta.click();
   assert.equal(await p.locator('#application-modal [name=project]').inputValue(),await cta.getAttribute('data-project'));
   await p.keyboard.press('Escape');
   await p.locator('[data-quiz-open]').first().evaluate(el=>el.click());
   await checkConsultation(p.locator('#quiz-modal form[data-lead-form="quiz"]'));
   await p.keyboard.press('Escape');
   if(path!=='/')await checkConsultation(p.locator('#quiz form[data-lead-form="quiz"]'));
   await p.locator('[data-callback-open]').first().evaluate(el=>el.click());
   assert.equal(await p.locator('#callback-modal input[type=tel]').isVisible(),true);
   await checkFieldFocus(p.locator('#callback-modal .field input[name=name]'));
   await checkFieldFocus(p.locator('#callback-modal .field input[name=phone]'));
   await p.keyboard.press('Escape');
   const dimensions=await p.locator('.finish-calc-dimensions :is(input,select)').all();
   assert(dimensions.length>=2);
   for(const field of dimensions)await checkFieldFocus(field);
   const summary=async()=>{
    await p.locator('[data-calc-request]').click();
    const value=await p.locator('[data-calc-lead] [name=calculation]').inputValue();
    assert.ok(value.includes(await p.locator('[data-calc-total]').textContent()));
    await p.keyboard.press('Escape');return value;
   };
   const old=await summary();assert.equal(await summary(),old);
   await p.locator('[data-calc-controls] input[name=walls]:not(:checked)').first().evaluate(el=>el.click());
   assert.notEqual(await summary(),old);
   assert.deepEqual(await checkPhones(),initialPhones);
   // Intercept this synthetic submission locally. The context rejects all other POSTs.
   await p.route('https://interaction.test/disabled',route=>route.fulfill({json:{ok:true,mode:'preview'}}));
   const form=p.locator('form[data-lead-form="contact"]');
   await checkFieldFocus(form.locator('.field input[name=name]'));
   await checkFieldFocus(form.locator('.field input[name=phone]'));
   await form.locator('[name="name"]').fill('Тест формы');
   await form.locator('[name="phone"]').fill('+7 (999) 000-00-00');
   await form.evaluate(el=>el.requestSubmit());
   await form.locator('.thank-you a[href="mailto:balkonart@yandex.ru"]').waitFor({state:'attached'});
   assert.equal(await form.locator('.thank-you a[href^="tel:"]').getAttribute('href'),'tel:+74950000001');
   const officeMail=p.locator('.contact-location-detail a.phone-mail');
   const officePhone=p.locator('.contact-location-detail a[href^="tel:"]');
   const appearance=link=>link.evaluate(el=>[getComputedStyle(el).color,getComputedStyle(el).textDecorationLine]);
   const settled=link=>link.evaluate(async el=>{getComputedStyle(el).color;await Promise.all(el.getAnimations().map(anim=>anim.finished));});
   await p.mouse.move(1,1);
   const idle=await appearance(officePhone);
   assert.deepEqual(await appearance(officeMail),[idle[0],'none']);
   await officePhone.hover();await settled(officePhone);
   const hovered=await appearance(officePhone);
   assert.notEqual(hovered[0],idle[0]);
   await officeMail.hover();await settled(officeMail);
   assert.deepEqual(await appearance(officeMail),[hovered[0],'none']);
   await p.mouse.move(1,1);await settled(officeMail);
   assert.deepEqual(await appearance(officeMail),[idle[0],'none']);
   const retention=p.locator('#retention-modal');
   await retention.evaluate(dialog=>dialog.showModal());
   await checkFieldFocus(retention.locator('.retention-phone-field input'));
   await retention.evaluate(dialog=>dialog.close());
   assert.deepEqual(errors,[]);
   console.log('Interaction pass '+path+' '+width+'px: '+cases.length+' cases, '+initial+' active elements, '+info.hidden+' deferred, '+info.phones.length+' phone links');
   await p.close();
  }
 }
 await checkQuizInvitations(context);
 await checkCalculatorPaints(context);
 await context.close();
}

// Exercise both estimates locally. No lead or tracking requests leave the fixture.
async function checkQuizInvitations(context){
 for(const width of widths){
  const p=await context.newPage();
  p.setDefaultTimeout(7500);
  const errors=[];p.on('pageerror',err=>errors.push(err.message));
  await p.setViewportSize({width,height:width===320?568:844});
  await p.goto('https://interaction.test/');
  const launch=p.locator('.ab-mini-launch'),panel=p.locator('#ab-mini-panel');
  const vendorHidden=await p.evaluate(()=>{
   return ['callibri-online-chat-outside-icon','callibri-online-chat-container'].every(tag=>{
    const el=document.createElement(tag);el.className='callibri_opened';
    el.style.cssText='display:block;position:fixed;inset:0;z-index:99999';
    document.body.append(el);
    return getComputedStyle(el).display==='none';
   });
  });
  assert(vendorHidden);
  assert.equal(await p.locator('.quiz-next-button').count(),0);
  await launch.waitFor({state:'visible'});
  assert.equal(await launch.locator('small').textContent(),'6 вопросов за 1 минуту');
  await launch.click();
  const mini=panel.locator('form');
  const questions=panel.locator('[data-question]');
  assert.equal(await questions.count(),6);
  assert.equal(await panel.locator('[aria-pressed=true]').count(),0);
  assert.equal(await mini.locator('[name=name]').count(),0);
  const stepCount=panel.locator('.ab-mini-progress span');
  let firstBounds;
  const checkPanel=async step=>{
   assert.equal(await stepCount.textContent(),'Шаг '+step+' из 7');
   const {fits,bounds}=await panel.evaluate(el=>{
    const r=el.getBoundingClientRect(),footer=el.querySelector('.ab-mini-progress').getBoundingClientRect();
    const fits=r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&el.scrollWidth<=el.clientWidth+1&&
     footer.height>0&&Math.abs(footer.bottom-r.bottom)<1;
    return {fits,bounds:[r.left,r.top,r.width,r.height,footer.left,footer.top,footer.width,footer.height]};
   });
   const label='Mini quiz at '+width+'px, step '+step;
   assert(fits,label+' must fit with progress at the bottom');
   if(width===1280)assert(Math.abs(bounds[3]-576)<1,label+' must match the 576px reference height');
   firstBounds??=bounds;
   assert(bounds.every((value,i)=>Math.abs(value-firstBounds[i])<1),label+' shifted: '+firstBounds+' -> '+bounds);
  };
  for(let i=0;i<6;i++){
   const current=questions.nth(i);
   await current.waitFor({state:'visible'});
   await checkPanel(i+1);
   if(i===2){
    assert.equal(await current.locator('h3').textContent(),'Какая длина лоджии?');
    await panel.locator('.ab-mini-close').click();
    assert.equal(await launch.locator('small').textContent(),'Продолжить · Шаг 3 из 7');
    await launch.click();
    await checkPanel(3);
    await panel.locator('.ab-mini-back').click();
    await checkPanel(2);
    assert.equal(await questions.nth(1).locator('[aria-pressed=true]').count(),1);
    await questions.nth(1).locator('[aria-pressed=true]').click();
    await current.waitFor({state:'visible'});
    await checkPanel(3);
   }
   await current.locator('[data-answer]').nth(i===0||i===5?1:0).click();
  }
  await mini.waitFor({state:'visible'});
  await checkPanel(7);
  assert.equal(await panel.locator('.ab-mini-progress strong').textContent(),'100%');
  if(width===320){
   const viewport=p.viewportSize();
   await p.setViewportSize({width,height:360});
   assert(await panel.evaluate(el=>{
    const body=el.querySelector('.ab-mini-body'),footer=el.querySelector('.ab-mini-progress');
    const top=footer.getBoundingClientRect().top;
    body.scrollTop=body.scrollHeight;
    const back=el.querySelector('.ab-mini-back').getBoundingClientRect();
    return ['auto','scroll'].includes(getComputedStyle(body).overflowY)&&body.scrollTop>0&&
     back.top>=body.getBoundingClientRect().top&&back.bottom<=top+1&&Math.abs(footer.getBoundingClientRect().top-top)<1;
   }),'Short screen must allow scrolling to the last control without moving progress');
   await p.setViewportSize(viewport);
   await checkPanel(7);
  }
  const submit=mini.locator('[type=submit]'),consentBox=mini.locator('[name=consent]');
  assert(await submit.isDisabled());
  assert(await consentBox.isChecked());
  await checkFieldFocus(mini.locator('input[type=tel]'));
  await mini.locator('[name=phone]').fill('+7 (999) 000-00-00');
  await consentBox.uncheck();
  assert(await submit.isDisabled());
  await consentBox.check();
  let miniPayload;
  await p.route('https://interaction.test/disabled',route=>{
   miniPayload=route.request().postDataJSON();
   return route.fulfill({json:{ok:true,mode:'preview'}});
  });
  await submit.click();
  await mini.locator('.thank-you').waitFor();
  assert.equal(miniPayload.variant,'mini-estimate');
  assert.equal(miniPayload.form,'callback');
  assert.equal(miniPayload.consent,true);
  assert.equal(Object.hasOwn(miniPayload,'name'),false);
  assert.match(miniPayload.calculation,/Лоджия.*Всё под ключ.*меньше 3 м.*Москва.*Как можно скорее.*Telegram/);
  await p.keyboard.press('Escape');
  await panel.waitFor({state:'hidden'});
  await p.unroute('https://interaction.test/disabled');
  await p.locator('#quiz').scrollIntoViewIfNeeded();
  const form=p.locator('#quiz form[data-inline-estimate]');
  const stage=name=>form.locator('[data-estimate-stage="'+name+'"]');
  const back=form.locator('.back-button');
  const shown=async(name,n)=>{
   await stage(name).waitFor({state:'visible'});
   assert.equal(await form.locator('progress').evaluate(el=>el.value),n);
   assert.equal(await form.locator('[type="submit"]').isVisible(),name==='contact');
  };
  assert.equal(await form.locator('.quiz-next-button').count(),0);
  await shown('object',1);
  const chosen=form.locator('input[type="radio"]:checked');
  assert.equal(await chosen.count(),0);
  await stage('object').locator('label').first().click();
  await shown('goal',2);
  await back.click();
  await shown('object',1);
  await stage('object').locator('label').nth(1).click();
  await shown('goal',2);
  await stage('goal').locator('label').nth(1).click();
  await shown('timing',3);
  assert.equal(await stage('timing').locator('input:checked').count(),0);
  await stage('timing').locator('input').nth(1).press('Space');
  await shown('gift',4);
  assert.equal(await stage('gift').locator('input:checked').count(),0);
  await back.click();
  await shown('timing',3);
  assert.equal(await stage('timing').locator('input:checked').inputValue(),'В течение недели');
  await stage('timing').locator('input:checked').press('Enter');
  await shown('gift',4);
  await stage('gift').locator('label').last().click();
  await shown('contact',5);
  assert.equal(await form.locator('[name="name"]').count(),0);
  const phone=stage('contact').locator('input[name=phone]');
  assert(await phone.evaluate(el=>el===document.activeElement&&Math.abs(el.getBoundingClientRect().width-el.closest('.field-row').getBoundingClientRect().width)<1));
  await checkFieldFocus(phone);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
  assert(await form.locator('[name=consent]').isChecked());
  const consent=form.locator('[name=consent]');
  assert.notEqual(await consent.evaluate(el=>getComputedStyle(el,'::before').content),'none');
  await consent.uncheck();
  assert.equal(await consent.evaluate(el=>getComputedStyle(el,'::before').content),'none');
  await consent.check();
  assert.equal(await form.locator('[name=object]:checked').inputValue(),'Лоджия');
  assert.equal(await form.locator('[name=gift]:checked').inputValue(),'Подарочная карта');
  await back.click();
  await shown('gift',4);
  await stage('gift').locator('input:checked').press('Space');
  await shown('contact',5);
  if(width===640){
   await form.evaluate(el=>el.reset());
   await shown('object',1);
   assert.equal(await chosen.count(),0);
  }else{
   await phone.fill('+7 (999) 000-00-00');
   let payload;
   await p.route('https://interaction.test/disabled',route=>{
    payload=route.request().postDataJSON();
    return route.fulfill({json:{ok:true,mode:'preview'}});
   });
   await form.locator('[type=submit]').click();
   await form.locator('.thank-you').waitFor();
   assert.equal(payload.form,'quiz');
   assert.equal(payload.variant,'inline-estimate');
   assert.equal(Object.hasOwn(payload,'name'),false);
   assert.equal(payload.phone.replace(/\D/g,''),'79990000000');
   assert.equal(payload.gift,'Подарочная карта');
   assert.equal(payload.consent,true);
  }
  assert.deepEqual(errors,[]);
  await p.close();
  console.log('Floating and inline quizzes passed: '+width+'px');
 }
}

// Exercise actual controls in Chromium, using only the isolated interaction.test
// routes above. Event Timing samples are lab diagnostics, not a field INP score.
async function checkCalculatorPaints(context){
 for(const width of [375,1280]){
  const p=await context.newPage();
  p.setDefaultTimeout(9500);
  await p.setViewportSize({width,height:width===375?667:900});
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  await p.goto('https://interaction.test/');
  await p.evaluate(()=>{
   const canvas=document.querySelector('[data-calc-canvas]');
   const draw=canvas.getContext('2d'),clear=draw.clearRect.bind(draw);
   const log={frames:0,events:[],feedback:[]};
   window.paintStats=log;
   draw.clearRect=(...args)=>{
    // Ignore smaller clears for the glazing and trim within a single frame.
    if(args[0]===0&&args[1]===0&&args[2]===340&&args[3]===480)log.frames++;
    return clear(...args);
   };
   if(PerformanceObserver.supportedEntryTypes.includes('event')){
    const observer=new PerformanceObserver(list=>{
     for(const e of list.getEntries())if(e.interactionId&&e.name==='click')log.events.push(e.duration);
    });
    observer.observe({type:'event',durationThreshold:16});
   }
   document.querySelector('[data-calc-controls]').addEventListener('change',e=>{
    const at=e.timeStamp;
    requestAnimationFrame(()=>setTimeout(()=>log.feedback.push(Math.round(performance.now()-at)),0));
   });
  });
  const align=selector=>p.locator(selector).first().evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  const settle=()=>p.evaluate(async()=>{for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r));});
  await align('.finish-calc-preview');
  await p.locator('[data-calc-canvas]').waitFor({state:'visible'});
  await settle();
  const image=()=>p.locator('[data-calc-canvas]').evaluate(el=>el.toDataURL());
  const initial=await image();
  const selection=key=>'.finish-calc-option:has(input[name=walls][value='+key+'])';
  await align(selection('pvc'));
  await settle();
  const near=()=>p.locator('.finish-calc-preview').evaluate(el=>{const r=el.getBoundingClientRect();return r.top<innerHeight+64&&r.bottom>-64;});
  const visible=await near();
  await p.evaluate(()=>{window.paintStats.frames=0;});
  const total=p.locator('[data-calc-total]');
  let previous=await total.textContent();
  for(const key of ['pvc','laminate','lining','laminate','pvc']){
   await p.locator(selection(key)).click();
   assert.ok(await p.locator('[name=walls][value='+key+']').isChecked());
   const price=await total.textContent();
   assert.notEqual(price,previous);previous=price;
   await settle();
  }
  const stats=await p.evaluate(()=>window.paintStats);
  console.log('Calculator feedback '+width+'px visible='+visible+' renders='+stats.frames+' click-ms='+JSON.stringify(stats.events)+' after-frame-ms='+JSON.stringify(stats.feedback));
  await align('.finish-calc-preview');
  await settle();
  assert.notEqual(createHash('sha256').update(await image()).digest('hex'),createHash('sha256').update(initial).digest('hex'));
  const draws=await p.evaluate(()=>window.paintStats.frames);
  console.log('Calculator preview '+width+'px draws after reveal='+draws+' final price='+previous);
  if(!visible){
   assert.equal(stats.frames,0,'Offscreen changes must not redraw the invisible scene');
   assert.equal(draws,1,'Reveal must draw only the final selection');
  }else assert.ok(draws>0);
  // Test coalescing separately. Depending on the responsive layout, the
  // preview may still be visible while the user changes a wall material.
  const finalImage=createHash('sha256').update(await image()).digest('hex');
  await align('#contacts');
  await settle();
  assert.equal(await near(),false);
  await p.evaluate(()=>{window.paintStats.frames=0;});
  for(const key of ['lining','laminate','pvc']){
   await p.locator('[name=walls][value='+key+']').evaluate(el=>el.click());
   await settle();
  }
  assert.equal(await total.textContent(),previous);
  assert.equal(await p.evaluate(()=>window.paintStats.frames),0);
  await align('.finish-calc-preview');
  await settle();
  assert.equal(await p.evaluate(()=>window.paintStats.frames),1);
  assert.equal(createHash('sha256').update(await image()).digest('hex'),finalImage);
  console.log('Offscreen preview '+width+'px: 0 hidden draws, 1 on reveal, identical image and price');
  assert.deepEqual(errors,[]);
  await p.close();
 }
}

// Compare a cold AVIF navigation with the original WebP markup in isolation.
// A fresh context per viewport keeps the browser from reusing a larger image.
async function checkFirstPhoto(browser){
 let passes=0;
 const primary=['/','/otdelka-balkonov/'];
 const extra=files.filter(f=>f.endsWith('/index.html')).map(f=>'/'+f.slice(0,-10)).filter(p=>!primary.includes(p));
 for(const path of [...primary,...extra]){
  const html=(await read('dist'+path+'index.html')).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link rel="(?:preconnect|dns-prefetch)"[^>]*>/g,'');
  const match=html.match(/<picture style="display:contents"><source type="image\/avif" srcset="([^"]+)" sizes="([^"]+)">(<img class="hero-image is-active"[^>]*>)<\/picture>/);
  const detailed=primary.includes(path);
  if(!detailed&&!html.includes('<source type="image/avif"'))continue;
  assert.ok(match,'Missing AVIF hero on '+path);
  const [,srcset,sizes,img]=match;
  const webSet=img.match(/ srcset="([^"]+)"/)[1];
  const candidates=set=>new Map(set.split(', ').map(s=>s.split(' ')));
  const av=candidates(srcset),web=candidates(webSet);
  assert.deepEqual([...av.values()],[...web.values()]);
  assert.ok(img.includes(' sizes="'+sizes+'"'));
  const hints=html.match(/<link rel="preload" as="image"[^>]*>/g)||[];
  assert.equal(hints.length,1);
  for(const field of ['type="image/avif"','fetchpriority="high"','imagesrcset="'+srcset+'"','imagesizes="'+sizes+'"'])assert.ok(hints[0].includes(field));
  // Simulate a browser with no AVIF support for every copy of this photograph.
  const source='<source type="image/avif" srcset="'+srcset+'" sizes="'+sizes+'">';
  const fallback=html.replace(match[0],()=>img).replaceAll(source,'')
   .replace(hints[0],()=>hints[0].replace(' type="image/avif"','').replace(srcset,webSet));
  const cases=detailed?[[320,1],[375,2],[412,1.75],[430,3],[640,2],[641,1],[768,1],[1101,1],[1280,1],[1440,2]]:[[375,2],[1280,1]];
  for(const [width,dpr] of cases){
   const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:dpr,locale:'ru-RU',reducedMotion:'reduce'});
   const render=async(markup,urls)=>{
    const p=await context.newPage(),requested=[];
    await p.route('**/*',route=>{
     const u=new URL(route.request().url());
     if(u.origin!=='https://photo.test')return route.abort();
     if(u.pathname===path)return route.fulfill({contentType:'text/html; charset=utf-8',body:markup});
     if(av.has(u.pathname)||web.has(u.pathname))requested.push(u.pathname);
     if(av.has(u.pathname)||web.has(u.pathname)||/^\/(?:styles(?:-services)?\.css|assets\/fonts\/[\w.-]+\.woff2)$/.test(u.pathname))return route.fulfill({path:'dist'+u.pathname});
     return route.abort();
    });
    await p.goto('https://photo.test'+path);
    const info=await p.evaluate(async()=>{
     const img=document.querySelector('img.hero-image.is-active');
     await Promise.all([img.decode(),document.fonts.ready]);
     const r=img.getBoundingClientRect(),s=getComputedStyle(img);
     return {src:new URL(img.currentSrc).pathname,layout:[r.left,r.top,r.width,r.height,s.objectFit,s.objectPosition,img.alt,img.naturalWidth,img.naturalHeight]};
    });
    assert.ok(urls.has(info.src),path+' '+width+'px unexpected hero '+info.src);
    assert.deepEqual(requested,[info.src],path+' '+width+'px preload must be reused');
    await p.close();
    return {...info,w:urls.get(info.src),bytes:(await readFile('dist'+info.src)).length};
   };
   const old=await render(fallback,web),next=await render(html,av);
   assert.deepEqual(next.layout,old.layout,path+' '+width+'px hero layout');
   assert.equal(next.w,old.w);
   assert.ok(next.bytes<old.bytes);
   console.log('Hero parity '+path+' '+width+'@'+dpr+' '+next.w+' '+old.bytes+' -> '+next.bytes+' bytes, one request');
   passes++;
   await context.close();
  }
 }
 console.log('Hero checks passed: '+passes);
}
