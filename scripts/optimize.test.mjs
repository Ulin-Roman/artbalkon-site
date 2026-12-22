import test from 'node:test';
import assert from 'node:assert/strict';
import {optimizeCss,imageSource} from './optimize.mjs';
test('removes dead selectors while retaining rendered and JS state classes',async()=>{
 const {code,removed}=await optimizeCss('.card,.obsolete{color:red}.card.is-open{display:grid}', '<div class="card"></div> classList.add("is-open")');
 assert.ok(code.includes('.card'));assert.ok(code.includes('.is-open'));assert.ok(!code.includes('obsolete'));assert.deepEqual(removed,['.obsolete']);
});
test('keeps functional pseudo-class selectors whose absent class matters',async()=>{
 const {code}=await optimizeCss('.card:not(.disabled){display:grid}.card:has(.indicator){color:red}', '<div class="card"></div>');
 assert.ok(code.includes(':not(.disabled)'));assert.ok(code.includes(':has(.indicator)'));
});

test('optimizes the actual deferred image when src is a placeholder',()=>{
 const placeholder='data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22/%3E',photo='/assets/slide.webp';
 assert.equal(imageSource('<img src="'+placeholder+'" data-src="'+photo+'" alt="Фото">'),photo);
 assert.equal(imageSource('<img data-src="'+photo+'" src="'+placeholder+'" alt="Фото">'),photo);
});
test('matches complete image source attributes and keeps regular images',()=>{
 assert.equal(imageSource('<img data-backup-src="/wrong.webp" srcset="/other.webp 320w" src="/assets/photo.webp">'),'/assets/photo.webp');
 assert.equal(imageSource('<img data-old-src="/wrong.webp" alt="Фото">'),undefined);
});

import {splitSections,makePreviews} from './delivery.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

test('section CSS keeps shared selectors, pseudo-classes and breakpoint order',()=>{
 const {core,sections}=splitSections('.button,.review-more{color:red}.card:not(.review-grid){display:grid}.review-card{color:blue}@media(max-width:600px){.review-card{color:navy}.ab-hero{display:flex}}');
 assert.ok(core.includes('.button,.review-more')&&core.includes(':not(.review-grid)'));
 assert.ok(core.includes('.ab-hero')&&!core.includes('.review-card{'));
 assert.ok(sections.includes('@media(max-width:600px){.review-card{color:navy}}'));
 assert.ok(sections.indexOf('color:blue')<sections.indexOf('color:navy'));
});
test('no codec keeps the markup usable without any generated image URLs',()=>{
 const html='<img src="/assets/owner-projects/tg-example.jpg" alt="">';
 assert.equal(makePreviews(null)(html),html);
});
test('preview has responsive covers, full-size originals and versioned section CSS',{skip:!process.env.GITHUB_ACTIONS||process.env.SITE_STATIC_ONLY!=='true'},()=>{
 const base=process.env.SITE_BASE_PATH;
 const html=readFileSync('dist/index.html','utf8');
 const section=html.match(/<link rel="preload" as="style" href="([^"]+sections-[0-9a-f]{12}\.css)"/)[1];
 assert.ok(html.includes('<noscript><link rel="stylesheet" href="'+section+'"></noscript>'));
 const css=readFileSync('dist/'+section.slice(base.length),'utf8');
 assert.ok(css.includes('.review-card')&&css.includes('.finish-calc'));
 assert.ok(readFileSync('dist/styles.css','utf8').includes('.site-header'));
 for(const path of ['','otdelka-balkonov/']){
  const page=readFileSync('dist/'+path+'index.html','utf8');
  const covers=[...page.matchAll(/<img\b[^>]+>/g)].map(m=>m[0]).filter(tag=>path?tag.includes('width="960"')&&tag.includes('fetchpriority="low"'):tag.includes('/owner-projects/tg-'));
  assert.ok(covers.length>0&&covers.some(c=>c.includes(' 688w')));
  assert.ok(covers.some(c=>c.includes(' 192w')));
  for(const image of covers){
   assert.ok(!image.match(/\ssrc="[^"]*preview-sizes/));
   for(const [,url,hash] of image.matchAll(/(\/[\w./-]+\/preview-sizes\/ab-([a-f0-9]{16})-\d+\.webp) \d+w/g)){
    assert.ok(url.startsWith(base));
    const data=readFileSync('dist/'+url.slice(base.length));
    assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),hash);
   }
  }
 }
});
