import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseYandexReviews,validateSnapshot,syncYandexReviews} from './sync-yandex-reviews.mjs';

const now=new Date('2026-11-30T00:00:00.000Z');
const source='https://yandex.ru/maps/org/99931581991/reviews/';
const published='https://artbalkon.site/yandex-reviews.json';
const snapshot=(count=153,checkedAt='2026-11-29T21:23:56.000Z')=>({organizationId:'99931581991',ratingValue:5,reviewCount:count,sourceUrl:source,checkedAt});
const page=({id='99931581991',count='153',rating='5.0',canonical='https://yandex.com/maps/org/art_balcon/99931581991/reviews/',extra=''}={})=>`<!doctype html><html><head><link rel="canonical" href="${canonical}"></head><body>
 <div itemScope="" itemType="http://schema.org/LocalBusiness" data-id="123"><span itemScope="" itemProp="aggregateRating" itemType="http://schema.org/AggregateRating"><meta itemProp="reviewCount" content="999"/><meta itemProp="ratingValue" content="2"/></span></div>
 <div class="business-card-view _wide" itemScope="" itemType="http://schema.org/LocalBusiness" data-id="${id}"><span itemScope="" itemProp="aggregateRating" itemType="http://schema.org/AggregateRating"><meta itemProp="reviewCount" content="${count}"/><meta itemProp="ratingCount" content="197"/><meta itemProp="bestRating" content="5"/><meta itemProp="worstRating" content="1"/><meta itemProp="ratingValue" content="${rating}"/>${extra}</span></div>
 <script>const unrelated='<meta itemProp="reviewCount" content="500"/>';</script></body></html>`;

async function withSnapshot(run,value=snapshot()){
 const dir=await mkdtemp(join(tmpdir(),'artbalkon-reviews-')),path=join(dir,'snapshot.json');
 await writeFile(path,JSON.stringify(value,null,2)+'\n');
 try{await run(path);}finally{await rm(dir,{recursive:true,force:true});}
}

test('reads the primary business review count, not ratingCount or another business',()=>{
 assert.deepEqual(parseYandexReviews(page(),{now}),snapshot(153,now.toISOString()));
 assert.deepEqual(parseYandexReviews(page().replace(/<link rel="canonical"[^>]*>/,''),{now}),snapshot(153,now.toISOString()));
});

test('rejects wrong organization, canonical identity, missing fields and duplicate summaries',()=>{
 for(const html of [page({id:'123'}),page({canonical:'https://yandex.com/maps/org/123/reviews/'}),
  page({count:''}),page({rating:''}),page({extra:'<meta itemProp="reviewCount" content="154"/>'}),
  page().replace('<div class="business-card-view','<!-- <div class="business-card-view').replace('</body>',' --> </body>'),
  page().replace('</body>','<div itemScope itemType="http://schema.org/LocalBusiness" data-id="99931581991"></div></body>')]){
  assert.throws(()=>parseYandexReviews(html,{now}));
 }
});

test('rejects CAPTCHA, invalid ranges and a summary nested under another microdata scope',()=>{
 assert.throws(()=>parseYandexReviews('<html><title>Ой!</title><form action="/showcaptcha"></form></html>',{now}));
 for(const options of [{count:'0'},{count:'1.5'},{count:'-1'},{count:'10000001'},{rating:'0'},{rating:'5.1'}])assert.throws(()=>parseYandexReviews(page(options),{now}));
 const nested=page().replace('data-id="99931581991"><span', 'data-id="99931581991"><div itemScope itemType="https://schema.org/Product"><span');
 assert.throws(()=>parseYandexReviews(nested,{now}));
});

test('snapshot validation requires the exact business, positive integer count and a valid nonfuture ISO timestamp',()=>{
 assert.deepEqual(validateSnapshot(snapshot(),{now}),snapshot());
 for(const changes of [{organizationId:'123'},{sourceUrl:'https://example.com/maps/org/99931581991/reviews/'},
  {sourceUrl:'https://yandex.ru.evil.test/maps/org/99931581991/reviews/'},{reviewCount:0},{reviewCount:'153'},
  {sourceUrl:[source]},
  {ratingValue:NaN},{checkedAt:'not a date'},{checkedAt:'2026-11-30T00:10:00.000Z'}])assert.throws(()=>validateSnapshot({...snapshot(),...changes},{now}));
});

test('fetches the public page once and writes a validated two-space snapshot',async()=>{
 await withSnapshot(async path=>{
  const calls=[];
  const result=await syncYandexReviews({snapshotPath:path,now,log:()=>{},fetchImpl:async(url,options)=>{
   calls.push(url);assert.equal(options.redirect,'manual');assert.equal(options.credentials,'omit');assert.ok(options.signal);return new Response(page({count:'154'}));
  }});
  assert.deepEqual(calls,[source]);assert.equal(result.status,'updated');assert.equal(result.snapshot.reviewCount,154);
  assert.equal(await readFile(path,'utf8'),JSON.stringify(snapshot(154,now.toISOString()),null,2)+'\n');
 });
});

test('accepts the known ru-to-com organization redirect and rejects an untrusted redirect without fetching it',async()=>{
 await withSnapshot(async path=>{
  const destination='https://yandex.com/maps/org/art_balcon/99931581991/reviews/',calls=[];
  const result=await syncYandexReviews({snapshotPath:path,now,log:()=>{},fetchImpl:async url=>{
   calls.push(url);return url===source?new Response(null,{status:302,headers:{location:destination}}):new Response(page());
  }});
  assert.deepEqual(calls,[source,destination]);assert.equal(result.status,'updated');
 });
 await withSnapshot(async path=>{
  const calls=[];
  const result=await syncYandexReviews({snapshotPath:path,now,log:()=>{},fetchImpl:async url=>{
   calls.push(url);if(url===source)return new Response(null,{status:302,headers:{location:'https://example.com/steal'}});throw Error('offline');
  }});
  assert.deepEqual(calls,[source,published]);assert.equal(result.status,'retained');
 });
});

test('uses the newer published fallback so a source CAPTCHA cannot reset 154 reviews to the repository 153',async()=>{
 await withSnapshot(async path=>{
  const calls=[];
  const latest=snapshot(154,'2026-11-29T23:00:00.000Z');
  const result=await syncYandexReviews({snapshotPath:path,now,log:()=>{},fetchImpl:async url=>{
   calls.push(url);return new Response(url===source?'<title>Ой!</title><form action="/showcaptcha"></form>':JSON.stringify(latest));
  }});
  assert.deepEqual(calls,[source,published]);assert.equal(result.status,'fallback');assert.deepEqual(result.snapshot,latest);
  assert.deepEqual(JSON.parse(await readFile(path,'utf8')),latest);
 });
});

test('retains the newer local snapshot if the published snapshot is older or either source fails',async()=>{
 const latest=snapshot(155,'2026-11-29T23:50:00.000Z');
 await withSnapshot(async path=>{
  const before=await readFile(path,'utf8');
  const result=await syncYandexReviews({snapshotPath:path,now,log:()=>{},fetchImpl:async url=>{
   if(url===source)throw Error('network unavailable');return new Response(JSON.stringify(snapshot()));
  }});
  assert.equal(result.status,'retained');assert.equal(result.snapshot.reviewCount,155);assert.equal(await readFile(path,'utf8'),before);
 },latest);
 await withSnapshot(async path=>{
  const before=await readFile(path,'utf8');
  await syncYandexReviews({snapshotPath:path,now,log:()=>{},fetchImpl:async()=>{throw Error('offline');}});
  assert.equal(await readFile(path,'utf8'),before);
 });
});

test('bounds time even when a fetch implementation does not resolve or honour abort',async()=>{
 await withSnapshot(async path=>{
  const calls=[],started=Date.now();
  const result=await syncYandexReviews({snapshotPath:path,now,log:()=>{},sourceTimeoutMs:10,fallbackTimeoutMs:10,fetchImpl:url=>{
   calls.push(url);return new Promise(()=>{});
  }});
  assert.equal(result.status,'retained');assert.deepEqual(calls,[source,published]);assert.ok(Date.now()-started<1000);
 });
});

test('rejects oversized bodies, invalid fallback identity and fallback redirects, retaining valid local data',async()=>{
 for(const failure of ['large-header','large-stream','wrong-fallback','redirect-fallback'])await withSnapshot(async path=>{
  const before=await readFile(path,'utf8'),calls=[];
  const result=await syncYandexReviews({snapshotPath:path,now,log:()=>{},fetchImpl:async url=>{
   calls.push(url);
   if(url===source){
    if(failure==='large-header')return new Response('small',{headers:{'content-length':String(3*1024*1024+1)}});
    if(failure==='large-stream')return new Response('x'.repeat(3*1024*1024+1));
    throw Error('offline');
   }
   if(failure==='redirect-fallback')return new Response(null,{status:302,headers:{location:'https://example.com/snapshot.json'}});
   if(failure==='wrong-fallback')return new Response(JSON.stringify({...snapshot(999),organizationId:'123'}));
   return new Response('not JSON');
  }});
  assert.equal(result.status,'retained');assert.deepEqual(calls,[source,published]);assert.equal(await readFile(path,'utf8'),before);
 });
});

test('does not overwrite an invalid local file when no valid snapshot can be recovered',async()=>{
 await withSnapshot(async path=>{
  const before=await readFile(path,'utf8');
  await assert.rejects(syncYandexReviews({snapshotPath:path,now,log:()=>{},fetchImpl:async()=>{throw Error('offline');}}));
  assert.equal(await readFile(path,'utf8'),before);
 },{reviewCount:0});
});
