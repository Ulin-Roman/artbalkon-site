import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,sep,extname} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';
import {faqRoutes} from '../src/faq-content.mjs';

// Only the compiled Pages copy is served on loopback. The QA document never goes to dist.
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const widths=[320,360,375,412,440,640,768,820,910,1024,1280,1440];
function verify(servicePaths){
 const log=document.getElementById('report');
 const frames=Array.from(document.querySelectorAll('iframe'));
 const checkTextGrid=frame=>{
   const d=frame.contentDocument,w=frame.contentWindow;
   const targets=[
     '.section-heading h2','.section-heading .section-description','.finish-calc-intro',
     '.promotion-heading h2','.promotion-heading p','.home-advantages-heading h2',
     '.certificates-heading h2','.service-page-faq h2','.service-page-faq .explanatory-subtitle',
     '.quiz-mobile-title','.pvc-works h2','.contact-location-copy h2','.contact-location-intro'
   ];
   for(const el of d.querySelectorAll(targets.join(','))){
     if(!el.offsetWidth)continue;
     const parent=el.closest('.contact-location-copy,.section,.ab-wrap');
     const style=w.getComputedStyle(parent);
     const edge=parent.getBoundingClientRect().left+parseFloat(style.paddingLeft)+parseFloat(style.borderLeftWidth);
     if(!['left','start'].includes(w.getComputedStyle(el).textAlign)||Math.abs(el.getBoundingClientRect().left-edge)>1)
       throw Error(w.location.pathname+' '+frame.width+'px left alignment: '+el.textContent.trim().slice(0,55));
   }
 };
 const checkReviews=frame=>{
   const d=frame.contentDocument,w=frame.contentWindow;
   const test=(ok,label)=>{if(!ok)throw Error(w.location.pathname+' '+frame.width+'px '+label)};
   const visible=el=>{
     const box=el.getBoundingClientRect();
     return box.width>0&&box.height>0&&box.left>=-1&&box.right<=d.documentElement.clientWidth+1&&
       el.checkVisibility({opacityProperty:true,visibilityProperty:true});
   };
   const fits=el=>visible(el)&&el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1;
   const section=d.querySelector('#reviews'),grid=section?.querySelector('.review-grid');
   test(d.querySelectorAll('#reviews').length===1&&grid&&fits(grid),'visible review grid');
   test(!d.querySelector('#review-dialog,#reviews :is(iframe,dialog,details,.review-more)')&&
     !/Читать\s+полностью/i.test(section.textContent),'reviews without hidden continuations');
   const cards=[...grid.querySelectorAll('.review-card')];
   test(cards.length===6&&section.querySelectorAll('.review-card').length===6,'six static reviews');
   const columns=frame.width<=640?1:frame.width<=1000?2:3;
   test(cards.filter(card=>card.offsetTop===cards[0].offsetTop).length===columns,'responsive review columns');
   const clean=s=>s.replace(/\s+/g,' ').trim();
   for(const [index,card] of cards.entries()){
     const paragraphs=card.querySelectorAll('p'),bounds=card.getBoundingClientRect();
     test(fits(card)&&paragraphs.length,'review card '+(index+1));
     test(/\b20\d{2}$/.test(clean(card.querySelector('.review-date').textContent)),'review date with year '+(index+1));
     const author=card.querySelector('.review-author');
     const edge=(author.offsetWidth?author:card.querySelector('.review-byline')).getBoundingClientRect().right;
     const date=card.querySelector('.review-date').getBoundingClientRect();
     const stars=card.querySelector('.review-stars').getBoundingClientRect();
     test(Math.abs(date.right-edge)<1,'right-aligned review date '+(index+1));
     test(date.bottom<=stars.top+1||date.left>=stars.right,'review date clear of stars '+(index+1));
     const photos=[...card.querySelectorAll('.review-photos a')];
     test(photos.length===2&&photos.every(a=>fits(a)&&a.querySelector('img')?.src===a.href&&a.querySelector('img').srcset.includes('384w')),'two responsive photos per review');
     for(const p of paragraphs){
       const style=w.getComputedStyle(p),range=d.createRange();
       range.selectNodeContents(p);
       const text=range.getBoundingClientRect();
       test(fits(p)&&clean(p.innerText)&&clean(p.innerText)===clean(p.textContent)&&
         style.webkitLineClamp==='none'&&style.textOverflow!=='ellipsis'&&
         text.left>=bounds.left-1&&text.right<=bounds.right+1&&text.top>=bounds.top-1&&text.bottom<=bounds.bottom+1,
         'full review text '+(index+1));
     }
   }
   const links=[...section.querySelectorAll('.review-links a')];
   test(links.length===2&&links.every(a=>fits(a)&&a.target==='_blank'&&w.getComputedStyle(a).pointerEvents!=='none'&&
     a.getBoundingClientRect().top>=grid.getBoundingClientRect().bottom-1),'review links below grid');
   test(links.some(a=>a.href==='https://yandex.ru/maps/org/99931581991/reviews/')&&
     links.some(a=>a.href.split('?')[0]==='https://www.avito.ru/brands/i204694333/all'),'review destinations');
   const brands=section.nextElementSibling;
   test(brands?.matches('.partner-brands')&&d.querySelectorAll('.partner-brands').length===1&&fits(brands)&&
     brands.getBoundingClientRect().top>=section.getBoundingClientRect().bottom-1,'brands immediately after reviews');
   test(clean(brands.querySelector('h2')?.innerText||'')==='Брендовые окна по заводским ценам!','brand heading');
   const tiles=[...brands.querySelectorAll('.partner-brand-card')];
   const logos=[...brands.querySelectorAll('.partner-brand-card img')];
   test(tiles.length===8&&logos.length===8&&new Set(logos.map(img=>img.currentSrc)).size===8,'eight distinct brand logos');
   for(const tile of tiles){
     const img=tile.querySelector('img');
     test(img?.alt.trim()&&img.naturalWidth>0,'loaded brand logo '+img?.alt);
     test(visible(img)&&fits(tile),'visible brand logo '+img.alt);
   }
 };
 window.addEventListener('load',async()=>{
   try{
    await Promise.all(frames.map(f=>f.contentDocument.fonts.ready));
    let servicePortfolios=0,homeQuestions;
    const featuredCold=new Set();
    for(const frame of frames){
     if(frame.hasAttribute('data-legal'))continue;
     const d=frame.contentDocument, w=frame.contentWindow;
     const find=s=>d.querySelector(s);
     const test=(ok,label)=>{if(!ok)throw Error(w.location.pathname+' '+frame.width+'px '+label)};
     const fit=stage=>{
       const overflow=d.documentElement.scrollWidth-d.documentElement.clientWidth;
       const nodes=[...d.querySelectorAll('body *:not(svg *)')].filter(el=>el.getBoundingClientRect().right>w.innerWidth+1&&w.getComputedStyle(el).visibility!=='hidden').slice(0,5).map(el=>el.tagName+'.'+el.className);
       test(overflow<=1,stage+' overflow '+overflow+'px '+nodes.join(', '));
     };
     const phone=find('[data-ab-route="phone"]'),chat=find('[data-ab-route="messenger"]');
     const dialog=find('#ab-contact'),form=find('#ab-contact-form');
     const checkCardHeading=card=>{
       const title=card.querySelector('h3'),description=card.querySelector('h3 + p');
       test(!card.querySelector('.ab-album-meta,.ab-kind,.ab-scope,.ab-project-info,button[aria-expanded]'),'no project metadata or description toggle');
       test(description?.textContent.trim()&&description.offsetHeight>0,'project description visible without a click');
       const a=title.getBoundingClientRect(),b=description.getBoundingClientRect();
       test(a.bottom<=b.top&&description.scrollHeight<=description.clientHeight+1&&description.scrollWidth<=description.clientWidth+1,'full description below title');
     };
     const calc=()=>form.elements.namedItem('calculation').value;
     const submit=form.querySelector('[type="submit"]');
     const checkDialog=stage=>{
       test(dialog.open&&dialog.matches(':modal')&&find('#ab-options').offsetWidth>0,stage+' modal above calculator');
       const box=dialog.getBoundingClientRect();
       test(box.left>=0&&box.right<=w.innerWidth+1&&box.top>=0&&box.bottom<=w.innerHeight+1,stage+' modal edges');
       test(dialog.scrollWidth<=dialog.clientWidth+1,stage+' modal width');
       test(find('.ab-close').offsetWidth>0&&submit.offsetWidth>0&&submit.disabled,stage+' close and inactive submit');
       fit(stage);
     };
     const closeDialog=()=>{
       find('.ab-close').click();
       test(!dialog.open,'close calculator dialog');
     };
     const fill=(name,value)=>{
       const input=form.elements.namedItem(name);
       input.value=value;
       input.dispatchEvent(new w.Event('input',{bubbles:true}));
     };
     const checkGift=()=>{
       const card=find('#ab-quick').getBoundingClientRect();
       const badge=find('.ab-request [data-gift-open]').getBoundingClientRect();
       const icon=find('.ab-request .gift-badge-icon').getBoundingClientRect();
       const heading=d.getElementById(find('#ab-quick').getAttribute('aria-labelledby'));
       test(badge.top<card.top&&badge.bottom>card.top,'gift across calculator top edge');
       test(Math.min(badge.left,icon.left)>=card.left&&Math.max(badge.right,icon.right)<=card.right,'gift and badge inside calculator width');
       test(Math.max(icon.bottom,badge.bottom)<=heading.getBoundingClientRect().top+1,'gift clear of calculator title');
       test(badge.left>=0&&Math.max(badge.right,icon.right)<=d.documentElement.clientWidth+1,'gift inside viewport');
     };
     test(d.querySelectorAll('[data-gift-open]').length===1,'single gift trigger');
     checkGift();
     for(const lead of d.querySelectorAll('form[data-lead-form]')){
       const box=lead.elements.namedItem('consent');
       test(box?.required&&box.defaultChecked&&box.checked,lead.dataset.leadForm+' consent checked by default');
     }
     const mini=find('#ab-mini-form');
     if(frame===frames[0]){
       const number=mini.elements.namedItem('phone'),send=mini.querySelector('[type=submit]');
       const saved=number.value;
       number.value='+7 (999) 999-99-98';
       mini.dispatchEvent(new w.Event('ab:sync-submit'));
       test(send.disabled&&mini.querySelector('.ab-phone-warning'),'mini quiz blocks nine identical digits');
       number.value='+7 (900) 000-00-01';
       mini.dispatchEvent(new w.Event('ab:sync-submit'));
       test(!send.disabled&&!mini.querySelector('.ab-phone-warning'),'mini quiz accepts two changed digits and clears warning');
       number.value=saved;
       mini.dispatchEvent(new w.Event('ab:sync-submit'));
       test(send.disabled,'empty mini calculator stays disabled');
     }
     const quick=[...d.querySelectorAll('#ab-options fieldset')];
     const steps=[...d.querySelectorAll('#ab-mini-panel [data-question]')];
     const questions=[...quick,...steps].map(el=>el.innerHTML).join('|');
     if(frame===frames[0])homeQuestions=questions;
     test(quick.length===3&&steps.length===6&&questions===homeQuestions,'same quick estimate and six quiz questions as homepage');
     test(quick.map(el=>el.querySelector(':checked')?.value).join('|')==='Балкон|Всё под ключ|Не знаю','shared initial choices');
     test(mini?.elements.namedItem('phone')&&mini.elements.namedItem('variant')?.value==='mini-estimate'&&!mini.elements.namedItem('name'),'mini quiz requires phone only');
     test(!find('#ab-contact-form a[href^="mailto:"],#ab-mini-form a[href^="mailto:"],#retention-modal a[href^="mailto:"],.final-lead-form a[href^="mailto:"],.final-lead-form .contact-note'),'no duplicate form contacts');
     test(find('.contact-location-detail a[href^="tel:"] + .contact-email')&&find('.final-links .final-email'),'contact links outside the forms');
     test(find('header .header-phone-icon')&&find('header .header-hours')&&!find('header a[href^="mailto:"]'),'phone hours in header');
     const mobile=frame.width<=900;
     test((find('header .header-messengers').offsetWidth>0)===!mobile,'header messengers only on desktop');
     test(find('header a[href^="tel:"]').offsetWidth>0,'phone stays visible');
     const head=w.getComputedStyle(find('.ab-mini-head'));
     test(head.backgroundImage.includes('linear-gradient')&&head.color==='rgb(255, 255, 255)','mini quiz has a teal header with white text');
     test(steps.at(-1).dataset.question==='channel'&&steps.at(-1).querySelectorAll('[data-answer]').length===5&&!mini.querySelector('.ab-channel-picker,[data-channel-choice]'),'mini quiz asks for the contact method only on step six');
     // Test the deferred state, then measure the real template in this offline QA frame.
     // Navigation and remote frames are intentionally blocked by the test server CSP.
     const mapPanel=find('.contact-map');
     const mapTemplate=mapPanel.querySelector('template[data-office-map]');
     test(mapTemplate&&!mapPanel.querySelector('iframe'),'map deferred away from contacts');
     const mapFrame=mapTemplate.content.querySelector('iframe').cloneNode(false);
     test(mapFrame.src.startsWith('https://yandex.ru/map-widget/')&&mapFrame.title,'map URL and accessible title');
     const reservedHeight=mapPanel.clientHeight;
     mapFrame.removeAttribute('src');
     mapTemplate.after(mapFrame);
     test(reservedHeight>=360&&mapPanel.clientHeight===reservedHeight,'map reserves space before loading');
     test(mapFrame.offsetWidth>0&&Math.abs(mapFrame.offsetWidth-mapPanel.clientWidth)<=1,'full width map');
     test(mapFrame.offsetHeight>=360&&Math.abs(mapFrame.offsetHeight-mapPanel.clientHeight)<=1,'full height map');
     mapFrame.remove();
     test(w.getComputedStyle(find('a.contact-map-label')).pointerEvents==='auto','office link usable without the map');
     const benefits=[...d.querySelectorAll('.ab-offer li')];
     const measure=find('.ab-offer .ab-measure');
     test(measure?.textContent==='Замер — бесплатно!'&&measure.offsetWidth>0&&measure.nextElementSibling?.matches('ul')&&
       measure.scrollWidth<=measure.clientWidth+1&&measure.getBoundingClientRect().bottom<=benefits[0].getBoundingClientRect().top,
       'free measurement badge above the benefits');
     test(benefits.every(item=>!/замер|смету/i.test(item.textContent)&&item.offsetWidth>0&&item.scrollWidth<=item.clientWidth+1),'visible benefits without duplicate measurement or estimate');
     test(!/тепловизор/i.test(find('.ab-offer').textContent),'no unconditional thermal inspection in the hero');
     const thermal=find('.thermal-section');
     if(thermal){
       const terms=thermal.querySelector('.thermal-condition')?.textContent||'';
       test(/только зимой/i.test(terms)&&/только при заказе/i.test(terms)&&/остеклению, утеплению и отделке балкона или лоджии/i.test(terms),'thermal inspection requires winter and all three services');
     }
     test(benefits[0].textContent==='Работаем с 2017 года!'&&benefits[1].textContent==='Мастера — РФ и РБ, с опытом от 7 до 25 лет','company start year followed by team experience');
     const calcLink=find('.ab-request .ab-detail[href="#finishing-calculator"]');
     test(!calcLink,'no redundant link below quick estimate');
     if(frame.width<768){
       const boxFor=selector=>find(selector).getBoundingClientRect();
       const list=boxFor('.ab-offer ul'),ratings=boxFor('.ab-hero>.hero-rating-badges');
       test(boxFor('.ab-request').bottom<=list.top&&list.bottom<=ratings.top,'mobile benefits between estimate and ratings');
       test(boxFor('.ab-hero').bottom-ratings.bottom<=21,'compact mobile gap below ratings');
       test(boxFor('.ab-measure').bottom<=boxFor('.ab-request [data-gift-open]').top,'gift clears measurement');
     }
     test(benefits[2].textContent==='Гарантия до 5 лет по договору'&&benefits[3].textContent==='Вывозим мусор после работ','warranty before waste removal');
     test(benefits.length===4&&benefits.every(item=>w.getComputedStyle(item).fontWeight==='600'),'semibold hero benefits');
     if(!mobile){
       const nav=[...d.querySelectorAll('.desktop-nav > .nav-section-link,.desktop-nav > .ab-catalog > summary')];
       test(nav.length===5&&nav.every(item=>w.getComputedStyle(item).fontWeight==='600'),'semibold main menu');
     }
     const reviewPhotos=d.querySelectorAll('.review-photos')[1].querySelectorAll('a');
     reviewPhotos[1].click();
     test(find('.ab-gallery').open&&find('.ab-gallery-quote').hidden&&find('.ab-gallery-image img').src===reviewPhotos[1].href,'open original review photo');
     const checkReviewSize=link=>{
       const preview=link.querySelector('img'),area=find('.ab-gallery-image');
       const photo=area.querySelector('img'),style=w.getComputedStyle(area);
       const available=area.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
       const ratio=Number(preview.getAttribute('width'))/Number(preview.getAttribute('height'));
       const width=Math.min(available,area.clientHeight*ratio);
       test(!photo.srcset&&Math.abs(photo.offsetWidth-width)<=1&&Math.abs(photo.offsetHeight-width/ratio)<=1,'review original fits viewer without cropping');
     };
     checkReviewSize(reviewPhotos[1]);
     find('.ab-gallery-nav button:first-child').click();
     test(find('.ab-gallery-image img').src===reviewPhotos[0].href,'previous photo in same review');
     checkReviewSize(reviewPhotos[0]);
     find('.ab-dismiss').click();
     const slug=frame.hasAttribute('data-service')?w.location.pathname.split('/').filter(Boolean).at(-1):'';
     const coldSection=['holodnoe-osteklenie','razdvizhnoe-osteklenie'].includes(slug);
     if(slug==='osteklenie-balkonov'||!slug){
       const works=[...d.querySelectorAll('#ab-projects .ab-tg-work')];
       const cold=works.filter(card=>card.querySelector('.ab-photo img[src*="/owner-projects/drive-cold-"]'));
       test(cold.length>0,'cold glazing work in portfolio');
       const names=new Set();
       for(const card of cold){
         const {abProject,abService}=card.querySelector('[data-ab-project]').dataset;
         test(abProject&&!names.has(abProject),'unique cold glazing project');
         names.add(abProject);
         test(abService==='Остекление','cold glazing quote preset');
         const photos=[card.querySelector('.ab-photo img'),...(card.querySelector('template')?.content.querySelectorAll('img')||[])];
         test(photos.every(img=>img.alt&&img.sizes&&img.srcset.includes(',')&&img.loading==='lazy'),'responsive cold glazing images');
       }
       if(frame===frames[0])for(const name of names)featuredCold.add(name);
       if(slug==='osteklenie-balkonov')test([...featuredCold].every(name=>names.has(name)),'featured projects on general glazing page');
     }
     if(frame.hasAttribute('data-service')){
       test(!find('.ab-work-filters'),'work filters only on the homepage');
       const topic=find('#ab-quick').dataset.abTopic;
       test(topic&&find('#quiz')&&!find('.landing-hero'),'shared hero and separate service consultation');
       test(find('#before-after')&&find('#reviews')&&find('#contacts'),'service navigation targets');
       for(const scope of ['.desktop-nav','#mobile-menu']){
         const menu=find(scope+' .ab-catalog');
         const links=Array.from(menu.querySelectorAll('a'));
         test(servicePaths.every(path=>links.some(a=>a.origin===w.location.origin&&a.pathname===path)),'local service links');
         test(menu.querySelector('[aria-current="page"]').pathname===w.location.pathname,'highlight selected service');
         test(links.length===servicePaths.length&&links.every(a=>!a.hash),'only direct service links');
       }
       fit('service hero');
       const preset={
         'holodnoe-osteklenie':['glazing','cold'],
         'razdvizhnoe-osteklenie':['glazing','cold'],
         'otdelka-balkona-derevom':['walls','parquet'],
         'otdelka-balkona-pvh-panelyami':['walls','pvc'],
         'otdelka-balkona-vagonkoj':['walls','lining'],
         'otdelka-balkona-kvarcvinilom':['floor','vinyl']
       }[slug];
       if(preset)test(find('[data-calc-controls] [name="'+preset[0]+'"]:checked')?.value===preset[1],'initial materials');
       const albums=[...d.querySelectorAll('#before-after .before-after-card')];
       const projects=find('#ab-projects'),comparisons=find('#ab-comparisons');
       const projectsTab=find('#ab-tab-projects'),comparisonsTab=find('#ab-tab-comparisons');
       const checkServiceTab=ready=>{
         test(projectsTab?.offsetWidth&&comparisonsTab?.offsetWidth,'service tabs available');
         test(projectsTab.getAttribute('aria-selected')===String(ready)&&comparisonsTab.getAttribute('aria-selected')===String(!ready),'selected service tab');
         test(!!projects.offsetWidth===ready&&!!comparisons.offsetWidth===!ready,'visible service panel');
       };
       if(find('.pvc-works')){
         servicePortfolios++;
         const tiles=[...d.querySelectorAll('#before-after .pvc-photo')];
         const more=find('.pvc-more'),viewer=find('.ab-gallery');
         const total=tiles.length;
         test(!projects&&!albums.length&&total>0,'dedicated service gallery');
         test(find('#pvc-title + #pvc-grid'),'photos immediately follow the service heading');
         test(tiles.every(t=>!t.querySelector('svg')),'service photos without overlaid zoom icons');
         test(tiles.every(t=>t.querySelector('img')?.srcset.includes(',')&&t.querySelector('img').loading==='lazy'),'responsive service photos');
         if(coldSection)test(tiles.every(t=>t.href.includes('/owner-projects/drive-cold-')),'cold and sliding glazing only');
         if(slug==='otdelka-balkona-vagonkoj')test(total===3&&find('.pvc-photo [data-service-image="ceiling"]'),'lining and ceiling detail');
         for(let shown=0;shown<total;shown+=6){
           if(shown)more.click();
           const n=Math.min(shown+6,total);
           test(tiles.filter(t=>t.offsetWidth).length===n&&more.hidden===(n===total),'service photo batch '+n);
         }
         const index=total>6?6:0;
         const photo=i=>tiles[i].querySelector('img').src;
         tiles[index].click();
         test(viewer.open&&find('.ab-gallery-image img').src===photo(index),'open selected service photo');
         test(find('#ab-gallery-name').textContent===find('#pvc-title').textContent,'gallery title matches service');
         test(find('.ab-gallery-nav').hidden===(total===1),'single photo navigation');
         if(total>1){
           find('.ab-gallery-nav button:last-child').click();
           test(find('.ab-gallery-image img').src===photo((index+1)%total),'next service photo');
         }
         if(find('[data-service-estimate]')){
           viewer.querySelector('.ab-gallery-quote').click();
           checkDialog('individual service estimate');
           test(!viewer.open&&calc().includes(topic),'service topic in quote');
           if(slug==='osteklenie-kottedzhej')test(calc().includes('Дом')&&!calc().includes('Балкон')&&new w.FormData(form).get('object')==='Дом','cottage estimate object');
           closeDialog();
         }else{
           viewer.querySelector('.ab-gallery-quote').click();
           test(!viewer.open&&w.location.hash==='#finishing-calculator'&&find('#finishing-calculator'),'service calculator link');
         }
         test(!find('.pvc-actions,.pvc-calculate,.pvc-works [data-quiz-open]'),'no redundant gallery actions');
         fit('expanded service gallery');
       }else if(projects){
         servicePortfolios++;
         checkServiceTab(true);
         test(albums.length&&albums.every(c=>comparisons.contains(c)&&!c.classList.contains('ab-album')),'defer comparison albums until selected');
         const album=projects.querySelector('.ab-tg-work:not([hidden])');
         checkCardHeading(album);
         const thumbs=album?.querySelectorAll('.ab-thumb');
         const title=album.querySelector('h3').textContent.trim();
         const quoteButton=album.querySelector('[data-ab-project]');
         const {abProject,abService}=quoteButton.dataset;
         test(title&&abProject===title&&abService,'service project quote metadata');
         // Force a different choice so the default cannot mask a broken project preset.
         [...form.elements.namedItem('service')].find(input=>input.value!==abService).click();
         test(thumbs.length>=2&&thumbs[1].offsetWidth,'service project thumbnails');
         thumbs[1].click();
         const selected=thumbs[1].querySelector('img');
         album.querySelector('.ab-photo').click();
         const gallery=find('.ab-gallery');
         test(gallery.open&&find('#ab-gallery-name').textContent===title&&find('.ab-gallery-image img').src===selected.src,'selected service album photo');
         gallery.querySelector('.ab-btn').click();
         checkDialog('service project quote');
         const data=new w.FormData(form);
         test(!gallery.open&&data.get('service')===abService&&calc().includes(abService),'service project estimate selection');
         test(find('[data-ab-case]').textContent.includes(title)&&calc().includes(title),'service project name in estimate');
         closeDialog();
         comparisonsTab.click();
         checkServiceTab(false);
       }
       test(albums.every(c=>c.hidden!==c.classList.contains('ab-album')),'only visible service albums mounted');
       const expand=find('[data-before-after-more]');
       if(expand&&albums.length>6){
         expand.click();
         test(!albums[6].hidden&&albums[6].querySelector('.ab-thumb'),'next service batch');
         fit('more service photos');
       }
       if(projects){
         projectsTab.click();
         checkServiceTab(true);
       }
       const dimension=find('.ab-length label:nth-child(2) input');
       dimension.click();
       for(const button of [phone,chat]){
         button.click();
         checkDialog('service '+button.dataset.abRoute);
         test(calc().includes(topic)&&calc().includes(dimension.value)&&calc().includes(form.elements.namedItem('service').value),'selected service and dimensions in estimate');
         test(find('.ab-channel').hidden===(button===phone),'contact method');
         closeDialog();
       }
       continue;
     }
     test(!find('.ab-tagline')&&find('#ab-h1 + .ab-measure + ul'),'measurement and benefits directly after heading');
     const waste=find('.ab-offer li:nth-child(4)');
     test(waste.textContent==='Вывозим мусор после работ'&&waste.offsetWidth>0&&w.getComputedStyle(waste,'::before').content!=='none','waste removal benefit and checkmark');
     for(const btn of [phone,chat]){
       test(btn.offsetWidth>100&&btn.scrollWidth<=btn.clientWidth+1&&btn.querySelector('svg').getBoundingClientRect().width>0,'contact button');
     }
     test(phone.offsetTop===chat.offsetTop&&phone.offsetHeight===chat.offsetHeight,'contact actions in one row');
     const cta=Math.round(phone.getBoundingClientRect().bottom);
     const title=find('#ab-h1');
     const lines=Math.round(title.offsetHeight/parseFloat(w.getComputedStyle(title).lineHeight));
     const badges=[...d.querySelectorAll('.ab-hero .hero-rating-badge')];
     test(badges.length===2,'two rating links');
     test(badges[0].href==='https://yandex.ru/maps/org/99931581991/reviews/','Yandex Maps profile');
     test(badges[1].href.split('?')[0]==='https://www.avito.ru/brands/i204694333/all','Avito profile');
     for(const badge of badges){
       const logo=badge.querySelector('img');
       test(logo.naturalWidth>0,'loaded rating icon '+logo.alt);
       test(logo.offsetWidth>0,'visible rating icon '+logo.alt);
       test(badge.querySelector('.hero-rating-star').offsetWidth>0&&badge.querySelector('.hero-rating-count').offsetHeight>0,'rating details '+logo.alt);
     }
     fit('intro');
     find('.ab-object label:nth-child(2) input').click();
     find('.ab-service label:nth-child(3) input').click();
     find('.ab-length label:nth-child(2) input').click();
     phone.click();
     checkDialog('phone');
     test(find('#ab-contact-heading').textContent.includes('по телефону')&&find('.ab-channel').hidden&&calc().includes('Позвоните мне'),'phone request');
     checkGift();
     test(calc().includes('Лоджия')&&calc().includes('утепление')&&calc().includes('3–4 м'),'preserve selections');
     const data=new w.FormData(form);
     test(data.get('object')==='Лоджия'&&data.get('service')==='Утепление'&&data.get('length')==='3–4 м','external radio controls in contact form');
     const consent=form.elements.namedItem('consent');
     fill('phone','+7 (900) 000-00-01');
     test(submit.disabled,'require name');
     fill('name','9999999999');
     test(!form.elements.namedItem('name').value&&submit.disabled,'reject digits in the name even with a valid phone');
     fill('name','Анна2-Мария');
     test(form.elements.namedItem('name').value==='Анна-Мария'&&!submit.disabled,'keep letters and hyphens in pasted names');
     fill('name','Тест');
     test(!submit.disabled,'allow complete request');
     fill('phone','+7 (999) 989-99-99');
     test(submit.disabled&&form.querySelector('.ab-phone-warning'),'block a single digit changed in the middle');
     fill('phone','+7 (999) 999-99-88');
     test(!submit.disabled&&!form.querySelector('.ab-phone-warning'),'allow two differences from the most common digit');
     fill('phone','+7 (900)');
     test(submit.disabled,'require full number');
     consent.click();
     fill('phone','+7 (900) 000-00-01');
     test(submit.disabled&&!consent.checked,'block request without consent');
     consent.click();
     test(!submit.disabled,'allow request after restoring consent');
     fill('phone','');
     fill('name','');
     closeDialog();
     chat.click();
     checkDialog('messenger');
     test(find('#ab-contact-heading').textContent.includes('мессенджер')&&!find('.ab-channel').hidden&&find('.ab-channel input').disabled&&calc().includes('Telegram'),'messenger request');
     checkGift();
     for(const channel of ['WhatsApp','СМС','Telegram','MAX']){
       const radio=find('.ab-channel input[value$="'+channel+'"]');
       radio.click();
       const chip=radio.nextElementSibling;
       test(chip.offsetWidth>0&&chip.scrollWidth<=chip.clientWidth+1&&chip.querySelector('img,svg').getBoundingClientRect().width>0,channel+' icon and label');
       test(radio.checked&&calc().includes(channel)&&!calc().includes('Позвоните мне'),channel+' selection');
     }
     closeDialog();
     phone.click();
     test(calc().includes('Позвоните мне')&&!calc().includes('MAX'),'back to phone');
     closeDialog();
     test(find('.ab-service input:checked').value==='Утепление','preserve options');
     const projectsTab=find('#ab-tab-projects'),comparisonsTab=find('#ab-tab-comparisons');
     const cards=[...d.querySelectorAll('#ab-projects .ab-tg-work')],more=find('#ab-projects .ab-more');
     const socialLinks=find('#before-after .ab-work-links');
     const checkButton=(btn,label)=>{
       test(btn.offsetWidth>0&&btn.scrollWidth<=btn.clientWidth+1&&btn.scrollHeight<=btn.clientHeight+1,label+' button fit');
     };
     const checkTabs=projects=>{
       test(projectsTab.getAttribute('aria-selected')===String(projects)&&comparisonsTab.getAttribute('aria-selected')===String(!projects),'selected portfolio tab');
       test(find('#ab-projects').hidden===!projects&&find('#ab-comparisons').hidden===projects,'visible portfolio panel');
       test(find('.ab-work-filters').hidden===!projects,'only show filters for completed projects');
       test(!!socialLinks.offsetWidth===(!projects||more.hidden),'social links at end of active tab');
       checkButton(projectsTab,'projects tab');
       checkButton(comparisonsTab,'comparisons tab');
     };
     checkTabs(true);
     test(more.textContent.trim()==='Показать ещё'&&!more.childElementCount,'show more label without counter');
     const moreStyle=w.getComputedStyle(more),reviewStyle=w.getComputedStyle(find('.reviews-white-button'));
     test(moreStyle.backgroundColor==='rgb(255, 255, 255)'&&moreStyle.color===reviewStyle.color&&moreStyle.borderColor===reviewStyle.borderColor,'white show more button with review action colours');
     comparisonsTab.click();
     checkTabs(false);
     projectsTab.click();
     checkTabs(true);
     test(cards.length>=6&&new Set(cards.map(card=>card.querySelector('h3').textContent.trim())).size===cards.length,'distinct project names');
     const inlineAlbums=!!find('#ab-project-grid .ab-album-stage');
     const batch=inlineAlbums?4:3;
     test(cards.every((card,i)=>card.hidden===(i>=batch)),'initial projects');
     if(inlineAlbums){
       const first=cards[0].getBoundingClientRect(),second=cards[1].getBoundingClientRect();
       test(frame.width>=768?second.left>=first.right:second.top>=first.bottom,'responsive album columns');
     }
     if(inlineAlbums)test(cards.every((card,i)=>card.classList.contains('ab-album')===(i<batch)),'only visible albums mounted');
     const filters=find('.ab-works-heading .ab-work-filters');
     const glass=w.getComputedStyle(find('.ab-sheet'),'::before').backgroundImage;
     test(glass!=='none'&&[filters,find('.ab-work-tabs')].every(track=>w.getComputedStyle(track,'::before').backgroundImage===glass),'both portfolio switches share the calculator reflection');
     if(frame.width>=1101){
       const left=filters.getBoundingClientRect(),right=find('.ab-work-tabs').getBoundingClientRect();
       test(left.right<=right.left&&Math.abs(left.bottom-right.bottom)<1,'align tabs with the filters above the portfolio');
     }
     const options=[...filters.querySelectorAll('button')];
     test(options.map(btn=>btn.textContent).join('|')==='Все работы|Остекление|Отделка|Утепление|Под ключ','homepage filter labels');
     const checkFilter=(button,shown)=>{
       const expected=cards.filter(card=>!button.value||card.querySelector('[data-ab-project]').dataset.abService===button.value);
       test(expected.length>0&&options.every(opt=>opt.getAttribute('aria-pressed')===String(opt===button)),'active work filter');
       const subset=new Set(expected.slice(0,shown));
       test(cards.every(card=>card.hidden===!subset.has(card)),'matching projects for '+button.textContent);
       test(more.hidden===(shown>=expected.length)&&!!socialLinks.offsetWidth===more.hidden,'filtered pagination');
       test(filters.querySelector('[role="status"]').textContent==='Показано '+subset.size+' из '+expected.length,'filtered project count');
       return expected.length;
     };
     checkFilter(options[0],batch);
     for(const button of options.slice(1)){
       button.click();
       const count=checkFilter(button,batch);
       for(let shown=batch;shown<count;shown+=batch){
         more.click();
         checkFilter(button,shown+batch);
       }
       button.click();
       checkFilter(button,count);
       comparisonsTab.click();
       test(!filters.offsetWidth&&find('#ab-comparisons').offsetWidth,'comparison panel independent of filters');
       projectsTab.click();
       checkFilter(button,count);
     }
     options[0].click();
     checkFilter(options[0],batch);
     test(cards.every(card=>card.querySelectorAll('.ab-album-stage').length===1),'no duplicate or unclassified project albums');
     test(cards.every(card=>card.querySelectorAll('h3 + p:not([hidden])').length===1),'one expanded description per project after filtering');
     if(frame===frames[0])log.textContent+=' All work filters and pagination checked.';
     for(let shown=batch;shown<cards.length;shown+=batch){
       checkButton(more,'more projects');
       test(!socialLinks.offsetWidth,'hide social links until all projects are visible');
       more.click();
       test(cards.every((card,i)=>card.hidden===(i>=shown+batch)),'show next projects after '+shown);
     }
     const sources=new Set();
     for(const card of cards){
       const images=[card.querySelector('.ab-photo img'),...card.querySelector('template').content.querySelectorAll('img')];
       const badge=card.querySelector(inlineAlbums?'.ab-count-photo':'.ab-photo span');
       test(images.length>=2&&badge.textContent===(inlineAlbums?'1 / '+images.length:images.length+' фото'),'album size matches badge');
       if(inlineAlbums)test(card.querySelectorAll('.ab-thumb').length===images.length,'one thumbnail per project image');
       for(const img of images){
         const path=img.getAttribute('src');
         test(path&&img.alt&&img.hasAttribute('width')&&img.hasAttribute('height')&&!sources.has(path),'distinct captioned portfolio photo');
         sources.add(path);
       }
     }
     if(frame===frames[0])log.textContent+=' '+cards.length+' albums with '+sources.size+' photos.';
     test(!more.offsetWidth&&socialLinks.offsetWidth>0&&socialLinks.querySelectorAll('a').length===2,'social links replace show more');
     for(const card of cards){
       const btn=card.querySelector('[data-ab-project]');
       checkCardHeading(card);
       checkButton(btn,'project quote');
       test(btn.dataset.abProject===card.querySelector('h3').textContent.trim(),'card quote title');
       test(card.querySelector('.ab-photo img').offsetWidth>0&&card.scrollWidth<=card.clientWidth+1,'photo and card width');
     }
     fit('expanded portfolio');
     const checkQuote=card=>{
       const {abObject,abProject,abService}=card.querySelector('[data-ab-project]').dataset;
       const values=new w.FormData(form);
       checkDialog('project request');
       test(!find('.ab-gallery').open&&find('[data-ab-case]').textContent.includes(abProject)&&calc().includes(abProject),'transfer project name');
       test(values.get('object')===abObject&&values.get('service')===abService,'transfer project type and service');
       closeDialog();
     };
     const albums=cards.filter(card=>card.querySelector('template')?.content.querySelector('img'));
     const album=albums.find(card=>card.querySelector('[data-ab-object="Лоджия"]'))||albums[0];
     test(album,'at least one multi-photo project');
     if(inlineAlbums){
       const cover=album.querySelector('.ab-photo img').src;
       const thumbs=album.querySelectorAll('.ab-thumb');
       album.querySelector('.ab-album-forward').click();
       const selected=album.querySelector('.ab-photo img').src;
       test(selected!==cover&&thumbs[1].getAttribute('aria-pressed')==='true','inline selection and active thumbnail');
       album.querySelector('.ab-photo').click();
       test(find('.ab-gallery-image img').src===selected,'open the selected photo');
       find('.ab-dismiss').click();
       thumbs[0].click();
       test(album.querySelector('.ab-photo img').src===cover,'return to cover via thumbnail');
       checkCardHeading(album);
     }
     const direct=cards.find(card=>card!==album&&card.querySelector('[data-ab-object="Балкон"]'))||cards.find(card=>card!==album);
     direct.querySelector('[data-ab-project]').click();
     checkQuote(direct);
     album.querySelector('.ab-photo').click();
     const gallery=find('.ab-gallery'),photo=()=>gallery.querySelector('.ab-gallery-image img');
     test(gallery.open&&gallery.scrollWidth<=gallery.clientWidth+1&&find('#ab-gallery-name').textContent===album.querySelector('h3').textContent.trim(),'project gallery layout and title');
     const cover=photo().src;
     test(w.getComputedStyle(photo()).objectFit==='contain','full photo in gallery');
     const toggle=find('.ab-grid-toggle'),rail=find('.ab-gallery-thumbs'),stage=find('.ab-gallery-image');
     test(rail.hidden&&!rail.childElementCount,'thumbnail panel starts closed');
     toggle.click();
     const side=w.matchMedia('(min-width:761px)').matches;
     const strip=rail.getBoundingClientRect(),area=stage.getBoundingClientRect();
     test(toggle.getAttribute('aria-expanded')==='true'&&rail.children.length>1&&rail.firstElementChild.matches('[aria-current=true]'),'gallery thumbnails open');
     test(side?Math.abs(strip.left-area.right)<1&&strip.width===212:Math.abs(strip.top-area.bottom)<1&&strip.height<100,'gallery panel beside or below the photo');
     rail.children[1].click();
     test(photo().src!==cover&&rail.children[1].matches('[aria-current=true]'),'select gallery thumbnail');
     rail.firstElementChild.click();
     toggle.click();
     test(rail.hidden&&photo().src===cover&&gallery.scrollWidth<=gallery.clientWidth+1,'close thumbnails without changing photo');
     find('.ab-gallery-nav button:last-child').click();
     test(photo().src!==cover,'next project photo');
     gallery.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true}));
     test(photo().src===cover,'return to first project photo');
     checkButton(find('.ab-gallery .ab-btn'),'gallery quote');
     find('.ab-gallery .ab-btn').click();
     checkQuote(album);
     comparisonsTab.click();
     checkTabs(false);
     fit('before and after panel');
     d.querySelectorAll('#ab-comparisons .ab-work').forEach(checkCardHeading);
     const covers=[...d.querySelectorAll('#ab-comparisons .ab-pair .ab-photo img')];
     test(covers.length===3&&covers.every(img=>img.sizes.includes('92vw')&&img.sizes.endsWith('652px')),'comparison covers use card widths on first display');
     find('.ab-work:nth-child(2) .ab-photo').click();
     test(find('.ab-gallery').open,'gallery');
     find('.ab-gallery-nav button:last-child').click();
     find('.ab-gallery .ab-btn').click();
     checkDialog('portfolio selection');
     test(!find('.ab-gallery').open && find('[data-ab-case]').textContent.includes('шкафом'),'gallery to request');
     test(!find('.ab-channel').hidden&&!find('.ab-channel input').disabled,'gallery channel choice');
     test(/[0-9]/.test(find('[data-calc-total]').textContent),'detailed estimate');
     closeDialog();
     projectsTab.click();
     checkTabs(true);
     const scope=mobile?'#mobile-menu':'.desktop-nav';
     if(mobile){
       find('.menu-toggle').click();
       for(const icon of ['.telegram-messenger','.max-messenger']){
         const link=find('#mobile-menu '+icon);
         test(link.offsetWidth>0&&link.href===find('header '+icon).href,'messenger in mobile menu '+icon);
       }
     }
     const menu=find(scope+' .ab-catalog');
     const trigger=menu.querySelector('summary');
     test(trigger.offsetWidth>32,'visible services trigger');
     trigger.click();
     test(menu.open,'open services menu');
     const links=[...menu.querySelectorAll('a')];
     test(links.length===servicePaths.length&&servicePaths.every(path=>links.some(a=>a.pathname===path&&a.offsetWidth>0)),'service links');
     test(links[1].pathname.endsWith('/teploe-osteklenie/')&&links[2].pathname.endsWith('/holodnoe-osteklenie/'),'warm and cold links');
     const panel=menu.querySelector('.ab-catalog-grid');
     const box=panel.getBoundingClientRect();
     test(panel.scrollWidth<=panel.clientWidth+1,'services panel width');
     if(mobile){
       const drawer=find(scope);
       test(drawer.scrollWidth<=drawer.clientWidth+1,'mobile navigation width');
     }else{
       test(box.left>=0&&box.right<=d.documentElement.clientWidth+1,'desktop navigation edges');
       fit('open desktop menu');
     }
     trigger.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
     test(!menu.open,'escape from services');
     if(mobile)find('.mobile-menu-close').click();
     log.textContent+=' '+frame.width+'px '+lines+' lines, CTA '+cta+'px.';
    }
    if(servicePortfolios!==servicePaths.length)throw Error('Expected a portfolio on each service page, got '+servicePortfolios);
    log.textContent+=' '+servicePaths.length+' services, '+servicePortfolios+' service portfolios, shared calculator and six quiz questions, portfolio tabs, gallery, project quotes, gift placement, both badges, modal validation, phone, Telegram, MAX, WhatsApp and SMS checked at every width.';
    // Exercise every stylesheet at every breakpoint, reusing the loaded documents.
    const screens=[...new Set(frames.map(f=>Number(f.width))),844,1101,1363,1920];
    const pages=[frames[0],...frames.filter(f=>f.hasAttribute('data-service')||f.hasAttribute('data-legal'))];
    let panelChecks=0,callbackChecks=0;
    const reviewPages=pages.filter(frame=>!frame.hasAttribute('data-legal'));
    if(servicePaths.length!==19||new Set(reviewPages.map(frame=>frame.contentWindow.location.pathname)).size!==20)
      throw Error('Expected the homepage and 19 services with reviews');
    for(const frame of pages){
      const doc=frame.contentDocument.documentElement;
      const callback=doc.querySelector('#callback-modal');
      const terms=callback?.querySelector('button[type="submit"] + label.consent');
      if(!terms||terms.nextElementSibling||!callback.querySelector('input[name=name][placeholder="Ваше имя"]')||
         !callback.querySelector('#callback-modal-description')||!terms.querySelector('input[name=consent]:required:checked')||
         !terms.querySelector('a[href$="/privacy/"]')||!terms.querySelector('a[href$="/consent/"]'))
        throw Error(frame.contentWindow.location.pathname+' callback consent must follow the submit button and finish the form');
      for(const px of screens){
        frame.width=String(px);
        frame.height=px===844?'390':'850';
        void frame.offsetWidth;
        if(frame.contentWindow.innerWidth!==px||doc.scrollWidth>doc.clientWidth+1){
          throw Error(frame.contentWindow.location.pathname+' '+px+'px: viewport '+frame.contentWindow.innerWidth+', overflow '+(doc.scrollWidth-doc.clientWidth));
        }
        if(frame===frames[0]){
          callback.showModal();
          const button=terms.previousElementSibling.getBoundingClientRect();
          const policy=terms.getBoundingClientRect();
          // The entrance animation scales client rects. Measure the input's unscaled layout height.
          const fields=Array.from(callback.querySelectorAll('.field input'));
          const bounds=fields.map(field=>field.getBoundingClientRect());
          if(!policy.width||button.bottom>policy.top+1||callback.offsetWidth>520||fields.length!==2||
             fields.some(field=>field.offsetHeight!==52)||bounds[0].bottom>bounds[1].top||bounds[1].bottom>button.top||
             callback.scrollWidth>callback.clientWidth+1||terms.scrollWidth>terms.clientWidth+1)
            throw Error('Callback layout at '+px+'px');
          callback.close();
          callbackChecks++;
          const buttons=Array.from(doc.querySelectorAll('.ab-work-filters button'));
          for(const btn of buttons){
            if(btn.offsetHeight<44||btn.scrollWidth>btn.clientWidth+1)throw Error('Filter button at '+px+'px: '+btn.textContent);
          }
          const rows=new Set(buttons.map(b=>b.offsetTop));
          if(rows.size!==(px<=720?2:1))throw Error('Filter rows at '+px+'px: '+rows.size);
        }
        const pvc=doc.querySelector('.pvc-grid');
        if(pvc){
          const columns=[...pvc.children].filter(t=>t.offsetTop===pvc.firstElementChild.offsetTop).length;
          if(columns!==Math.min(pvc.children.length,px<=767?2:3))throw Error('Service column count at '+px+'px: '+columns);
        }
        if(!frame.hasAttribute('data-legal')){
          checkTextGrid(frame);
          checkReviews(frame);
          const mini=doc.querySelector('.ab-mini');
          if(mini){
            for(const selector of ['.ab-mini-launch strong','#ab-mini-title']){
              if(mini.querySelector(selector)?.textContent.trim()!=='Светлана Зыкова')throw Error('Mini quiz name: '+selector);
            }
            if(mini.querySelector('.ab-mini-head small')?.textContent.trim()!=='Узнайте стоимость за 1 минуту')throw Error('Mini quiz subtitle');
          }
          const top=doc.querySelector('.finish-calc-topline');
          if(top){
            const groups=doc.querySelectorAll('.finish-calc-group');
            if(groups.length!==7)throw Error('Missing calculator panel');
            for(const group of groups){
              const style=frame.contentWindow.getComputedStyle(group);
              const outer=group.getBoundingClientRect();
              const tiles=Array.from(group.querySelectorAll('.finish-calc-option'),el=>el.getBoundingClientRect());
              const gaps=[
                Math.min(...tiles.map(r=>r.left))-outer.left-parseFloat(style.borderLeftWidth),
                outer.right-Math.max(...tiles.map(r=>r.right))-parseFloat(style.borderRightWidth),
                outer.bottom-Math.max(...tiles.map(r=>r.bottom))-parseFloat(style.borderBottomWidth)
              ];
              if(gaps.some(gap=>Math.abs(gap-12)>.6)||group.scrollWidth>group.clientWidth+1)
                throw Error(frame.contentWindow.location.pathname+' '+px+'px '+group.dataset.calcGroup+' expected 12px left/right/bottom, got '+gaps);
              if(frame===frames[0]){
                for(const name of group.querySelectorAll('.finish-calc-option>span:last-of-type')){
                  const line=parseFloat(frame.contentWindow.getComputedStyle(name).lineHeight);
                  if(!/[ -]/.test(name.textContent)&&name.getBoundingClientRect().height>line+1)
                    throw Error('Split calculator word at '+px+'px: '+name.textContent);
                }
              }
              panelChecks++;
            }
            for(const [field,group] of [['.finish-calc-gift',px<=700?'floor':'walls'],['[name=length]','exterior'],['[name=width]','lighting']]){
              const a=top.querySelector(field).getBoundingClientRect();
              const b=doc.querySelector('[data-calc-group="'+group+'"]').getBoundingClientRect();
              if(!a.width||Math.abs(a.left-b.left)>1||Math.abs(a.right-b.right)>1)
                throw Error(frame.contentWindow.location.pathname+' '+px+'px: calculator grid '+field);
            }
          }
        }
      }
    }
    log.textContent+=' Left-aligned headings and descriptions, full reviews and brand logos on '+reviewPages.length+' pages at every width.';
    log.textContent+=' Verified 12px left/right/bottom in '+panelChecks+' panels and callback consent at '+callbackChecks+' widths.';
    log.textContent+=' Checked '+pages.length+' pages at '+screens.length+' widths ('+screens.join(', ')+').';
    log.setAttribute('data-result','success');
   }catch(error){log.textContent+=' ERROR '+error.message;}
 });
}
export async function checkPreviewWidths(directory,base){
 const root=resolve(directory),profile=await mkdtemp(join(tmpdir(),'artbalkon-qa-'));
 // The parallel frames can exhaust Chromium's request queue. Read the actual
 // compiled icons once and embed them only in the loopback test responses.
 const icons=new Map();
 function withIcons(html){
   const pattern=/<img\b[^>]*?\ssrc="([^"]*\/assets\/(?:brands\/[\w.-]+|yandex-maps-rating-icon\.png|avito-rating-icon\.svg))"[^>]*>/g;
   return html.replace(pattern,(tag,src)=>{
     if(!src.startsWith(base+'assets/'))throw Error('Unexpected icon URL '+src);
     if(!icons.has(src)){
       const path=join(root,src.slice(base.length));
       icons.set(src,'data:'+types[extname(path)]+';base64,'+readFileSync(path).toString('base64'));
     }
     return tag.replace(src,icons.get(src)).replace('loading="lazy"','loading="eager"');
   });
 }
 const server=createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src 'self'; form-action 'none'");
  if(req.url==='/preview-check'){
   res.setHeader('Content-Type','text/html; charset=utf-8');
   const paths=Object.keys(faqRoutes).filter(path=>path!=='/').map(path=>base+path.slice(1));
   const homeFrames=widths.map(width=>`<iframe src="${base}" width="${width}" height="850" style="border:0"></iframe>`);
   const services=paths.map((path,index)=>`<iframe data-service src="${path}" width="${widths[index%widths.length]}" height="850" style="border:0"></iframe>`);
   const legal=['privacy/','consent/'].map(path=>`<iframe data-legal src="${base}${path}" width="375" height="850" style="border:0"></iframe>`);
   return res.end(`<!doctype html><meta charset="utf-8"><base href="${base}"><pre id="report"></pre>${homeFrames.join('')}${services.join('')}${legal.join('')}<script>(${verify.toString()})(${JSON.stringify(paths)})</script>`);
  }
  const route=new URL(req.url,'http://127.0.0.1').pathname;
  const file=resolve(root,route.slice(base.length)+(route.endsWith('/')?'index.html':''));
  if(req.method!=='GET'||!route.startsWith(base)||!file.startsWith(root+sep)){res.writeHead(404);res.end();return}
  try{
    const data=await readFile(file);
    const body=file.endsWith('.html')?withIcons(data.toString()):data;
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});
    res.end(body);
  }
  catch{res.writeHead(404);res.end()}
 });
 try{
   await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
   const url='http://127.0.0.1:'+server.address().port+'/preview-check';
   const {stdout}=await promisify(execFile)('google-chrome',['--headless','--disable-background-networking','--disable-dev-shm-usage','--disable-gpu','--no-first-run','--disable-extensions','--user-data-dir='+profile,'--virtual-time-budget=6500','--dump-dom',url],{timeout:60000,maxBuffer:2**21});
   const result=stdout.match(/<pre id="report"[^>]*>[^<]*<\/pre>/)?.[0]||'Chrome produced no report';
   console.log('Responsive homepage:',result);
   assert.match(result,/data-result="success"/,'Check preview layout and interactions: '+result);
 }finally{server.close();await rm(profile,{recursive:true,force:true,maxRetries:3})}
}
