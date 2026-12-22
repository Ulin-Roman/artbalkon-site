(()=>{
 const root=document.querySelector('#before-after');
 if(!root)return;
 const dialog=document.querySelector('.ab-gallery');
 if(!dialog)return;
 const make=(tag,cls,text)=>{
   const el=document.createElement(tag);
   el.className=cls;
   if(text)el.textContent=text;
   return el;
 };
 const control=(cls,label)=>{
   const el=make('button',cls);
   el.type='button';
   el.setAttribute('aria-label',label);
   return el;
 };
 function swipe(area,move){
   let start=null;
   area.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
   area.addEventListener('touchcancel',()=>{start=null});
   area.addEventListener('touchend',e=>{
     if(!start)return;
     const dx=e.changedTouches[0].clientX-start.clientX;
     const dy=e.changedTouches[0].clientY-start.clientY;
     start=null;
     if(Math.abs(dx)>Math.max(40,1.5*Math.abs(dy)))move(dx<0?1:-1);
   },{passive:true});
 }
 function mountAlbum(card,id){
   const service=card.querySelector('.before-after-compare');
   const pair=card.querySelector('.ab-pair');
   const main=service||pair||card.querySelector('.ab-photo');
   const request=card.querySelector('[data-ab-project]');
   const images=[...main.querySelectorAll('img')];
   const extra=card.querySelector('template');
   if(extra)images.push(...extra.content.querySelectorAll('img'));
   if(!images.length)return;
   const single=images.length===1;
   const frames=service?[...main.querySelectorAll('.before-after-preview>span')]:[];
   const name=service?service.dataset.title:request.dataset.abProject;
   const stage=make('div','ab-album-stage');
   const row=make('div','ab-thumbs');
   const badge=make('span','ab-count-photo');
   const label=make('span','ab-album-label');
   const left=control('ab-album-prev','Предыдущее фото');
   const right=control('ab-album-forward','Следующее фото');
   main.before(stage,row);
   stage.append(main,left,right,label,badge);
   if(single)left.hidden=right.hidden=badge.hidden=row.hidden=true;
   badge.setAttribute('aria-live','polite');
   badge.setAttribute('aria-atomic','true');
   row.setAttribute('role','group');
   row.setAttribute('aria-label','Фото проекта «'+name+'»');
   if(service){
     const title=make('h3','ab-project-name',name);
     main.querySelector('.before-after-title').remove();
     row.after(title);
     frames.reverse();
     images.reverse();
     card.querySelector('.before-after-lead').classList.add('ab-btn');
   }else if(!pair){
     main.querySelector('span').remove();
   }
   const labels=images.map((img,i)=>service?['После','До'][i]:pair?(['До','После'][i]||'Другой ракурс'):img.dataset.stage);
   let current=0;
   // Give thumbnail clones a predictable size even before the grid is laid out.
   const thumbSizes='(max-width:767px) 22vw, 155px';
   if(service&&images[1]?.srcset)images[1].sizes=thumbSizes;
   const thumbs=single?[]:images.map((img,i)=>{
     const thumb=control('ab-thumb','Фото '+(i+1)+' из '+images.length+'. '+img.alt);
     const small=img.cloneNode();
     small.alt='';
     small.loading='lazy';
     if(small.srcset)small.sizes=thumbSizes;
     thumb.append(small);
     thumb.addEventListener('click',()=>select(i));
     row.append(thumb);
     return thumb;
   });
   if(service){
     const compare=make('button','ab-project-info ab-compare-link','Сравнить');
     compare.type='button';
     compare.setAttribute('aria-label',service.getAttribute('aria-label'));
     // The existing comparison handler uses the original button and project deep link.
     let comparing=false;
     compare.addEventListener('click',()=>{
       comparing=true;
       try{service.click()}finally{comparing=false}
     });
     service.addEventListener('click',e=>{
       if(comparing)return;
       e.stopPropagation();
       openGallery();
     });
     row.append(compare);
   }
   function select(index){
     current=(index+images.length)%images.length;
     // Keep a single row of four previews, including on the last page of a long album.
     const start=Math.min(Math.floor(current/4)*4,Math.max(0,thumbs.length-4));
     thumbs.forEach((thumb,i)=>{
       thumb.hidden=i<start||i>=start+4;
       thumb.setAttribute('aria-pressed',String(i===current));
     });
     if(service){
       if(images[current].srcset)images[current].sizes='(max-width:767px) 92vw, (max-width:1513px) 46vw, 652px';
       service.setAttribute('aria-label','Увеличить фото «'+name+'». '+labels[current]);
       service.setAttribute('aria-haspopup','dialog');
       frames.forEach((f,i)=>f.setAttribute('aria-hidden',String(i!==current)));
     }else{
       const button=pair?pair.querySelector('.ab-photo'):main;
       const previous=button.querySelector('img');
       // Keep the original lazy cover attached during initialisation.
       if(previous!==images[current]){
         const photo=images[current].cloneNode();
         if(photo.srcset)photo.sizes='(max-width:767px) 92vw, (max-width:1513px) 46vw, 652px';
         previous.replaceWith(photo);
       }
       button.setAttribute('aria-label','Увеличить фото '+(current+1)+' из '+images.length+'. '+name);
     }
     badge.textContent=(current+1)+' / '+images.length;
     label.textContent=labels[current]||'';
   }
   if(pair){
     pair.querySelector('.ab-photo span').remove();
     pair.querySelector('.ab-photo:last-child').remove();
   }
   const move=delta=>select(current+delta);
   left.addEventListener('click',()=>move(-1));
   right.addEventListener('click',()=>move(1));
   if(!single)swipe(main,move);
   card.addEventListener('keydown',e=>{
     if(single||e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
     if(!e.target.closest('.ab-thumb')&&!stage.contains(e.target))return;
     e.preventDefault();
     move(e.key==='ArrowLeft'?-1:1);
     if(row.contains(e.target))thumbs[current].focus({preventScroll:true});
   });
   if(request){
     const heading=make('div','ab-project-heading');
     const title=card.querySelector('h3');
     const more=make('button','ab-project-info','Подробнее');
     const text=card.querySelector('p');
     text.id='ab-description-'+id;
     text.hidden=true;
     more.type='button';
     more.setAttribute('aria-controls',text.id);
     more.setAttribute('aria-expanded','false');
     more.addEventListener('click',()=>{
       text.hidden=!text.hidden;
       more.setAttribute('aria-expanded',String(!text.hidden));
       more.textContent=text.hidden?'Подробнее':'Свернуть';
     });
     title.before(heading);
     heading.append(title,more);
     card.querySelector('.ab-photo').addEventListener('click',openGallery);
   }
   function openGallery(){
     openViewer({name,images,labels,select,current,request:request||card.querySelector('.before-after-lead')});
   }
   card.classList.add('ab-album');
   select(0);
 }
 // Only wire up the visible batch. The shared show-more handler unhides
 // service cards on the button before the click reaches this section.
 function mountVisibleServices(){
   root.querySelectorAll('.before-after-card:not([hidden]):not(.ab-album)').forEach(mountAlbum);
 }
 if(!root.querySelector('#ab-comparisons'))mountVisibleServices();
 if(root.querySelector('[data-before-after-more]'))root.addEventListener('click',event=>{
   if(event.target.closest('[data-before-after-more]'))mountVisibleServices();
 });
 if(root.classList.contains('ab-works')){

   const tabList=root.querySelector('.ab-work-tabs');
   const tabs=[...tabList.querySelectorAll('[role="tab"]')];
   const projects=[...root.querySelectorAll('.ab-tg-work')];
   const more=root.querySelector('.ab-more');
   const projectPanel=root.querySelector('#ab-projects');
   const links=root.querySelector('.ab-work-links');
   const filters=root.querySelector('.ab-work-filters');
   const batch=4;
   let matching=projects;
   let visible=0;

   function updateActions(){
     more.hidden=visible===matching.length;
     if(links)links.hidden=!projectPanel.hidden&&!more.hidden;
   }
   function selectTab(selected){
     for(const tab of tabs){
       const isCurrent=tab===selected;
       tab.setAttribute('aria-selected',String(isCurrent));
       tab.tabIndex=isCurrent?0:-1;
       document.getElementById(tab.getAttribute('aria-controls')).hidden=!isCurrent;
     }
     if(filters)filters.hidden=projectPanel.hidden;
     if(projectPanel.hidden){
       mountVisibleServices();
       root.querySelectorAll('.ab-work:not(.ab-album)').forEach((card,i)=>mountAlbum(card,'pair-'+i));
     }
     updateActions();
   }
   function showMore(){
     const next=matching.slice(visible,visible+batch);
     for(const card of next){
       card.hidden=false;
       // Reuse the same album, selected photo and unique description ID across filters.
       if(!card.classList.contains('ab-album'))mountAlbum(card,projects.indexOf(card));
     }
     visible+=next.length;
     if(filters)filters.querySelector('[role="status"]').textContent='Показано '+visible+' из '+matching.length;
     updateActions();
   }
   if(projects.length){
     showMore();
     if(filters){
       const buttons=filters.querySelectorAll('button');
       for(const button of buttons)button.addEventListener('click',()=>{
         if(button.getAttribute('aria-pressed')==='true')return;
         for(const option of buttons)option.setAttribute('aria-pressed',String(option===button));
         for(const card of matching.slice(0,visible))card.hidden=true;
         matching=button.value?projects.filter(card=>card.querySelector('[data-ab-project]').dataset.abService===button.value):projects;
         visible=0;
         showMore();
       });
     }
     // Keep shared comparison links and browser history on the matching panel.
     function restoreComparison(){
       const id=new URL(location.href).searchParams.get('case');
       if(id&&[...root.querySelectorAll('[data-case]')].some(card=>card.dataset.case===id))selectTab(tabs[1]);
     }
     selectTab(tabs[0]);
     if(root.querySelector('[data-case]')){
       restoreComparison();
       window.addEventListener('popstate',restoreComparison);
     }
     tabList.hidden=false;
     tabs.forEach((tab,i)=>{
       tab.addEventListener('click',()=>selectTab(tab));
       tab.addEventListener('keydown',event=>{
         if(event.altKey||event.metaKey||event.ctrlKey)return;
         const next={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
         if(next===undefined)return;
         event.preventDefault();
         selectTab(tabs[next]);
         tabs[next].focus({preventScroll:true});
       });
     });
     more.addEventListener('click',event=>{
       const firstNew=matching[visible];
       showMore();
       if(!event.detail||more.hidden)firstNew?.querySelector('.ab-photo').focus({preventScroll:true});
     });
   }
 }

 const stage=dialog.querySelector('.ab-gallery-image');
 const counter=dialog.querySelector('.ab-counter');
 const status=dialog.querySelector('.ab-gallery-status');
 const nav=dialog.querySelector('.ab-gallery-nav');
 const [previous,next]=nav.querySelectorAll('button');
 const zoom=dialog.querySelector('.ab-zoom');
 const play=dialog.querySelector('.ab-play');
 const grid=dialog.querySelector('.ab-grid-toggle');
 const rail=dialog.querySelector('.ab-gallery-thumbs');
 const quote=dialog.querySelector('.ab-gallery-quote');
 let album,active=0,playing=false,timer,drag=null,zoomed=false,dx=0,dy=0;

 function state(button,pressed,label){
   button.setAttribute('aria-pressed',String(pressed));
   button.setAttribute('aria-label',label);
   button.title=label;
 }
 function pan(x,y){
   const img=stage.firstElementChild;
   const scale=Math.max(1.5,Math.min(3,img.naturalWidth/Math.max(1,img.offsetWidth)));
   const clamp=(n,limit)=>Math.min(limit,Math.max(-limit,n));
   dx=clamp(x,Math.max(0,(img.offsetWidth*scale-stage.clientWidth)/2));
   dy=clamp(y,Math.max(0,(img.offsetHeight*scale-stage.clientHeight)/2));
   img.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')';
 }
 function setZoom(on,x=0,y=0){
   const img=stage.firstElementChild;
   if(on&&!img?.naturalWidth)return;
   zoomed=on;
   drag=null;
   stage.classList.toggle('ab-zoomed',on);
   state(zoom,on,on?'Уменьшить фото':'Увеличить фото');
   if(img){
     img.setAttribute('aria-pressed',String(on));
     img.setAttribute('aria-label',zoom.title+' — '+img.alt);
   }
   if(on){
     setPlay(false);
     pan(x,y);
   }else stage.firstElementChild?.style.removeProperty('transform');
 }
 // Larsson's slideshow waits for the current photo instead of skipping slow downloads.
 function scheduleSlide(){
   clearTimeout(timer);
   const img=stage.firstElementChild;
   if(playing&&dialog.open&&!document.hidden&&img?.complete&&img.naturalWidth){
     timer=setTimeout(()=>show(active+1),4000);
   }
 }
 function setPlay(on){
   playing=on;
   if(on&&zoomed)setZoom(false);
   state(play,on,on?'Приостановить слайд-шоу':'Начать слайд-шоу');
   counter.setAttribute('aria-live',on?'off':'polite');
   scheduleSlide();
 }
 function highlight(){
   if(rail.hidden)return;
   for(const thumb of rail.children){
     thumb.removeAttribute('aria-current');
     thumb.setAttribute('aria-pressed','false');
   }
   const chosen=rail.children[active];
   if(!chosen)return;
   chosen.setAttribute('aria-current','true');
   chosen.setAttribute('aria-pressed','true');
   chosen.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 }
 function thumbs(on){
   rail.hidden=!on;
   dialog.classList.toggle('with-tiles',on);
   grid.setAttribute('aria-expanded',String(on));
   state(grid,on,on?'Скрыть миниатюры':'Показать миниатюры');
   if(on&&!rail.childElementCount)album.images.forEach((img,i)=>{
     const thumb=control('ab-gallery-thumb','Фото '+(i+1)+'. '+img.alt);
     thumb.title=(i+1)+' / '+album.images.length+' · '+img.alt;
     const small=img.cloneNode();
     small.alt='';
     small.loading='lazy';
     small.decoding='async';
     small.fetchPriority='low';
     if(small.srcset)small.sizes='(max-width:760px) 84px, 100px';
     thumb.append(small);
     thumb.addEventListener('click',()=>manual(i));
     rail.append(thumb);
   });
   if(on)highlight();
 }
 // Size the actual photo, keeping the backdrop clickable outside its edges.
 function fitReviewPhoto(){
   if(!album?.review)return;
   const source=album.images[active],img=stage.firstElementChild;
   const ratio=Number(source.getAttribute('width'))/Number(source.getAttribute('height'));
   if(!img||!Number.isFinite(ratio)||ratio<=0)return;
   img.style.aspectRatio=String(ratio);
   // The viewer's max-width:100% also fits narrow screens and the thumbnail rail.
   img.style.width=stage.clientHeight*ratio+'px';
 }
 function show(index){
   if(!dialog.open||!album)return;
   const {images,labels,select}=album;
   clearTimeout(timer);
   active=(index+images.length)%images.length;
   select?.(active);
   // A cloned thumbnail may keep its srcset density even after removing sizes.
   const source=images[active],img=new Image();
   img.alt=source.alt;
   img.fetchPriority='high';
   img.draggable=false;
   img.tabIndex=0;
   img.setAttribute('role','button');
   zoom.disabled=true;
   status.hidden=true;
   img.addEventListener('load',()=>{
     if(stage.firstElementChild!==img)return;
     status.hidden=true;
     zoom.disabled=false;
     scheduleSlide();
   });
   img.addEventListener('error',()=>{
     if(stage.firstElementChild!==img)return;
     setPlay(false);
     img.hidden=true;
     status.textContent='Не удалось загрузить фото. Перейдите к следующему кадру.';
     status.hidden=false;
   });
   img.src=source.src;
   const refocus=document.activeElement===stage.firstElementChild;
   stage.replaceChildren(img);
   fitReviewPhoto();
   setZoom(false);
   if(refocus)img.focus({preventScroll:true});
   if(img.complete&&img.naturalWidth){zoom.disabled=false;scheduleSlide()}
   const label=labels[active];
   counter.textContent=(active+1)+' / '+images.length+(label?' · '+label:'');
   highlight();
 }
 function manual(index){
   setPlay(false);
   show(index);
 }
 function openViewer(project){
   setPlay(false);
   album=project;
   active=album.current;
   dialog.querySelector('#ab-gallery-name').textContent=album.name;
   quote.hidden=!!album.review;
   quote.title=album.request?.textContent.trim()||'Рассчитать стоимость';
   quote.setAttribute('aria-label',quote.title);
   rail.replaceChildren();
   thumbs(false);
   nav.hidden=play.hidden=grid.hidden=counter.hidden=album.images.length<2;
   dialog.showModal();
   show(active);
 }
 for(const group of document.querySelectorAll('#reviews .review-photos')){
   const images=[...group.querySelectorAll('img')];
   const author=group.closest('.review-card').querySelector('.review-author strong').textContent;
   group.querySelectorAll('a').forEach((link,current)=>{
     link.setAttribute('aria-haspopup','dialog');
     link.addEventListener('click',event=>{
       if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
       event.preventDefault();
       openViewer({review:true,name:'Фотографии к отзыву · '+author,images,current,labels:[]});
     });
   });
 }
 if(root.classList.contains('pvc-works')){
   const tiles=[...root.querySelectorAll('.pvc-photo')];
   const images=tiles.map(tile=>tile.querySelector('img'));
   const more=root.querySelector('.pvc-more');
   const count=root.querySelector('.pvc-heading [role="status"]');
   const batch=tiles.filter(tile=>!tile.hidden).length;
   let visible=batch;
   more.hidden=visible>=tiles.length;
   more.addEventListener('click',()=>{
     const first=tiles[visible];
     visible=Math.min(visible+batch,tiles.length);
     tiles.slice(0,visible).forEach(tile=>{tile.hidden=false});
     more.hidden=visible===tiles.length;
     count.textContent=visible+' из '+tiles.length+' фото';
     first.focus({preventScroll:true});
   });
   tiles.forEach((tile,current)=>tile.addEventListener('click',event=>{
     if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
     event.preventDefault();
     openViewer({name:root.querySelector('h2').textContent.trim(),images,current,labels:[]});
   }));
 }
 previous.addEventListener('click',()=>manual(active-1));
 next.addEventListener('click',()=>manual(active+1));
 zoom.addEventListener('click',()=>setZoom(!zoomed));
 play.addEventListener('click',()=>setPlay(!playing));
 grid.addEventListener('click',()=>thumbs(rail.hidden));
 dialog.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||!album)return;
   if(e.target===stage.firstElementChild&&(e.key==='Enter'||e.key===' ')){
     e.preventDefault();
     setZoom(!zoomed);
     return;
   }
   if(album.images.length<2)return;
   const index={ArrowLeft:active-1,ArrowRight:active+1,Home:0,End:album.images.length-1}[e.key];
   if(index===undefined)return;
   e.preventDefault();
   manual(index);
   if(rail.contains(e.target))rail.children[active].focus({preventScroll:true});
 });
 // Use the same drag gesture for a slide at normal scale and a pan when zoomed.
 stage.addEventListener('pointerdown',e=>{
   if(e.button!==0||!e.isPrimary)return;
   setPlay(false);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx,dy,onPhoto:e.target.tagName==='IMG'};
   stage.setPointerCapture(e.pointerId);
 });
 stage.addEventListener('pointermove',e=>{
   if(zoomed&&drag?.id===e.pointerId)pan(drag.dx+e.clientX-drag.x,drag.dy+e.clientY-drag.y);
 });
 stage.addEventListener('pointercancel',()=>{drag=null});
 stage.addEventListener('pointerup',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const x=e.clientX-drag.x,y=e.clientY-drag.y;
   const {onPhoto}=drag;
   drag=null;
   if(!zoomed&&Math.abs(x)>Math.max(36,Math.abs(y)*1.3)){
     manual(active+(x<0?1:-1));
   }else if(Math.hypot(x,y)<8){
     if(zoomed)setZoom(false);
     else if(onPhoto){
       const rect=stage.getBoundingClientRect();
       setZoom(true,rect.left+rect.width/2-e.clientX,rect.top+rect.height/2-e.clientY);
     }else dialog.close();
   }
 });
 function resizeGallery(){
   if(!dialog.open)return;
   fitReviewPhoto();
   if(zoomed)pan(dx,dy);
   highlight();
 }
 if(typeof ResizeObserver==='function')new ResizeObserver(resizeGallery).observe(stage);
 else window.addEventListener('resize',resizeGallery);
 document.addEventListener('visibilitychange',scheduleSlide);
 dialog.querySelector('.ab-dismiss').addEventListener('click',()=>dialog.close());
 quote.addEventListener('click',()=>{
   const request=album.request;
   dialog.close();
   if(request)request.click();
   else if(root.hasAttribute('data-service-estimate'))root.dispatchEvent(new Event('gallery-estimate'));
   else location.hash='finishing-calculator';
 });
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{
   if(dialog.open)return;
   setPlay(false);
   setZoom(false);
   thumbs(false);
   album=null;
   stage.replaceChildren();
   rail.replaceChildren();
 });
})();
