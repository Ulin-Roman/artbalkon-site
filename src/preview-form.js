import './preview-portfolio.js';
import {phoneIsValid} from '../public/phone-mask.mjs';

function bindServiceMenu(menu,desktop){
 if(!menu)return;
 const trigger=menu.querySelector('summary');
 let hoverOpened=false,leaveTimer;
 function close(){
   clearTimeout(leaveTimer);
   hoverOpened=false;
   menu.open=false;
 }
 if(desktop){
   menu.addEventListener('pointerenter',e=>{
     clearTimeout(leaveTimer);
     if(e.pointerType==='mouse'&&!menu.open){
       hoverOpened=true;
       menu.open=true;
     }
   });
   menu.addEventListener('pointerleave',e=>{
     if(e.pointerType==='mouse'&&!menu.querySelector(':focus-visible')){
       leaveTimer=setTimeout(close,180);
     }
   });
   // The first click following a mouse hover should keep the links open.
   trigger.addEventListener('click',e=>{
     if(hoverOpened&&menu.open&&e.detail>0)e.preventDefault();
     hoverOpened=false;
   });
   menu.addEventListener('focusin',()=>clearTimeout(leaveTimer));
   menu.addEventListener('focusout',e=>{if(!menu.contains(e.relatedTarget))close()});
 }
 document.addEventListener('click',e=>{
   if(menu.open&&(!menu.contains(e.target)||e.target.closest('a')))close();
 });
 document.addEventListener('keydown',e=>{
   if(menu.open&&e.key==='Escape'){
     e.preventDefault();
     e.stopPropagation();
     close();
     trigger.focus({preventScroll:true});
   }
 },true);
 addEventListener('pageshow',close);
}
bindServiceMenu(document.querySelector('.desktop-nav .ab-catalog'),true);
bindServiceMenu(document.querySelector('.mobile-menu-links .ab-catalog'),false);

// Start the map at the new rendering scale after a device switch, not on scroll or toolbar resize.
const officeMap=document.querySelector('.contact-map');
if(officeMap){
 // The native lazy-load distance can reach the map during initial layout.
 // Observe the reserved map box after the page styles have loaded.
 const mapTemplate=officeMap.querySelector('template[data-office-map]');
 if(mapTemplate){
   const mount=()=>mapTemplate.replaceWith(mapTemplate.content.cloneNode(true));
   function observeMap(){
     if(!('IntersectionObserver' in window)){mount();return;}
     const observer=new IntersectionObserver(entries=>{
       if(!entries.some(entry=>entry.isIntersecting))return;
       observer.disconnect();
       mount();
     },{rootMargin:'480px 0px'});
     observer.observe(officeMap);
   }
   if(document.readyState==='complete')observeMap();
   else window.addEventListener('load',observeMap,{once:true});
 }
 const mobileLayout=matchMedia('(max-width:900px)');
 const widgetScale=()=>mobileLayout.matches?window.devicePixelRatio:0;
 let scale=widgetScale(),timer;
 function scheduleWidgets(){
   clearTimeout(timer);
   timer=setTimeout(()=>{
     if(scale===widgetScale())return;
     scale=widgetScale();
     const frame=officeMap.querySelector('iframe');
     if(frame)frame.replaceWith(frame.cloneNode(false));
   },180);
 }
 function watchDensity(){
   matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener('change',()=>{
     watchDensity();
     scheduleWidgets();
   },{once:true});
 }
 mobileLayout.addEventListener('change',scheduleWidgets);
 watchDensity();
}

const options=document.querySelector('#ab-quick');
const contact=document.querySelector('#ab-contact');
if(options&&contact){
 const form=contact.querySelector('form');
 const description=form.querySelector('[data-ab-case]');
 const summary=form.querySelector('[data-ab-summary]');
 const size=form.querySelector('[data-ab-size]');
 const lengthLabel=options.querySelector('[data-ab-length]');
 const nameInput=form.elements.namedItem('name');
 const number=form.elements.namedItem('phone');
 const consent=form.elements.namedItem('consent');
 const submit=form.querySelector('[type="submit"]');
 const get=name=>form.elements.namedItem(name).value;
 let project='',houseQuote=false;
 // A request from the cottage gallery describes the house, not the balcony controls.
 form.addEventListener('formdata',({formData})=>{
  if(!houseQuote)return;
  formData.set('object','Дом');
  formData.set('service','Остекление');
  formData.delete('length');
 });
 function summarize(){
  if(!submit.isConnected)return;
  const object=get('object')==='Не уверен'?'Балкон или лоджия':get('object');
  const service=get('service');
  const topic=options.dataset.abTopic;
  const length=get('length');
  lengthLabel.textContent='Примерная длина'+(object==='Балкон'?' балкона':object==='Лоджия'?' лоджии':'');
  const dimension=length==='Не знаю'?'Длину уточним на замере':'Длина — '+length.toLowerCase();
  summary.textContent=topic||(service==='Всё под ключ'?object+' под ключ':object+' · '+service.toLowerCase());
  size.textContent=houseQuote?'Дом · Остекление':topic?[object,service,dimension].join(' · '):dimension;
  description.hidden=!project;
  description.textContent=project?'По образцу «'+project+'»':'';
  form.elements.calculation.value=[summary.textContent,size.textContent,description.textContent,get('channel')].filter(Boolean).join(' · ');
 }
 function updateSubmit(){
  if(!submit.isConnected||submit.hasAttribute('aria-busy'))return;
  submit.disabled=!nameInput.value.trim()||!phoneIsValid(number.value)||!consent.checked;
 }
 options.addEventListener('change',e=>{
   if(['service','object'].includes(e.target.name))project='';
   summarize();
 });
 form.addEventListener('input',updateSubmit);
 form.addEventListener('change',updateSubmit);
 form.addEventListener('submit',summarize,true);
 const channels=form.querySelector('.ab-channel');
 channels.addEventListener('change',summarize);
 const [call,messenger]=channels.querySelectorAll('input');
 const contactHeading=contact.querySelector('h2');
 const defaultHeading=contactHeading.textContent;
 function openContact(route){
   if(contact.open)return;
   if(!submit.isConnected){contact.showModal();return}
   houseQuote=route==='estimate'&&options.hasAttribute('data-ab-cottage');
   const phone=route==='phone',chat=route==='messenger';
   channels.hidden=phone;
   channels.querySelector('legend').textContent=chat?'Куда отправить расчёт?':'Способ связи';
   call.closest('label').hidden=chat;
   call.disabled=chat;
   if(phone)call.checked=true;
   if(chat&&call.checked)messenger.checked=true;
   contactHeading.textContent=phone?'Рассчитаем цену по вашим параметрам по телефону':chat?'Рассчитаем цену по вашим параметрам и отправим в мессенджер':defaultHeading;
   summarize();
   updateSubmit();
   nameInput.autofocus=matchMedia('(pointer: fine)').matches;
   contact.showModal();
   contact.scrollTop=0;
 }
 // The full-screen gallery can request an individual quote without a separate CTA below the grid.
 document.querySelector('[data-service-estimate]')?.addEventListener('gallery-estimate',()=>openContact('estimate'));
 for(const button of options.querySelectorAll('.ab-next')){
   button.addEventListener('click',()=>openContact(button.dataset.abRoute));
 }
 contact.querySelector('.ab-close').addEventListener('click',()=>contact.close());
 contact.addEventListener('click',e=>{if(e.target===contact)contact.close()});
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-ab-project]');
  if(button){
    project=[button.dataset.abProject,button.dataset.abScope].filter(Boolean).join(' · ');
    form.elements.namedItem('object').value=button.dataset.abObject||'Балкон';
    form.elements.namedItem('service').value=button.dataset.abService;
    openContact('project');
  }
 });
 const expandTarget=()=>{
  if(location.hash!=='#complex-options')return;
  const question=document.querySelector('details#complex-options');
  if(!question)return;
  question.open=true;
  question.scrollIntoView({block:'start'});
 };
 const up=document.querySelector('#scroll-top');
 if(up&&typeof IntersectionObserver!=='undefined'){
   const visible=new Set();
   const observer=new IntersectionObserver(entries=>{
     for(const {isIntersecting,target} of entries){
       if(isIntersecting)visible.add(target);
       else visible.delete(target);
     }
     up.classList.toggle('ab-near-action',visible.size>0);
   });
   for(const action of document.querySelectorAll('.ab-request,.ab-album'))observer.observe(action);
 }
 addEventListener('hashchange',expandTarget);
 addEventListener('pageshow',()=>{summarize();expandTarget()});
 summarize();
}

function bindMiniEstimate(root,topic){
 const launch=root.querySelector('.ab-mini-launch');
 const subtitle=launch.querySelector('small'),greeting=subtitle.textContent;
 const panel=root.querySelector('dialog');
 const body=panel.querySelector('.ab-mini-body');
 const back=panel.querySelector('.ab-mini-back');
 const steps=[...panel.querySelectorAll('.ab-mini-step')];
 const progress=panel.querySelector('.ab-mini-progress');
 const form=panel.querySelector('form');
 const submit=form.querySelector('[type=submit]');
 const answers=[];
 let index=0,advanceTimer;
 function validate(){
  if(!submit.isConnected||submit.hasAttribute('aria-busy'))return;
  const {phone,consent}=form.elements;
  submit.disabled=!phoneIsValid(phone.value)||!consent.checked;
 }
 function review(){
  const summary=answers.map((answer,i)=>{
   const key=steps[i].dataset.question;
   if(key==='length')return answer==='Не знаю'?'Длина неизвестна':'Длина — '+answer.toLowerCase();
   return answer;
  });
  form.elements.calculation.value=[topic,...summary].filter(Boolean).join(' · ');
  form.querySelector('.ab-review').textContent=summary.join(' · ');
  validate();
 }
 function display(next){
  clearTimeout(advanceTimer);
  steps[index].hidden=true;
  index=next;
  const current=steps[index];
  if(current.dataset.question==='length'){
   current.querySelector('h3').textContent=answers[0]==='Лоджия'?'Какая длина лоджии?':
    answers[0]==='Балкон'?'Какая длина балкона?':'Какая примерная длина?';
  }
  if(index===steps.length-1&&submit.isConnected)review();
  current.hidden=false;
  back.hidden=!index||!submit.isConnected;
  const percent=Math.round((index+1)*100/steps.length);
  progress.querySelector('span').textContent='Шаг '+(index+1)+' из '+steps.length;
  progress.querySelector('strong').textContent=percent+'%';
  progress.querySelector('i').style.width=percent+'%';
  body.scrollTop=0;
  (current.querySelector('.thank-you')||current.querySelector('h3')).focus({preventScroll:true});
 }
 function collapse(){
  clearTimeout(advanceTimer);
  panel.close();
  launch.hidden=false;
  launch.setAttribute('aria-expanded','false');
  subtitle.textContent=!submit.isConnected?'Посмотреть статус':
   index?'Продолжить · Шаг '+(index+1)+' из '+steps.length:greeting;
 }
 launch.addEventListener('click',()=>{
  launch.hidden=true;
  launch.setAttribute('aria-expanded','true');
  panel.show();
  display(index);
 });
 function selectAnswer(i,value){
  answers[i]=value;
  for(const item of steps[i].querySelectorAll('[data-answer]')){
   item.setAttribute('aria-pressed',String(item.value===value));
  }
 }
 panel.addEventListener('click',e=>{
  const button=e.target.closest('[data-answer]');
  if(!button||!steps[index].contains(button))return;
  clearTimeout(advanceTimer);
  selectAnswer(index,button.value);
  advanceTimer=setTimeout(()=>display(index+1),160);
 });
 back.addEventListener('click',()=>{
  if(index&&submit.isConnected&&!submit.hasAttribute('aria-busy'))display(index-1);
 });
 panel.querySelector('.ab-mini-close').addEventListener('click',()=>{
  collapse();
  launch.focus({preventScroll:true});
 });
 document.addEventListener('keydown',e=>{
  if(panel.open&&e.key==='Escape'&&!e.defaultPrevented){
   collapse();
   launch.focus({preventScroll:true});
  }
 });
 document.addEventListener('pointerdown',e=>{
  if(panel.open&&!root.contains(e.target))collapse();
 });
 form.addEventListener('input',validate);
 form.addEventListener('change',validate);
 new MutationObserver(()=>{
  if(!submit.isConnected){
   back.hidden=true;
   steps[index].querySelector('h3').hidden=true;
   body.scrollTop=0;
  }
 }).observe(form,{childList:true});

 // Keep the launcher fixed while scrolling, above the mobile cookie notice.
 const cookie=document.querySelector('.cookie-notice');
 function position(){
  const gap=cookie&&innerWidth<880&&getComputedStyle(cookie).position==='fixed'&&!cookie.hidden?
   Math.max(0,innerHeight-cookie.getBoundingClientRect().top):0;
  document.documentElement.style.setProperty('--mini-gap',gap+'px');
 }
 if(cookie&&window.ResizeObserver)new ResizeObserver(position).observe(cookie);
 addEventListener('resize',position);
 position();
 root.hidden=false;
}
const miniEstimate=document.querySelector('.ab-mini');
if(miniEstimate&&options)bindMiniEstimate(miniEstimate,options.dataset.abTopic);
