export function bindMiniEstimate(root,phoneIsValid,track){
 if(!root||root.dataset.ready)return;
 root.dataset.ready='true';
 const topic=root.dataset.topic;
 const launch=root.querySelector('.ab-mini-launch');
 const panel=root.querySelector('dialog');
 const body=panel.querySelector('.ab-mini-body');
 const back=panel.querySelector('.ab-mini-back');
 const steps=[...panel.querySelectorAll('.ab-mini-step')];
 const progress=panel.querySelector('.ab-mini-progress');
 const form=panel.querySelector('form');
 const submit=form.querySelector('[type=submit]');
 const answers=[];
 let index=0,advanceTimer,started=false;
 function validate(){
  if(!submit.isConnected||submit.hasAttribute('aria-busy'))return;
  const {phone,consent}=form.elements;
  submit.disabled=!phoneIsValid(phone.value)||!consent.checked;
 }
 function review(){
  const summary=answers.map((answer,i)=>{
   const key=steps[i].dataset.question;
   if(key==='length')return answer==='Не знаю'?'Длина неизвестна':'Длина — '+answer.toLowerCase();
   if(key==='count')return answer==='Не знаю'?'Число проёмов неизвестно':'Проёмов — '+answer;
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
  launch.querySelector('small').textContent=!submit.isConnected?'Посмотреть статус':
   index?'Продолжить · Шаг '+(index+1)+' из '+steps.length:'6 вопросов за 1 минуту';
 }
 launch.addEventListener('click',()=>{
  launch.hidden=true;
  launch.setAttribute('aria-expanded','true');
  panel.show();
  track('quiz_open',{source:'mini_estimate'});
  display(index);
 });
 panel.addEventListener('click',e=>{
  const button=e.target.closest('[data-answer]');
  if(!button||!steps[index].contains(button))return;
  clearTimeout(advanceTimer);
  if(!started){track('quiz_start',{source:'mini_estimate'});started=true;}
  answers[index]=button.value;
  for(const item of steps[index].querySelectorAll('[data-answer]')){
   item.setAttribute('aria-pressed',String(item===button));
  }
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
  const gap=cookie&&innerWidth<980&&getComputedStyle(cookie).position==='fixed'&&!cookie.hidden?
   Math.max(0,innerHeight-cookie.getBoundingClientRect().top):0;
  document.documentElement.style.setProperty('--mini-gap',gap+'px');
  watchActions();
 }
 if(cookie&&window.ResizeObserver)new ResizeObserver(position).observe(cookie);
 // Keep the launcher clear of actions in the bottom right corner.
 let observer;
 function watchActions(){
  if(!window.IntersectionObserver)return;
  observer?.disconnect();
  const near=new Set();
  const inset=Math.max(0,innerHeight-115-(parseFloat(document.documentElement.style.getPropertyValue('--mini-gap'))||0));
  const left=Math.max(0,innerWidth-325);
  observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(entry.isIntersecting)near.add(entry.target);
    else near.delete(entry.target);
   }
   root.classList.toggle('ab-near-action',near.size>0);
  },{rootMargin:'-'+inset+'px 0px 0px -'+left+'px'});
  for(const action of document.querySelectorAll('[data-calc-request],main form:not(dialog form) [type=submit],main .quiz-option,main .project-estimate-option,main .project-estimate-gift,main input[type=tel]')){
   observer.observe(action);
  }
 }
 addEventListener('resize',position);
 position();
 root.hidden=false;
}
