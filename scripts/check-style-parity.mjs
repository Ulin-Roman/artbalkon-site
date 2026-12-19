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
let count=0;
try{
 const context=await browser.newContext({locale:'ru-RU',reducedMotion:'reduce',viewport:{width:320,height:844}});
 const pages=await Promise.all([context.newPage(),context.newPage()]);
 // Serve fonts and images from the build. Block all external connections.
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin==='https://layout.test'&&/^\/assets\/(?:[\w-]+\/)*[\w.-]+\.(?:woff2|webp|jpe?g|png|svg)$/i.test(url.pathname)){
   return route.fulfill({path:'dist'+url.pathname,headers:{'Access-Control-Allow-Origin':'*'}});
  }
  return route.abort();
 });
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
  const fixture=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')
   .replace(/<link rel="(?:preconnect|preload)"[^>]*>/g,'')
   .replace(/loading="lazy"/g,'loading="eager"')
   .replace('<head>','<head><base href="https://layout.test/">')
   .replace(tag,'<style id="checked-sheet"></style><style>*,*::before,*::after{transition:none!important;animation:none!important}</style>');
  // Lay out both fixtures at the target width from the first parse. Resizing
  // an existing document may temporarily display the previous srcset variant.
  const render=async(page,index,width)=>{
   await page.setContent('<!doctype html><html></html>');
   await page.setViewportSize({width,height:width>=1000?800:844});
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
   await Promise.all(pages.map((page,index)=>render(page,index,width)));
   const [reference,actual]=await Promise.all(pages.map(snapshot));
   assert.equal(actual.length,reference.length);
   const different=reference.findIndex((value,i)=>value!==actual[i]);
   if(different!==-1)throw Error(file+' at '+width+'px: '+reference[different]+' vs '+actual[different]);
   count++;
  }
  console.log(file+' matches full CSS at '+widths.join(', ')+'px');
 }
 assert.equal(sheets.size,3);
 assert.ok(count>=20*widths.length);
 console.log('CSS parity: '+count+' comparisons passed. Tracking tags and hashes verified.');
}finally{await browser.close();}
