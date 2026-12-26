import {previewHero,previewNav,servicePortfolio,miniQuestions,objectPhoto} from './preview-home.mjs';
import {renderServiceGallery} from './pvc-portfolio.mjs';
import {serviceGalleries} from './service-galleries.mjs';
import {retentionPopupStyles} from './retention-popup-styles.mjs';
import {newGlazingNavigation,newFinishingNavigation,showHeroPrices} from './landing-pages.mjs';
import {finishingCalculator} from './finishing-calculator.mjs';
import {buttonArrow as renderButtonArrow} from './button-arrow.mjs';
import {portfolioCaseId} from './portfolio-case-ids.mjs';
import {realismAfterAssets} from './portfolio-realism.mjs';
import {portfolioDisplayTitles} from './portfolio-titles.mjs';
import {beforeWeatherAssets} from './before-weather.mjs';
import {promotionDeadline} from '../public/promotion-month.mjs';
import yandexReviews from '../public/yandex-reviews.json' with {type:'json'};
import {company,prices,finishingWallRates,projects,beforeAfterProjects,serviceBeforeAfterProjects,services,serviceSeo,combinedHeroProject} from './content.mjs';
// The home page presents the turnkey service at its own canonical URL.
const serviceForPath=path=>services.find(service=>path==='/'?service.slug==='balkon-pod-klyuch':path===`/${service.slug}/`);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const headingWithLocation=value=>esc(value).replace(/в Москве и Московской области/g,'<span class="location-accent">в Москве и Московской области</span>');
export const projectDisplayTitle=p=>portfolioDisplayTitles[p.title]||p.title;
export const money=v=>v===null?'':`от ${v.toLocaleString('ru-RU')} ₽`;
export const arrow='<span aria-hidden="true">↗</span>';
const buttonArrow=renderButtonArrow();
const uiIconPaths={
 rain:'<path d="M7 15H6a4 4 0 0 1-.2-8 6 6 0 0 1 11.6 0A4 4 0 0 1 18 15h-1"/><path d="m8 18-1 2m5-2-1 2m5-2-1 2"/>',
 storage:'<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M3 7V3h18v4H3Z"/><path d="M9 11h6v3H9v-3Z"/>',
 coins:'<ellipse cx="9" cy="5" rx="6" ry="3"/><path d="M3 5v4c0 1.7 2.7 3 6 3m6-7v4M3 9v4c0 1.7 2.7 3 6 3M3 13v4c0 1.7 2.7 3 6 3"/><ellipse cx="16" cy="14" rx="5" ry="2.5"/><path d="M11 14v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4"/>',
 thermometer:'<path d="M9 14.5V5a3 3 0 0 1 6 0v9.5a5 5 0 1 1-6 0Z"/><path d="M12 7v11m6-11h2m-2 4h2"/><circle cx="12" cy="18" r="1.5" fill="currentColor" stroke="none"/>',
 chair:'<path d="M6 12V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v5M6 12h12"/><path d="M5 10a2 2 0 0 0-2 2v7h18v-7a2 2 0 0 0-4 0v3H7v-3a2 2 0 0 0-2-2Zm0 9v2m14-2v2"/>',
 sound:'<path d="M4 9h4l5-5v16l-5-5H4V9Zm12-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 ruler:'<path d="m16 3 5 5-13 13-5-5L16 3Z"/><path d="m14 5 2 2m-5 1 2 2m-5 1 2 2m-5 1 2 2"/>',
 contract:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"/><path d="M14 2v6h6m-12 7 3 3 5-5"/>',
 phoneOutline:'<path d="M4.5 2h3a2 2 0 0 1 2 1.7c.15 1.14.43 2.26.84 3.32a2 2 0 0 1-.46 2.1l-1.6 1.6a16.2 16.2 0 0 0 5 5l1.6-1.6a2 2 0 0 1 2.1-.46c1.06.41 2.18.69 3.32.84a2 2 0 0 1 1.7 2v3a2 2 0 0 1-2.2 2 19.5 19.5 0 0 1-17.3-17.3 2 2 0 0 1 2-2.2Z"/>',
 phone:'<path fill="currentColor" stroke="none" d="M6.62 10.79a15.46 15.46 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2Z"/>',
 mail:'<rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="m3 6 8 6a1.7 1.7 0 0 0 2 0l8-6"/>',
 calculator:'<rect x="4" y="2.5" width="16" height="19" rx="2"/><path d="M7.5 6.5h9M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h4"/>',
 chat:'<path stroke-width="2" d="M12 3C6.75 3 2.5 6.8 2.5 11.5c0 1.9.7 3.7 1.95 5.15L3 21l5.2-1.7c1.16.45 2.45.7 3.8.7 5.25 0 9.5-3.8 9.5-8.5S17.25 3 12 3Z"/><g fill="currentColor" stroke="none"><circle cx="7.5" cy="11.5" r="1.25"/><circle cx="12" cy="11.5" r="1.25"/><circle cx="16.5" cy="11.5" r="1.25"/></g>',
 trophy:'<path d="M8 4h8v4a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5a2 2 0 0 0 2 4h1M16 6h3a2 2 0 0 1-2 4h-1M12 12v4M8 20h8M10 16h4v4"/>',
 home:'<path d="m3 11 9-8 9 8v10H3V11Z"/><path d="M9 21v-6h6v6"/>',
 balcony:'<path d="M7 3h10v10H7V3Z"/><path d="M12 3v10"/><path d="M4 13h16"/><path d="m5 13 1 7h12l1-7"/><path d="M9 14v6M12 14v6M15 14v6"/><path d="M4 21h16"/>',
 shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
 arrowLeft:'<path d="M19 12H5m6-6-6 6 6 6"/>',
 arrowRight:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 arrowUp:'<path d="M12 19V5m-6 6 6-6 6 6"/>',
 chevronLeft:'<path d="m15 6-6 6 6 6"/>',
 chevronRight:'<path d="m9 6 6 6-6 6"/>'
};
const uiIcon=(name,extra='')=>`<svg class="ui-icon ${extra}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${uiIconPaths[name]}</svg>`;
const buttonIcon=label=>/рассчит|расч[её]т/i.test(label)?uiIcon('calculator','button-icon'):/звонок/i.test(label)?uiIcon('phone','button-icon'):/консультац/i.test(label)?uiIcon('chat','button-icon'):'';
const cleanPortfolioAssets={
 'project-goluboe':'before-after/after-05.jpg','project-goluboe.webp':'before-after/after-05.jpg',
 'project-moscow':'before-after/after-11.jpg','project-moscow.webp':'before-after/after-11.jpg',
 'project-khimki':'service-before-after/yandex-gallery/yandex-01-after.jpg','project-khimki.webp':'service-before-after/yandex-gallery/yandex-01-after.jpg'
};
const cleanPortfolioAsset=name=>cleanPortfolioAssets[name]||name;
const smallPictureAssets=new Set(['balcony-finishing.jpg','balcony-glazing.jpg','balcony-insulation.jpg','balcony-turnkey.jpg','hero-balcony-v2.webp','thermal','thermal.webp']);
const pictureAsset=(name,suffix='')=>{const cleanName=cleanPortfolioAsset(name);const match=cleanName.match(/^(.*)(\.[^.]+)$/);return match?`${match[1]}${suffix}${match[2]}`:`${cleanName}${suffix}.webp`;};
const uniqueImages=images=>images.filter((name,index,list)=>name&&list.indexOf(name)===index);
const serviceGallerySlides=service=>uniqueImages((serviceBeforeAfterProjects[service.slug]||[]).map(project=>project.after));

const glazingHeroImage='service-before-after/glazing-new-09-after.jpg';
const finishingHeroImage='service-before-after/renovation-loggia-12-after.webp';
const turnkeyHeroImage='service-before-after/furniture-interior-v2-02-after.webp';
export const homeHeroImage='home-reading-book-v5/hero.webp';
const coldGlazingHeroImage='cold-hero-sill-v2/hero.webp';
const warmGlazingHeroImage='service-before-after/renovation-loggia-02-after.webp';
const panoramicGlazingHeroImage='service-before-after/panoramic-glazing-after.jpg';
const frenchGlazingHeroImage='service-before-after/glazing-new-06-after.jpg';
const insulationHeroImage='insulation-worker-v1/hero.webp';
export const serviceHeroAsset=service=>pictureAsset(serviceGalleries[service.slug]?.photos[0][0]||({
 'osteklenie-balkonov':glazingHeroImage,'uteplenie-balkonov':insulationHeroImage,'osteklenie-i-otdelka-balkonov':combinedHeroProject.after,'otdelka-balkonov':finishingHeroImage,'balkon-pod-klyuch':turnkeyHeroImage,'holodnoe-osteklenie':coldGlazingHeroImage,'teploe-osteklenie':warmGlazingHeroImage,'panoramnoe-osteklenie':panoramicGlazingHeroImage,'frantsuzskoe-osteklenie':frenchGlazingHeroImage
})[service.slug]||serviceGallerySlides(service)[0]||service.image);
export const button=(label,href='#quiz',extra='',withArrow=true,forceArrow=false)=>{const isConsultation=label==='Получить консультацию';const icon=isConsultation||extra.includes('button-no-icon')?'':buttonIcon(label);const showArrow=withArrow&&(!isConsultation||forceArrow);return href.endsWith('#quiz')?`<button class="button ${extra}" type="button" data-quiz-open>${icon}<span class="button-label">${label}</span>${showArrow?` ${buttonArrow}`:''}</button>`:href.endsWith('#callback')?`<button class="button ${extra}" type="button" data-callback-open>${icon}<span class="button-label">${label}</span>${showArrow?` ${buttonArrow}`:''}</button>`:`<a class="button ${extra}" href="${href}">${icon}<span class="button-label">${label}</span>${showArrow?` ${buttonArrow}`:''}</a>`;};
export function pic(name,alt,classes='',eager=false){const cleanName=cleanPortfolioAsset(name);const src=pictureAsset(cleanName);const responsive=smallPictureAssets.has(cleanName);const srcset=responsive?` srcset="/assets/${pictureAsset(cleanName,'-small')} 480w, /assets/${src} 1000w" sizes="(max-width: 640px) calc(100vw - 40px), (max-width: 1000px) 50vw, 600px"`:'';return `<img class="${classes}" src="/assets/${src}"${srcset} width="1000" height="1100" loading="${eager?'eager':'lazy'}" ${eager?'fetchpriority="high"':''} decoding="async" alt="${esc(alt)}">`;}
// Lazy images retain valid sources without a request before they are shown.
const imagePlaceholder=(width,height)=>`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"></svg>`)}`;
const deferredSlide=(name,alt)=>`<img class="hero-image" src="${imagePlaceholder(1000,1100)}" data-src="/assets/${pictureAsset(name)}" width="1000" height="1100" loading="lazy" decoding="async" aria-hidden="true" alt="${esc(alt)}">`;
const serviceHeroSlideshow=(service,{home=false}={})=>{
 if(home)return `<div class="landing-photo"><img class="hero-image is-active" src="/assets/${pictureAsset(homeHeroImage)}" width="784" height="1168" loading="eager" fetchpriority="high" decoding="async" alt="Девушка читает книгу на балконе с книжными полками и скамьёй"></div>`;
 const slides=serviceGallerySlides(service);
 if(service.landingVariant)return `<div class="landing-photo"><img class="hero-image is-active" src="/assets/${pictureAsset(service.image)}" width="768" height="1024" loading="eager" fetchpriority="high" decoding="async" alt="${esc(projectDisplayTitle(serviceBeforeAfterProjects[service.slug][0]))}"></div>`;
 if(service.slug==='osteklenie-balkonov')return `<div class="landing-photo">${pic(glazingHeroImage,`${service.title} — остеклённый балкон с выносом в кирпичном доме ArtBalkon`,'hero-image is-active',true)}</div>`;
 if(service.slug==='osteklenie-i-otdelka-balkonov')return `<div class="landing-photo">${pic(combinedHeroProject.after,combinedHeroProject.title,'hero-image is-active',true)}</div>`;
 if(service.slug==='otdelka-balkonov')return `<div class="landing-photo">${pic(finishingHeroImage,`${service.title} — фотография готовой отделки лоджии ArtBalkon`,'hero-image is-active',true)}</div>`;
 if(service.slug==='balkon-pod-klyuch')return `<div class="landing-photo">${pic(turnkeyHeroImage,`${service.title} — готовый балкон с рабочим кабинетом ArtBalkon`,'hero-image is-active',true)}</div>`;
 if(service.slug==='holodnoe-osteklenie')return `<div class="landing-photo">${pic(coldGlazingHeroImage,`${service.title} — лоджия с раздвижными окнами ArtBalkon`,'hero-image is-active',true)}</div>`;
 if(service.slug==='teploe-osteklenie')return `<div class="landing-photo">${pic(warmGlazingHeroImage,`${service.title} — тёплая лоджия со светлой отделкой ArtBalkon`,'hero-image is-active',true)}</div>`;
 if(service.slug==='panoramnoe-osteklenie')return `<div class="landing-photo">${pic(panoramicGlazingHeroImage,`${service.title} — панорамное остекление выступающего балкона ArtBalkon`,'hero-image is-active',true)}</div>`;
 if(service.slug==='frantsuzskoe-osteklenie')return `<div class="landing-photo">${pic(frenchGlazingHeroImage,`${service.title} — пример французского остекления балкона от пола до потолка`,'hero-image is-active',true)}</div>`;
 if(service.slug==='uteplenie-balkonov')return `<div class="landing-photo">${pic(insulationHeroImage,'Мастер монтирует утеплитель ПЕНОПЛЭКС на лоджии','hero-image is-active',true)}</div>`;
 return `<div class="landing-photo hero-slideshow" data-hero-slider>${slides.map((name,index)=>index===0
  ?pic(name,`${service.title} — ${service.slug==='mebel-dlya-balkona'?'мебель на заказ':'фотография из портфолио ArtBalkon'}`,'hero-image is-active',true)
  :deferredSlide(name,`${service.title} — пример готового решения ArtBalkon`)).join('')}</div>`;
};
export const brand=()=>`<a class="brand" href="/" aria-label="ArtBalkon — перейти на главную страницу"><img class="brand-logo" src="/assets/artbalkon-logo.svg?v=20261009-sharp" width="461" height="172" alt="АртБалкон — остекление и отделка"></a>`;
const headerMessengers=extra=>`<div class="header-messengers ${extra||''}" role="group" aria-label="Написать в мессенджер"><a class="header-messenger telegram-messenger" href="${company.telegram}" target="_blank" rel="noopener" data-event="telegram_click" aria-label="Написать в Telegram"><img src="/assets/telegram-logo.svg" width="128" height="128" alt="Telegram"></a><a class="header-messenger max-messenger" href="${company.max}" target="_blank" rel="noopener" aria-label="Написать в MAX"><img src="/assets/optimized/max-app-icon-128.webp" width="128" height="128" alt="MAX"></a></div>`;
const socialIconLinks=extra=>`<div class="social-icon-links ${extra||''}" role="group" aria-label="Связаться в мессенджерах"><a class="social-icon-link social-icon-telegram" href="${company.telegram}" target="_blank" rel="noopener" data-event="telegram_click" aria-label="Написать в Telegram"><img src="/assets/telegram-logo.svg" width="128" height="128" alt="Telegram"></a><a class="social-icon-link social-icon-max" href="${company.max}" target="_blank" rel="noopener" aria-label="Написать в MAX"><img src="/assets/optimized/max-app-icon-128.webp" width="128" height="128" alt="MAX"></a><a class="social-icon-link social-icon-vk" href="${company.vk}" target="_blank" rel="noopener" aria-label="Открыть ВКонтакте"><img src="/assets/vk-logo.svg" width="48" height="48" alt="ВКонтакте"></a></div>`;
const headerNavigation=path=>{
 if(path==='/')return [['Главная','/'],['Наши работы','#before-after'],['Отзывы','#reviews'],['Контакты','#contacts']];
 if(services.some(service=>path===`/${service.slug}/`))return [['Главная','/'],['Наши работы','#before-after'],['Отзывы','#reviews'],['Контакты','#contacts']];
 if(path==='/nashi-raboty/')return [['Главная','/'],['Наши работы','/#before-after'],['Получить консультацию','#quiz'],['Контакты','#contacts']];
 if(path.startsWith('/nashi-raboty/'))return [['Главная','/'],['Все работы','/nashi-raboty/'],['Получить консультацию','#quiz'],['Контакты','#contacts']];
 return [['Главная','/'],['Наши работы','/#before-after'],['Получить консультацию','#quiz']];
};
const glazingNavigation=()=>`<div class="nav-service-group"><a class="nav-glazing-link" href="/osteklenie-balkonov/">Остекление</a><details class="nav-services"><summary aria-label="Подразделы: Остекление"><svg viewBox="0 0 12 8" width="10" height="7" aria-hidden="true"><path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></summary><div class="nav-services-panel">${[['Холодное остекление','holodnoe-osteklenie'],['Тёплое остекление','teploe-osteklenie'],['Панорамное остекление','panoramnoe-osteklenie'],['Французское остекление','frantsuzskoe-osteklenie'],...newGlazingNavigation,['Остекление домов','osteklenie-kottedzhej']].map(([label,slug])=>`<a href="/${slug}/">${label}</a>`).join('')}</div></details></div>`;
const finishingNavigation=()=>`<div class="nav-service-group"><a href="/otdelka-balkonov/">Отделка</a><details class="nav-services nav-finishing"><summary aria-label="Подразделы: Отделка"><svg viewBox="0 0 12 8" width="10" height="7" aria-hidden="true"><path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></summary><div class="nav-services-panel">${newFinishingNavigation.map(([label,slug])=>`<a href="/${slug}/">${label}</a>`).join('')}</div></details></div>`;
const repairNavigation=()=>`<div class="nav-service-group"><a class="nav-repair-link" href="/osteklenie-i-otdelka-balkonov/">Под ключ</a><details class="nav-services nav-repair"><summary aria-label="Подразделы: Под ключ"><svg viewBox="0 0 12 8" width="10" height="7" aria-hidden="true"><path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></summary><div class="nav-services-panel"><a href="/obedinenie-balkona-s-komnatoj/">Объединение с комнатой</a></div></details></div>`;
const headerSectionHashes=new Set(['#before-after','#reviews','#contacts']);
const headerNavigationMarkup=items=>items.map(([label,href],index)=>{
 if(href==='/osteklenie-i-otdelka-balkonov/')return repairNavigation();
 if(href==='/otdelka-balkonov/')return finishingNavigation();
 if(href==='#quiz')return `<button class="nav-quiz-trigger" type="button" data-quiz-open>${label}</button>`;
 const section=headerSectionHashes.has(href);
 const classes=[label==='Наши работы'?'nav-page-start':'',section?'nav-section-link':'',section&&!headerSectionHashes.has(items[index-1]?.[1])?'nav-section-start':''].filter(Boolean).join(' ');
 return `<a${classes?` class="${classes}"`:''} href="${href}">${label}</a>`;
}).join('');
const renderEmailLink=(icon='')=>`<a class="contact-email" href="mailto:${company.email}">${icon}${company.email}</a>`;
const emailLink=renderEmailLink();
export function header(path='/',preview=false){
 const statusDot='<span class="phone-link-icon phone-status-dot" data-phone-status aria-hidden="true"></span>';
 const hours=preview?'<span class="header-hours">Ежедневно с 9:00 до 21:00</span>':'';
 const direct=`<span class="header-direct"><a class="phone" data-event="phone_click" href="tel:${company.tel}">${preview?uiIcon('phoneOutline','header-phone-icon'):statusDot}<span>${company.phone}</span></a>${hours}</span>`;
 const navigation=[['Отделка','/otdelka-balkonov/'],['Под ключ','/osteklenie-i-otdelka-balkonov/'],['Утепление','/uteplenie-balkonov/'],...headerNavigation(path).filter(([label])=>!['Главная','Услуги'].includes(label))];
 const navigationMarkup=preview?previewNav(path):glazingNavigation()+headerNavigationMarkup(navigation),callbackHref=['/privacy/','/consent/','/404.html'].includes(path)?'/#callback':'#callback';
 const mobileNav=preview?previewNav(path,{mobile:true}):navigationMarkup;
 const mobilePhoneIcon=preview?uiIcon('phoneOutline','menu-phone-icon'):statusDot;
 const mobileEmail=preview?renderEmailLink(uiIcon('mail','menu-mail-icon')):emailLink;
 return `<a class="skip-link" href="#main">Перейти к содержанию</a><header class="site-header"><div class="container header-inner">${brand(path)}<nav class="desktop-nav" aria-label="Основная навигация">${navigationMarkup}</nav><div class="header-contact">${preview?headerMessengers()+direct:direct+headerMessengers()}</div>${button('Заказать звонок',callbackHref,'button-small header-cta',false)}<button class="menu-toggle" aria-label="Открыть меню" aria-expanded="false" aria-controls="mobile-menu"><span></span><span></span><span></span></button></div></header><div class="mobile-menu-backdrop" data-mobile-menu-close hidden></div><nav id="mobile-menu" class="mobile-menu" aria-label="Мобильная навигация" hidden><div class="mobile-menu-head">${brand(path)}<button class="mobile-menu-close" type="button" data-mobile-menu-close aria-label="Закрыть меню">×</button></div><div class="mobile-menu-links">${mobileNav}</div><div class="mobile-menu-contact"><a class="mobile-menu-phone" data-event="phone_click" href="tel:${company.tel}">${mobilePhoneIcon}<span>${company.phone}</span></a>${mobileEmail}${headerMessengers('mobile-menu-messengers')}</div>${button('Заказать звонок',callbackHref,'',false)}<p class="mobile-menu-note">Остекление, утепление и отделка балконов и лоджий в Москве и области</p></nav>`;
}
const landingTrust=()=>`<div class="landing-trust landing-utp" role="group" aria-label="Преимущества ArtBalkon"><div class="trust-item">${uiIcon('ruler','trust-icon')}<div class="trust-copy"><strong>0 ₽</strong><span>Замер и расчёт сметы</span></div></div><div class="trust-item">${uiIcon('contract','trust-icon')}<div class="trust-copy"><strong>Без доплат</strong><span>Стоимость фиксируем в договоре</span></div></div><div class="trust-item">${uiIcon('shield','trust-icon')}<div class="trust-copy"><strong>До 5 лет</strong><span>Гарантия по договору</span></div></div></div>`;
const companyTrust=()=>`<div class="landing-trust company-trust" role="group" aria-label="ArtBalkon в цифрах"><div class="trust-item">${uiIcon('trophy','trust-icon')}<div class="trust-copy"><strong>15 лет</strong><span>опыта команды</span></div></div><div class="trust-item">${uiIcon('balcony','trust-icon')}<div class="trust-copy"><strong>1 250+</strong><span>готовых проектов</span></div></div><div class="trust-item">${uiIcon('shield','trust-icon')}<div class="trust-copy"><strong>до 5 лет</strong><span>гарантии по договору</span></div></div></div>`;
const campaignOffer=()=>'<!-- campaign-offer-slot -->';
const thermalInspectionSection=()=>`<section class="container thermal-section reveal"><div class="thermal-photo">${pic('thermal','Проверка утеплённого балкона тепловизором зимой')}</div><div class="thermal-copy"><h2>Проверка тепловизором</h2><p class="explanatory-subtitle">Покажем на экране тепловизора, есть ли холодные участки на стенах, в углах и вокруг окон.</p><div class="thermal-condition"><span aria-hidden="true">✳</span><p>Проверку проводим только зимой и только при заказе полного комплекса работ по остеклению, утеплению и отделке балкона или лоджии.</p></div>${button('Замер и выезд бесплатно')}</div></section>`;
const thermalInspectionServiceSlugs=new Set([
 'uteplenie-balkonov',
 'teploe-osteklenie',
 'balkon-pod-klyuch'
]);
const thermalInspectionForService=service=>thermalInspectionServiceSlugs.has(service.slug)?thermalInspectionSection():'';
const qualityAssetReplacements={
 'service-before-after/room-integration-1-after-hq.webp':'concept-turnkey.jpg',
 'service-before-after/room-integration-2-after-hq.webp':'concept-room.jpg',
 'service-before-after/room-integration-3-after-hq.webp':'concept-finishing.jpg',
 'service-before-after/room-integration-4-after-hq.webp':'card-turnkey.webp',
 'service-before-after/room-integration-5-after-hq.webp':'finishing-original-minimal-4.jpg',
 'service-before-after/room-integration-6-after-hq.webp':'finishing-original-scandi-1.jpg',
 'service-before-after/room-integration-7-after-hq.webp':'finishing-original-scandi-3.jpg',
 'service-before-after/room-integration-8-after-hq.webp':'finishing-original-scandi-4.jpg',
 'service-before-after/room-integration-9-after-hq.webp':'finishing-original-loft-3.jpg',
 'service-before-after/room-integration-10-after-hq.webp':'finishing-original-eco-1.jpg',
 'service-before-after/room-integration-11-after-hq.webp':'concept-electrics.jpg',
 'service-before-after/room-integration-12-after-hq.webp':'finishing-original-eco-2.jpg',
 'service-before-after/cottage-glazing-6-after-hq.webp':'concept-roof.jpg',
 'service-before-after/cottage-glazing-9-after-hq.webp':'concept-cottage.jpg'
};
const beforeAfterAsset=file=>{const normalized=file.includes('/')?file:`before-after/${file}`;return qualityAssetReplacements[normalized]||normalized;};
const afterPhotoAsset=file=>realismAfterAssets[beforeAfterAsset(file)]||beforeAfterAsset(file);
const beforePhotoAsset=file=>file==='before-daytime/before-020.webp'?'glazing-corrections-v2/glazing-before-4.webp':beforeWeatherAssets[file]||beforeAfterAsset(file);
const softToneAfterAssets=new Set([
 'home-liked-works-v1/work1_relax_corner-added-handle-v4-after.webp',
 'home-liked-works-v1/work5-after-photoreal-v5.webp',
 'service-gallery-v2/combined-room-04.png',
 'portfolio-diverse-v4/osteklenie-kottedzhej-2-glazing-fixed-after.webp'
]);
const beforeAfterSection=(items=beforeAfterProjects,{serviceTitle='',photoCards=false,previewSlug=''}={})=>{
 const furnitureGallery=items.length>0&&items.every(p=>p.stage==='furniture'&&p.builtIn);
 const orderedItems=[...items].sort((a,b)=>Number(beforeAfterAsset(b.after)==='before-after/after-13.jpg')-Number(beforeAfterAsset(a.after)==='before-after/after-13.jpg'));
 // Reorder only these portfolio cards; keep the service hero slideshow unchanged.
 if(items===serviceBeforeAfterProjects['obedinenie-balkona-s-komnatoj']){
  const selectedTitles=[
   'Объединение лоджии и комнаты с рабочей зоной',
   'Объединение лоджии с кухней у стойки',
   'Объединение балкона с комнатой у кресла'
  ];
  const selectedIndices=selectedTitles.map(title=>orderedItems.findIndex(project=>project.title===title));
  if(selectedIndices.some(index=>index<3))throw new Error('Selected room-combination works were not found after the first row');
  selectedIndices.forEach((index,firstIndex)=>{
   [orderedItems[firstIndex],orderedItems[index]]=[orderedItems[index],orderedItems[firstIndex]];
  });
 }
 const projectSubject=furnitureGallery?'балкона или лоджии':/лоджи/i.test(serviceTitle)?'лоджии':/балкон/i.test(serviceTitle)?'балкона':'балкона или лоджии';
 const sectionTitle='Наши работы';
 const gallerySubtitle='До и после';
 const cards=orderedItems.map((p,index)=>{
  const before=beforePhotoAsset(p.before),after=afterPhotoAsset(p.after);
  const beforeVisualized=Boolean(p.beforeVisualized||p.visualized),beforeReal=p.beforeReal??!beforeVisualized;
  const softTone=softToneAfterAssets.has(after)?' data-after-soft-tone':'';
  return `<article class="before-after-card reveal${p.newAngleSeries?' angle-comparison':''}${p.roofComparison?' roof-comparison':p.electricalComparison?' electrical-comparison':''}"${index>=6?' hidden':''}><button class="before-after-compare" type="button" data-comparison data-case="${esc(portfolioCaseId(p))}" data-title="${esc(projectDisplayTitle(p))}" data-before="assets/${before}" data-after="assets/${after}" data-before-real="${Boolean(beforeReal)}" data-before-visualized="${beforeVisualized}" data-visualized="${Boolean(p.visualized)}"${softTone} aria-label="Сравнить до и после: ${esc(projectDisplayTitle(p))}"><span class="before-after-preview"><span><img src="/assets/${before}" width="960" height="1280" loading="lazy" fetchpriority="low" decoding="async" alt="${esc(projectDisplayTitle(p))} — до работ"><b>До</b></span><span><img src="/assets/${after}" width="960" height="1280" loading="lazy" fetchpriority="low" decoding="async" alt="${esc(projectDisplayTitle(p))} — после работ"><b>После</b></span></span><span class="before-after-title">${esc(projectDisplayTitle(p))}</span></button><button class="before-after-lead" type="button" data-application data-project="${esc(p.title)}" data-project-display="${esc(projectDisplayTitle(p))}">Хочу так же</button></article>`;
 }).join('');
 const showMore=orderedItems.length>6?`<div class="before-after-more"><button class="button before-after-more-button" type="button" data-before-after-more aria-expanded="false"><span data-more-label>Смотреть ещё</span> ${renderButtonArrow('down')}</button></div>`:'';
 const comparisons=`<div class="before-after-grid ${items.length<3?'compact':''}">${cards}</div>${showMore}`;
 const tabs=previewSlug&&servicePortfolio(previewSlug,comparisons,esc,projectDisplayTitle);
 const body=tabs||`<div class="section container"><div class="section-heading"><div><h2>${sectionTitle} <span class="before-after-heading-accent">${gallerySubtitle}</span></h2></div></div>${comparisons}</div>`;
 return `<section class="soft-section before-after-section${photoCards?' before-after-photo-cards':''}${tabs?' ab-works':''}" id="before-after"${tabs?' aria-labelledby="ab-works-title"':''}>${body}<dialog class="comparison-modal" id="comparison-modal" aria-labelledby="comparison-title"><div class="comparison-modal-shell"><div class="comparison-modal-head"><div><h2 id="comparison-title" aria-live="polite">Работа до и после</h2></div><button class="comparison-close" type="button" aria-label="Закрыть сравнение">×</button></div><div class="comparison-modal-grid"><button class="comparison-nav comparison-prev" type="button" aria-label="Предыдущая работа">${uiIcon('chevronLeft','control-arrow')}</button><button class="comparison-nav comparison-next" type="button" aria-label="Следующая работа">${uiIcon('chevronRight','control-arrow')}</button><figure><span id="comparison-before-label">До</span><img id="comparison-before" src="${imagePlaceholder(960,1280)}" width="960" height="1280" alt="Объект до работ"></figure><figure><span id="comparison-after-label">После</span><img id="comparison-after" src="${imagePlaceholder(960,1280)}" width="960" height="1280" alt="Объект после работ"></figure></div></div></dialog><dialog class="application-modal" id="application-modal" aria-labelledby="application-title"><div class="application-modal-shell"><button class="application-close" type="button" aria-label="Закрыть форму">×</button><div class="application-modal-copy"><p class="eyebrow">ПОНРАВИЛСЯ ПРОЕКТ?</p><h2 id="application-title">Оставить заявку</h2><p>Оставьте контакты — обсудим похожее преображение для вашего ${projectSubject}.</p><strong id="application-project"></strong></div><form class="contact-form application-form" data-lead-form="transformation" novalidate><input type="hidden" name="project">${contactFields('application-consent')}<p class="form-error" role="alert"></p><button class="button" type="submit" disabled>Отправить заявку ${buttonArrow}</button><p class="contact-note">Перезвоним и уточним детали проекта.</p></form></div></dialog></section>`;
};
const insulationMaterialsSection=service=>/^uteplenie-(?:balkonov|lodzhii)$/.test(service?.slug||'')?`<section class="container insulation-materials" aria-labelledby="insulation-materials-title"><div class="insulation-materials-copy"><h2 id="insulation-materials-title">Материалы для тёплого контура</h2><p class="explanatory-subtitle">Используем экологичный качественный материал с повышенной плотностью.</p></div><ul><li><span class="insulation-material-media"><img src="/assets/insulation-materials/technonikol-xps.png" width="800" height="800" loading="lazy" decoding="async" alt="Теплоизоляционные плиты Технониколь XPS"></span><span class="insulation-material-check" aria-hidden="true">✓</span><strong>Утепление плитами Технониколь</strong></li><li><span class="insulation-material-media insulation-material-media-pair"><img src="/assets/insulation-materials/penoplex.png" width="324" height="306" loading="lazy" decoding="async" alt="Теплоизоляционные плиты Пеноплекс"><b aria-hidden="true">+</b><img src="/assets/insulation-materials/penofol.png" width="1024" height="949" loading="lazy" decoding="async" alt="Фольгированный Пенофол"></span><span class="insulation-material-check" aria-hidden="true">✓</span><strong>Утепление Пеноплексом + Пенофолом</strong></li></ul></section>`:'';
const promotionSection=service=>{
 const serviceTitle=esc(service.title);
 const gifts=[
  ['promo-electrics.jpg','Электрика','Монтаж базовой электрики для будущего света и розеток.'],
  ['promo-heated-floor.jpg','Тёплый пол','Дополнительный комфорт для балкона или лоджии.'],
  ['promo-ceiling-dryer.jpg','Потолочная сушилка','Компактное решение, которое не занимает полезную площадь.'],
  ['promo-gift-card-v2.svg','Подарочная карта','Используйте номинал на дополнительные работы или материалы.']
 ];
 return `<section class="promotion-section" aria-labelledby="promotion-title"><div class="section container"><div class="promotion-heading"><h2 id="promotion-title"><span>Акция!</span> При заказе услуг <br>до ${promotionDeadline} подарок на выбор</h2><p class="explanatory-subtitle">Выберите один из подарков при оформлении комплексного заказа.</p></div><div class="promotion-grid">${gifts.map(([image,title,description])=>`<button class="promotion-card" type="button" data-application data-project="Акция: ${esc(title)} — ${serviceTitle}"><span class="promotion-card-media"><img src="/assets/${image}" width="640" height="440" loading="lazy" decoding="async" alt="${esc(title)} — подарок по акции ArtBalkon"></span><span class="promotion-card-copy"><strong>${esc(title)}</strong><small>${esc(description)}</small><span>Выбрать ${buttonArrow}</span></span></button>`).join('')}</div><p class="promotion-note">Состав подарка и условия акции уточняются после замера.</p></div></section>`;
};
const processVideoSection=()=>`<section class="soft-section process-video-section" id="video-process"><div class="section container"><div class="section-heading"><div><h2>Видео: процесс работы<br><span>До и после</span></h2></div></div><div class="process-video-grid"><article class="process-video-card reveal"><div class="process-video-media"><video controls playsinline preload="none" aria-label="Монтаж и отделка на объекте" data-poster="/assets/video/process-poster.webp" data-lazy-video data-src="/assets/video/process-work.mp4" data-mobile-src="/assets/video/process-work-portrait-v1.mp4" data-mobile-poster="/assets/video/process-poster-portrait-v1.webp">Ваш браузер не поддерживает воспроизведение видео.</video><noscript><picture><source media="(max-width:640px)" srcset="/assets/video/process-poster-portrait-v1.webp"><img class="process-video-fallback" src="/assets/video/process-poster.webp" width="1280" height="720" loading="lazy" decoding="async" alt="Мастер выполняет монтаж оконного блока на балконе"></picture></noscript></div><div class="process-video-copy"><p class="eyebrow">В ПРОЦЕССЕ РАБОТЫ</p><h3>Монтаж и отделка на объекте</h3><p>Показываем, как мастера выполняют работы и аккуратно собирают будущий интерьер балкона или лоджии.</p></div></article><article class="process-video-card reveal"><div class="process-video-media"><video controls playsinline preload="none" aria-label="Пространство после завершения работ" data-poster="/assets/video/result-poster.webp" data-lazy-video data-src="/assets/video/process-result.mp4" data-mobile-src="/assets/video/process-result-portrait-v1.mp4" data-mobile-poster="/assets/video/result-poster-portrait-v1.webp">Ваш браузер не поддерживает воспроизведение видео.</video><noscript><picture><source media="(max-width:640px)" srcset="/assets/video/result-poster-portrait-v1.webp"><img class="process-video-fallback" src="/assets/video/result-poster.webp" width="1280" height="720" loading="lazy" decoding="async" alt="Готовая отделка балкона после завершения работ"></picture></noscript></div><div class="process-video-copy"><p class="eyebrow">ГОТОВЫЙ РЕЗУЛЬТАТ</p><h3>Пространство после завершения работ</h3><p>Светлое, чистое и полностью готовое пространство после монтажа и отделки.</p></div></article></div></div></section>`;
const socialSubscribeSection=()=>`<section class="section container social-subscribe social-subscribe--cards" id="social-subscribe" aria-labelledby="social-subscribe-title"><div class="social-subscribe-heading"><h2 id="social-subscribe-title">Больше работ в <span>наших соцсетях</span></h2><p class="social-section-intro explanatory-subtitle">Примеры работ, этапы монтажа и идеи для вашего балкона. Подписывайтесь, чтобы сохранить полезное и следить за новыми проектами.</p></div><div class="social-card-grid"><article class="social-photo-card social-photo-card--telegram"><div class="social-card-header"><img class="social-card-platform-icon" src="/assets/telegram-logo.svg" width="64" height="64" alt="Telegram" aria-hidden="true"><div><h3>Наш Telegram</h3></div></div><div class="social-photo-preview social-photo-preview--gallery" role="group" aria-label="Балкон до отделки, после отделки и со шкафом"><span><img src="/assets/social-telegram-finishing-v1/before.webp" width="640" height="1147" loading="lazy" decoding="async" alt="Балкон до внутренней отделки"></span><span><img src="/assets/social-telegram-finishing-v1/after.webp" width="640" height="853" loading="lazy" decoding="async" alt="Балкон после отделки стен, пола и потолка"></span><span><img src="/assets/social-telegram-finishing-v1/storage.webp" width="640" height="853" loading="lazy" decoding="async" alt="Шкаф для хранения на отделанном балконе"></span></div><a class="social-card-cta" href="${company.channel}" target="_blank" rel="noopener noreferrer" data-event="telegram_click"><img src="/assets/telegram-logo.svg" width="24" height="24" alt="Telegram" aria-hidden="true"><span>Перейти в Telegram</span>${buttonArrow}</a></article><article class="social-photo-card social-photo-card--vk"><div class="social-card-header"><img class="social-card-platform-icon" src="/assets/vk-logo.svg" width="64" height="64" alt="ВКонтакте" aria-hidden="true"><div><h3>Наша группа ВКонтакте</h3></div></div><div class="social-photo-preview social-photo-preview--gallery" role="group" aria-label="Балкон до начала работ и после отделки"><span><img src="/assets/social-vk-finishing-v1/before.webp" width="640" height="1147" loading="lazy" decoding="async" alt="Балкон до начала работ со старым деревянным остеклением"></span><span><img src="/assets/social-vk-finishing-v1/after.webp" width="640" height="853" loading="lazy" decoding="async" alt="Балкон после отделки с новым остеклением и потолочным светильником"></span><span><img src="/assets/social-vk-finishing-v1/lighting.webp" width="640" height="853" loading="lazy" decoding="async" alt="Отделанный балкон с настенными светильниками"></span></div><a class="social-card-cta" href="${company.vk}" target="_blank" rel="noopener noreferrer"><img src="/assets/vk-logo.svg" width="24" height="24" alt="ВКонтакте" aria-hidden="true"><span>Перейти во ВКонтакте</span>${buttonArrow}</a></article></div></section>`;
const wasteRemovalSection=()=>`<section class="section container waste-removal" id="waste-removal" aria-labelledby="waste-removal-title"><div class="waste-removal-card"><div class="waste-removal-copy"><div class="waste-removal-body"><h2 id="waste-removal-title">Вывозим <span>мусор</span><br>после работ</h2><p class="explanatory-subtitle">Собираем в мешки и выносим строительный мусор, старые рамы и остатки материалов. Подъезд остаётся чистым.</p>${button('Рассчитать стоимость','#quiz','waste-removal-cta button-no-icon')}</div><p class="waste-removal-note">* Вывоз строительного мусора — дополнительная платная услуга.</p></div><figure class="waste-removal-photo"><img src="/assets/site-home/waste-removal-worker-v3.webp" srcset="/assets/site-home/waste-removal-worker-v3-640.webp 640w, /assets/site-home/waste-removal-worker-v3-960.webp 960w, /assets/site-home/waste-removal-worker-v3.webp 1448w" sizes="(max-width:640px) calc(100vw - 42px), (max-width:1100px) calc(100vw - 66px), (max-width:1200px) calc((100vw - 66px) / 2), (max-width:1424px) calc((100vw - 98px) / 2), 663px" width="1448" height="1086" loading="lazy" decoding="async" alt="Мастер выносит старую оконную раму из подъезда"></figure></div></section>`;
const advantagesMedia=service=>service?.slug==='osteklenie-balkonov'
 ?`<figure class="home-advantages-photo reveal"><img class="home-advantages-image" src="/assets/service-gallery-v2/real-after-061.jpg" width="1280" height="960" loading="lazy" decoding="async" alt="Угловое остекление лоджии белыми оконными рамами"><figcaption><span>Остекление лоджии.</span></figcaption></figure>`
 :`<figure class="home-advantages-photo reveal"><div class="home-advantages-video-frame"><video class="home-advantages-video" autoplay muted loop playsinline preload="none" data-poster="/assets/video/process-ambient-portrait-v2.webp" data-lazy-video data-ambient-video aria-label="Мастер ArtBalkon выполняет монтаж на объекте" data-src="/assets/video/process-ambient-portrait-v2.mp4"></video><noscript><img class="home-advantages-image" src="/assets/video/process-ambient-portrait-v2.webp" alt="Мастер ArtBalkon выполняет монтаж на объекте" width="720" height="1280" loading="lazy" decoding="async"></noscript></div><button class="home-advantages-video-toggle" type="button" data-ambient-video-toggle aria-label="Приостановить видео"><span aria-hidden="true">Ⅱ</span></button><figcaption><span>Показываем реальную работу на объекте.</span></figcaption></figure>`;
const advantagesSection=service=>`<section class="soft-section home-advantages" id="about" aria-labelledby="advantages-title"><div class="section container"><div class="home-advantages-heading"><h2 id="advantages-title">О нас</h2></div><div class="home-advantages-layout"><div class="home-advantages-list"><article class="is-accent"><div><h3>Квалифицированные мастера</h3><p>Работы выполняют профильные монтажники и отделочники с опытом в балконах и лоджиях.</p></div></article><article><div><h3>Работа по договору</h3><p>Заранее фиксируем состав работ, материалы, стоимость и согласованные сроки.</p></div></article><article><div><h3>Строгий контроль качества</h3><p>Перед сдачей проверяем качество монтажа и отделки, осматриваем стыки и примыкания.</p></div></article><article><div><h3>Гарантия до 5 лет</h3><p>Срок и условия гарантии на профили, комплектующие и монтаж закрепляем в договоре.</p></div></article></div>${advantagesMedia(service)}</div>${companyTrust()}</div></section>`;
export const aboutAndWasteSection=service=>`${advantagesSection(service)}${wasteRemovalSection()}`;
const partnerBrands=[
 ['rehau-468.webp','REHAU','Оконные системы',468,165],
 ['melke.png','Melke','Оконные системы'],
 ['veka.png','VEKA','Оконные системы'],
 ['vek-468.webp','ВЕК','Панели ПВХ',468,165],
 ['cronafloor-468.webp','Cronafloor','Напольные покрытия',468,165],
 ['gealan-468.webp','GEALAN','Оконные системы',468,165],
 ['roto.png','Roto','Оконная фурнитура'],
 ['siegenia.png','SIEGENIA','Оконная фурнитура']
];
const partnerBrandsSection=()=>`<section class="section container partner-brands" aria-labelledby="partner-brands-title"><div class="section-heading partner-brands-heading"><div><h2 id="partner-brands-title">Брендовые окна<br>по <span>заводским ценам!</span></h2></div><p class="section-description explanatory-subtitle">Заказывая окна у нас, вы покупаете окна напрямую с завода.</p></div><div class="partner-brand-grid">${partnerBrands.map(([image,name,category,width=768,height=280])=>`<article class="partner-brand-card"><img src="/assets/brands/${image}" width="${width}" height="${height}" loading="lazy" decoding="async" alt="${name}"><span>${category}</span></article>`).join('')}</div></section>`;
// Complete short reviews from Yandex Maps (99931581991) and the existing Avito selection.
const reviewSources={
 yandex:{label:'Яндекс Карты',more:'Читать больше на Яндекс Картах',url:company.reviews,icon:'yandex-maps-rating-icon.png'},
 avito:{label:'Авито',more:'Читать больше на Авито',url:company.avito,icon:'avito-rating-icon.svg'}
};
// Yandex Maps, organisation 99931581991. Each pair of photo IDs belongs to the same review.
const selectedReviews=[
 // 11300692/2a00000192327d2009f265b637f09f34cd0f, 12838938/2a00000192327d203d6b0f72d33b2747086a
 ["Елизавета Никитина","27 сентября 2024","Большое спасибо компании Арт Балкон за такую качественную и красивую отделку балкона.\nПересмотрела много компаний, которые делают отделку рейками. Благодарю вас! Прикладываю фото вашей работы. Спасибо вам.","slats",720,1280,["Стена и потолок с деревянными рейками","Бирюзовая стена и трековые светильники"]],
 // 16182900/2a0000019873dbb0f5229b9401dd23ef4fc7, 16437561/2a0000019873db9bc6633bda17993ff01140
 ["Ксения К.","4 августа 2025","Все работы были выполнены очень аккуратно и даже быстрее, чем изначально планировали. 6м лоджию сделали за 3,5 дня. При замерах всё подробно рассказали про процессы. Очень удобно, что не нужно было погружаться в детали и разбираться с материалами, всё сделали под ключ)","loggia",960,1280,["Светлая шестиметровая лоджия после отделки","Остекление и напольное покрытие с другой стороны лоджии"]],
 // 10447847/2a0000018a8ea33f599afbe64d7f3d6dfd97, 10589039/2a0000018a8ea34bd6943890d35a0964c582
 ["Deniska2007z","13 сентября 2023","Сегодня 13.09.2023 г мне сделали замечательную отделку балкона, обещали 3 дня будут работать, а управились за 1,5 дня! Ребята молодцы! Быстро, аккуратно, красиво! Мусор за собой убрали. Я очень довольна! Советую эту фирму!","wood",576,768,["Обшивка балкона светлым деревом","Отделка стен и пола у балконной двери"]],
 // 17712904/2a0000019ee10557d70088928a3261a279f6, 19785895/2a0000019ee105728102b5191aacf62451d3
 ["Юлия Гулина","19 июня 2026","Спасибо огромное за качественную, профессиональную и быструю работу! 👍🔥❤️🫶 Всегда на связи, можно решить вопросы удаленно, ребята работают ответственно! Со своей стороны, могу только пожелать побольше клиентов! 👍","windows",960,1280,["Окна и отделка лоджии у балконной двери","Угловое остекление с видом на город"]],
 // 11395677/2a0000018d6eff5562d9030ffac65916196a, 6213366/2a0000018d6eff55594c4f607856cb3f885b
 ["Valentina Afonina","2 февраля 2024","хочу выразить благодарность компании артбалкон за выполненную работу в срок и профессионалами своего дела. утеплили балкон пеноплексом и поменяли окна в квартире. спасибо Дмитрию замерщику и Евгении менеджеру за консультацию.","insulation",964,1280,["Утепление потолка на балконе","Потолок с точечным освещением после отделки"]],
 // 11403733/2a0000018e12a95e32ac2ffcfeddd1530786, 11403733/2a0000018e12a96c7c0f77c383a6f8b6873f
 ["Мария Сорокина","6 марта 2024","Я в восторге. Настолько вежливый и внимательный персонал. Учли все мои пожелания! Очень долго искали компанию и ни разу не пожалели, при выборе этой. Все сроки также были соблюдены. Насчёт минусов, честно, не нашла. Спасибо Артбалкону за теплый балкон.","warm",576,1280,["Утеплённый балкон с отделкой под дерево","Светильники и отделка у выхода на балкон"]]
];
const reviewStars=`<svg class="review-stars" role="img" aria-label="Оценка 5 из 5" viewBox="0 0 98 18" width="98" height="18" fill="currentColor">${[0,20,40,60,80].map(x=>`<path transform="translate(${x})" d="M9 0.6l2.63 5.34 5.9.86-4.27 4.16 1.01 5.87L9 14.06l-5.27 2.77 1.01-5.87L.47 6.8l5.9-.86z"/>`).join('')}</svg>`;
const reviewCard=([name,date,text,key,width,height,captions])=>{
 const {icon,label}=reviewSources.yandex;
 const photos=captions.map((alt,i)=>{
  const src='/assets/ya-review-'+key+'-'+(i+1);
  return `<a href="${src}.webp" aria-label="Увеличить фото ${i+1} из ${captions.length}. ${esc(alt)}">
    <img src="${src}.webp" srcset="${src}-384.webp 384w, ${src}.webp ${width}w" sizes="(max-width:640px) 44vw, (max-width:1000px) 21vw, (max-width:1392px) 14vw, 194px" width="${width}" height="${height}" alt="${esc(alt)}" loading="lazy" decoding="async">
   </a>`;
 }).join('');
 return `<article class="review-card">
  <div class="review-byline">
   <span class="review-avatar" aria-hidden="true">${esc(name[0])}</span>
   <div class="review-author"><strong>${esc(name)}</strong><span class="review-date">${esc(date)}</span></div>
   ${reviewStars}
   <img class="review-origin" src="/assets/${icon}" width="64" height="64" loading="lazy" decoding="async" alt="${label}" title="${label}">
  </div>
  <p>${esc(text)}</p>
  <div class="review-photos">${photos}</div>
 </article>`;
};
const reviewsSection=()=>`<section class="soft-section" id="reviews" aria-labelledby="reviews-title">
 <div class="section container reviews-live-section">
  <div class="section-heading"><div><h2 id="reviews-title">Что говорят наши клиенты</h2></div><p class="section-description">Отзывы с фотографиями заказчиков на Яндекс Картах</p></div>
  <div class="review-grid">${selectedReviews.map(reviewCard).join('')}</div>
  <div class="review-links">${Object.values(reviewSources).map(({url,more})=>`<a class="reviews-white-button" href="${esc(url)}" target="_blank" rel="noopener">${more} ${buttonArrow}</a>`).join('')}</div>
 </div>
</section>`;
const avitoReviewCount='137 отзывов';
const yandexRatingScore=yandexReviews.ratingValue.toFixed(1).replace('.',',');
const yandexReviewCount=`${yandexReviews.reviewCount.toLocaleString('ru-RU')} ${{one:'отзыв',few:'отзыва',many:'отзывов',other:'отзыва'}[new Intl.PluralRules('ru-RU').select(yandexReviews.reviewCount)]}`;
const finishingStyles=[
 {id:'loft',label:'Лофт',title:'Лофт',text:'Выразительные фактуры кирпича, бетона и металла, тёмные рамы и продуманное направленное освещение.',note:'Подходит для панорамного остекления, кабинета или атмосферной зоны отдыха.'},
 {id:'scandi',label:'Сканди',title:'Скандинавский стиль',text:'Светлые оттенки, натуральное дерево и простые формы делают даже небольшое пространство визуально просторнее.',note:'Хороший выбор для спокойного рабочего места и светлой зоны отдыха.'},
 {id:'minimal',label:'Минимализм',title:'Минимализм',text:'Чистые линии, встроенное хранение и минимум визуального шума — всё необходимое остаётся на своём месте.',note:'Практичное решение для компактного пространства и современного интерьера.'},
 {id:'eco',label:'Эко',title:'Экостиль',text:'Дерево, природные оттенки, мягкий свет и живая зелень создают ощущение тёплого пространства рядом с природой.',note:'Подходит для уютной зоны отдыха и спокойного семейного интерьера.'},
 {id:'neoclassic',label:'Неоклассика',title:'Неоклассика',text:'Сдержанная симметрия, качественные материалы и тёплые световые акценты соединяют классику с современным комфортом.',note:'Для пространства, которое должно стать полноценным продолжением комнаты.'}
];
// The complete styles gallery belongs to the homepage.
const finishingStyleImages={
 loft:['finishing-original-loft-1.png','finishing-original-loft-2.png','finishing-original-loft-3.jpg','finishing-original-loft-4.png'],
 scandi:['finishing-original-scandi-1.jpg','finishing-original-scandi-2.jpg','finishing-original-scandi-3.jpg','finishing-original-scandi-4.jpg'],
 minimal:['finishing-original-minimal-1.jpg','finishing-original-minimal-2.jpg','finishing-original-minimal-3.jpg','finishing-original-minimal-4.jpg'],
 eco:['finishing-original-eco-1.jpg','finishing-original-eco-2.jpg','finishing-original-eco-3.jpg','finishing-original-eco-4.jpg'],
 neoclassic:['finishing-original-neoclassic-1.jpg','finishing-original-neoclassic-2.jpg','finishing-original-neoclassic-3.jpg','finishing-original-neoclassic-4.jpg']
};
const finishingStylesSection=()=>{const context={title:'Варианты отделки балконов и лоджий',intro:'Показываем разные направления и подбираем материалы под ваш вкус, задачи и бюджет.',eyebrow:'СТИЛЬ ОТДЕЛКИ',cta:'Подобрать отделку',subject:'балкона или лоджии',notes:finishingStyles.map(style=>style.note)};return `<section class="section container finishing-styles" id="finishing-styles" data-finishing-styles aria-labelledby="finishing-styles-title"><div class="section-heading"><div><h2 id="finishing-styles-title">${context.title}</h2></div><p class="section-description explanatory-subtitle">${context.intro}</p></div><div class="finishing-style-tabs" role="tablist" aria-label="Стили отделки">${finishingStyles.map((style,index)=>`<button type="button" role="tab" id="finishing-tab-${style.id}" aria-controls="finishing-panel-${style.id}" aria-selected="${index===0?'true':'false'}" tabindex="${index===0?'0':'-1'}" data-finishing-tab="${style.id}">${style.label}</button>`).join('')}</div><div class="finishing-style-panels">${finishingStyles.map((style,index)=>{const images=finishingStyleImages[style.id];return `<div class="finishing-style-panel" id="finishing-panel-${style.id}" role="tabpanel" aria-labelledby="finishing-tab-${style.id}" data-finishing-panel="${style.id}" ${index===0?'':'hidden'}><div class="finishing-style-copy"><p class="eyebrow">${context.eyebrow}</p><h3>${style.title}</h3><p>${style.text}</p><p>${context.notes[index]}</p></div><div class="finishing-style-gallery">${images.map((image,imageIndex)=>`<figure><img data-finishing-photo="${imageIndex}" src="/assets/${image}" width="960" height="640" loading="lazy" decoding="async" alt="${style.title} — дизайн-концепт ${context.subject}, вариант ${imageIndex+1}"></figure>`).join('')}</div>${button(context.cta,'#quiz','finishing-style-cta')}</div>`;}).join('')}</div></section>`;};
const sourceServiceDetails={
 'otdelka-balkonov':{title:'Чем отделываем',intro:'Подбираем покрытие по температурному режиму, влажности и будущему назначению пространства.',items:[['ПВХ-панели',`${money(finishingWallRates.pvc)}/м²`],['Влагостойкий ламинат',`${money(finishingWallRates.laminate)}/м²`],['Стеновой паркет «Липа под кирпич»',`${money(finishingWallRates.lipa)}/м²`],['Вагонка',`${money(finishingWallRates.lining)}/м²`],['Декоративная штукатурка','от 6 000 ₽/м²'],['Дизайнерская отделка','по индивидуальному расчёту']],note:'Материалы можно сочетать между собой, чтобы оформить стены, потолок и пол в едином стиле.'},
 'otdelka-lodzhii':{title:'Чем отделываем',intro:'Подбираем покрытие по температурному режиму, влажности и будущему назначению пространства.',items:[['ПВХ-панели',`${money(finishingWallRates.pvc)}/м²`],['Влагостойкий ламинат',`${money(finishingWallRates.laminate)}/м²`],['Стеновой паркет «Липа под кирпич»',`${money(finishingWallRates.lipa)}/м²`],['Вагонка',`${money(finishingWallRates.lining)}/м²`],['Декоративная штукатурка','от 6 000 ₽/м²'],['Дизайнерская отделка','по индивидуальному расчёту']],note:'Материалы можно сочетать между собой, чтобы оформить стены, потолок и пол в едином стиле.'},
};
const finishingMaterialImages=[
 'finishing-materials/pvc-panels.jpg',
 'finishing-materials/moisture-resistant-laminate.jpg',
 'finishing-materials/lipa-brick.webp',
 'finishing-materials/lining-and-wall-parquet.jpg',
 'finishing-materials/decorative-plaster.jpg',
 'finishing-materials/designer-finish.jpg'
];
sourceServiceDetails['osteklenie-i-otdelka-balkonov']={...sourceServiceDetails['otdelka-balkonov'],title:'Материалы для отделки балконов и лоджий',intro:'Выбираем покрытия для стен, пола и потолка под состояние балкона, температурный режим и будущие задачи пространства.'};
const sourceServiceDetailsSection=s=>{const detail=sourceServiceDetails[s.slug];if(!detail)return '';return `<section class="section container source-service-details finishing-materials" aria-labelledby="source-service-${esc(s.slug)}"><div class="section-heading"><div><p class="eyebrow">ПОДРОБНО ОБ УСЛУГЕ</p><h2 id="source-service-${esc(s.slug)}">${esc(detail.title)}</h2></div><p class="section-description explanatory-subtitle">${esc(detail.intro)}</p></div><div class="source-service-details-grid">${detail.items.map(([title,text],index)=>`<article><div class="finishing-material-copy"><h3>${esc(title)}</h3><p>${esc(text)}</p></div><figure class="finishing-material-thumb"><img src="/assets/${finishingMaterialImages[index]}" width="320" height="320" loading="lazy" decoding="async" alt="${esc(title)} — пример материала для отделки"></figure></article>`).join('')}</div><div class="section-cta">${button('Получить консультацию','#quiz','',true,true)}</div></section>`;};
const serviceFaqSection=s=>{const seo=serviceSeo[s.slug];if(!seo)return '';return `<section class="soft-section" id="faq"><div class="section container service-page-faq"><div><p class="eyebrow">ВАЖНО ЗНАТЬ</p><h2>Ответы на вопросы</h2><p class="explanatory-subtitle">Коротко отвечаем на вопросы, которые возникают до замера и расчёта.</p></div><div>${seo.faq.map(([q,a])=>`<details><summary>${esc(q)}<span aria-hidden="true">+</span></summary><p>${esc(a)}</p></details>`).join('')}</div></div></section>`;};
export const consent=id=>`<label class="consent" for="${id}"><input id="${id}" name="consent" type="checkbox" required checked autocomplete="off"><span>Соглашаюсь на <a href="/consent/" target="_blank">обработку персональных данных</a> и ознакомлен(а) с <a href="/privacy/" target="_blank">политикой конфиденциальности</a>.</span></label>`;
const contactInputs=({phoneOnly=false,compact=false}={})=>{
 const name=`<label class="field">${compact?'':'Ваше имя'}<input name="name" autocomplete="given-name" maxlength="70" ${compact?'aria-label="Ваше имя" placeholder="Ваше имя"':'placeholder="Как к вам обращаться"'} required></label>`;
 const phone=`<label class="field">${compact?'':'Телефон'}<input name="phone" ${compact?'aria-label="Телефон" ':''}type="tel" inputmode="numeric" autocomplete="tel" maxlength="18" value="+7 (___) ___-__-__" placeholder="+7 (___) ___-__-__" required></label>`;
 return `<div class="field-row">${phoneOnly?'':name}${phone}</div><div class="honeypot" aria-hidden="true"><label>Сайт<input name="website" tabindex="-1" autocomplete="off"></label></div>`;
};
export const contactFields=(id,options)=>contactInputs(options)+consent(id);
const question=(title,name,options)=>({title,name,options});
const exactQuiz=(heading,progress,object,service,questions=[])=>({heading,progress,hidden:{object,service},questions});
const quizProfiles={
 'osteklenie-i-otdelka-balkonov':{heading:'Рассчитайте стоимость<br>остекления и отделки',progress:'ОСТЕКЛЕНИЕ И ОТДЕЛКА',hidden:{service:'Остекление и отделка балконов и лоджий'},questions:[question('Какой объект нужно остеклить и отделать?','object',['Балкон','Лоджия','Не знаю'])]},
 'osteklenie-balkonov':{heading:'Рассчитайте стоимость<br>остекления',progress:'ОСТЕКЛЕНИЕ',hidden:{},questions:[question('Что нужно остеклить?','object',['Балкон','Лоджия','Не знаю']),question('Какое остекление рассматриваете?','service',['Холодное остекление','Тёплое остекление','Панорамное остекление','Французское остекление','Нужна консультация'])]},
 'uteplenie-balkonov':{heading:'Рассчитайте стоимость<br>утепления',progress:'УТЕПЛЕНИЕ',hidden:{service:'Утепление'},questions:[question('Что нужно утеплить?','object',['Балкон','Лоджия','Не знаю'])]},
 'otdelka-balkonov':{heading:'Рассчитайте стоимость<br>отделки',progress:'ОТДЕЛКА',hidden:{service:'Отделка'},questions:[question('Что нужно отделать?','object',['Балкон','Лоджия','Не знаю'])]},
 'balkon-pod-klyuch':{heading:'Рассчитайте стоимость<br>проекта под ключ',progress:'ПРОЕКТ ПОД КЛЮЧ',hidden:{service:'Под ключ'},questions:[question('Что нужно сделать под ключ?','object',['Балкон','Лоджия','Не знаю'])]},
 'holodnoe-osteklenie':{heading:'Рассчитайте стоимость<br>холодного остекления',progress:'ХОЛОДНОЕ ОСТЕКЛЕНИЕ',hidden:{service:'Холодное остекление'},questions:[question('Что нужно остеклить?','object',['Балкон','Лоджия','Не знаю'])]},
 'teploe-osteklenie':{heading:'Рассчитайте стоимость<br>тёплого остекления',progress:'ТЁПЛОЕ ОСТЕКЛЕНИЕ',hidden:{service:'Тёплое остекление'},questions:[question('Что нужно остеклить?','object',['Балкон','Лоджия','Не знаю'])]},
 'panoramnoe-osteklenie':{heading:'Рассчитайте стоимость<br>панорамного остекления',progress:'ПАНОРАМНОЕ ОСТЕКЛЕНИЕ',hidden:{service:'Панорамное остекление'},questions:[question('Что нужно остеклить?','object',['Балкон','Лоджия','Не знаю'])]},
 'frantsuzskoe-osteklenie':{heading:'Рассчитайте стоимость<br>французского остекления',progress:'ФРАНЦУЗСКОЕ ОСТЕКЛЕНИЕ',hidden:{service:'Французское остекление'},questions:[question('Что нужно остеклить?','object',['Балкон','Лоджия','Не знаю'])]},
 'holodnoe-osteklenie-lodzhii':exactQuiz('Рассчитайте стоимость<br>холодного остекления лоджии','ХОЛОДНОЕ ОСТЕКЛЕНИЕ ЛОДЖИИ','Лоджия','Холодное остекление лоджии'),
 'teploe-osteklenie-lodzhii':exactQuiz('Рассчитайте стоимость<br>тёплого остекления лоджии','ТЁПЛОЕ ОСТЕКЛЕНИЕ ЛОДЖИИ','Лоджия','Тёплое остекление лоджии'),
 'panoramnoe-osteklenie-lodzhii':exactQuiz('Рассчитайте стоимость<br>панорамного остекления лоджии','ПАНОРАМНОЕ ОСТЕКЛЕНИЕ ЛОДЖИИ','Лоджия','Панорамное остекление лоджии'),
 'krysha-nad-balkonom':exactQuiz('Рассчитайте стоимость<br>крыши над балконом','КРЫША НАД БАЛКОНОМ','Балкон','Крыша над балконом',[question('Что требуется сделать?','detail',['Установить новую крышу','Сделать крышу вместе с остеклением','Нужна консультация'])]),
 'mebel-dlya-balkona':{heading:'Рассчитайте стоимость<br>встроенной мебели',progress:'МЕБЕЛЬ ДЛЯ БАЛКОНОВ И ЛОДЖИЙ',hidden:{service:'Мебель для балконов и лоджий'},questions:[question('Где нужна встроенная мебель?','object',['Балкон','Лоджия','Не знаю']),question('Какая мебель вам нужна?','detail',['Встроенный шкаф','Тумба или скамья с хранением','Рабочая или откидная столешница','Полки или стеллаж в нише','Нужна консультация'])]},
 'elektrika-na-balkone':exactQuiz('Рассчитайте стоимость<br>электрики на балконе','ЭЛЕКТРИКА НА БАЛКОНЕ','Балкон','Электрика на балконе',[question('Что нужно установить?','detail',['Освещение','Розетки и выключатели','Свет и розетки','Нужна консультация'])]),
 'obedinenie-balkona-s-komnatoj':{heading:'Рассчитайте стоимость<br>объединения с комнатой',progress:'ОБЪЕДИНЕНИЕ С КОМНАТОЙ',hidden:{service:'Объединение с комнатой'},questions:[question('Что нужно объединить с комнатой?','object',['Балкон','Лоджия','Не знаю']),question('Какое пространство планируете?','detail',['Рабочая зона','Зона отдыха','Продолжение кухни','Нужна консультация'])]},
 'osteklenie-kottedzhej':{heading:'Рассчитайте стоимость<br>остекления дома',progress:'ОСТЕКЛЕНИЕ ДОМА',hidden:{service:'Остекление коттеджа или дома'},questions:[question('Что требуется остеклить?','object',['Коттедж или дом','Терраса или веранда','Беседка','Другое'])]}
};
const quizContext=subject=>{
 if(!subject)return {heading:'Узнайте стоимость<br>вашего проекта',progress:'ВАШ БУДУЩИЙ БАЛКОН',hidden:{},questions:[question('У вас балкон или лоджия?','object',['Балкон','Лоджия','Не знаю']),question('Что требуется сделать?','service',['Холодное остекление','Тёплое остекление','Французское остекление','Отделка балкона или лоджии','Утепление балкона или лоджии','Объединение с комнатой'])]};
 if(subject.landingVariant){
  if(['osteklenie-balkona-s-vynosom','osteklenie-balkona-v-hrushchevke'].includes(subject.slug))return exactQuiz('Рассчитайте стоимость<br>остекления','ОСТЕКЛЕНИЕ БАЛКОНА','Балкон',subject.title);
  const finishing=subject.slug.startsWith('otdelka-');
  return {heading:'Рассчитайте стоимость<br>работ',progress:finishing?'ОТДЕЛКА':'ОСТЕКЛЕНИЕ',hidden:{service:subject.title},questions:[question(finishing?'Что нужно отделать?':'Что нужно остеклить?','object',['Балкон','Лоджия','Не знаю'])]};
 }
 if(quizProfiles[subject.slug])return quizProfiles[subject.slug];
 if(subject.type&&subject.title)return exactQuiz('Рассчитайте стоимость<br>похожего проекта','ПОХОЖИЙ ПРОЕКТ','Лоджия',subject.type);
 return exactQuiz('Рассчитайте стоимость<br>работ','ПРЕДВАРИТЕЛЬНЫЙ РАСЧЁТ','Балкон',subject.title||'Комплекс работ');
};
function consultationQuestions(subject){
 const {questions,channels}=miniQuestions(uiIcon);
 return questions.map(([key,title,values])=>{
  const options=key==='channel'?values.map((label,i)=>({label,value:label,icon:channels[i][2]})):values;
  return question(title,key==='service'?'work':key,options);
 });
}

function renderQuizOptions(item,sharedQuestions){
 const showPhotos=sharedQuestions&&item.name==='object';
 const answers=item.options.map(option=>{
  const label=option.label??option;
  const photo=showPhotos?objectPhoto(label):'';
  const fallback=showPhotos&&!photo?'<span class="quiz-unknown" aria-hidden="true">?</span>':'';
  return `<label class="quiz-option${photo?' quiz-photo-option':''}"><input type="radio" name="${item.name}" value="${esc(option.value??option)}" required>${photo||fallback||option.icon||''}<span>${esc(label)}</span><span class="radio-circle" aria-hidden="true"></span></label>`;
 });
 return `<div class="quiz-options${showPhotos?' quiz-object-options':''}">${answers.join('')}</div>`;
}

const quizHints={
 object:'Балкон выступает за фасад. У лоджии по бокам стены.',
 work:'Под ключ — это остекление, утепление и отделка.',
 length:'Укажите примерную длину вдоль окон. Точные размеры снимем на замере.',
 location:'Учтём расстояние до объекта при расчёте доставки.',
 timing:'Подберём дату замера с учётом ваших планов.',
 channel:'Выберите, как вам удобнее получить расчёт.',
 contact:'Свяжемся с вами по этому номеру.'
};

function quizAdvisor(){
 const lock=`<svg class="quiz-lock" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M5 7V5a3 3 0 1 1 6 0v2" fill="none" stroke="white" stroke-width="1.7"/>
  <rect x="3" y="6" width="10" height="8" rx="2" fill="white"/>
  <path d="M8 9v2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
 </svg>`;
 return `<aside class="quiz-advisor" aria-label="Подсказка к вопросу">
  <div class="quiz-consultant">
   <span class="ab-mini-avatar"><img src="/assets/callback-consultant-v9-320.webp" alt="Консультант АртБалкона" aria-hidden="true" width="320" height="400" loading="lazy" decoding="async"></span>
   <div><strong>АртБалкон</strong><small>Консультант</small></div>
  </div>
  <p data-quiz-hint aria-live="polite">${quizHints.object}</p>
  <div class="quiz-bonuses" role="group" aria-label="Бонусы за прохождение квиза">
   <div class="quiz-bonus" role="img" aria-label="Отзывы, портфолио и прайс под замком">
    <svg class="quiz-documents" viewBox="0 0 60 60" aria-hidden="true">
     <g transform="rotate(19 26 45)">
      <rect x="2" y="13" width="37" height="48" rx="2" fill="#ecf1f0" stroke="#d4dfdf"/>
      <path d="M7 20h13m-13 4h26m-26 4h22" stroke="#98adaa"/>
      <rect x="12" y="24" width="42" height="52" rx="2" fill="white" stroke="#d4dfdf"/>
      <path d="M17 31h12" stroke="#00777d" stroke-width="2.5"/>
      <path d="M17 36h17m-17 4h13m-13 4h15m-15 6h32m-32 4h32" stroke="#a2b6b5"/>
      <path fill="#bddcdb" stroke="#698a8b" d="M37 29h12v16H37zM43 29v16m-6-5h12"/>
     </g>
    </svg>
    <span>Отзывы + Портфолио<br>+ Прайс</span>${lock}
   </div>
   <div class="quiz-bonus" role="img" aria-label="Расчёт стоимости в мессенджер под замком">
    ${uiIcon('chat','quiz-chat')}
    <span>Расчёт стоимости<br>в мессенджер</span>${lock}
   </div>
  </div>
 </aside>`;
}

function quizProgress(totalSteps,context,sharedQuestions){
 const count=`<span id="step-count">Шаг 1 из ${totalSteps}</span>`;
 const bar=`<progress id="quiz-progress" value="1" max="${totalSteps}" aria-label="Прогресс формы">1 из ${totalSteps}</progress>`;
 if(!sharedQuestions)return `<div class="quiz-progress-row"><span>${context.progress}</span>${count}</div>${bar}`;
 return `<div class="quiz-step-progress">${count}<strong data-quiz-percent>${Math.round(100/totalSteps)}%</strong>${bar}</div>`;
}

export function quiz(subject=null,{consultation=true,withGift=false,withGlazingChoice=false,sharedQuestions=false,sectionId='quiz'}={}){
 const context=quizContext(subject);
 const steps=sharedQuestions?consultationQuestions(subject):[
 ...(context.questions||[]),
 ...(withGlazingChoice?[question('Какой вариант балкона рассматриваете?','detail',['Холодный балкон','Тёплый балкон'])]:[]),
 question('Когда планируете работы?','timing',['Как можно скорее','В течение недели','В течение месяца','Пока интересуюсь']),
 ...(withGift?[question('Выберите подарок','gift',[{label:'Электрика',value:'Светильник и розетки'},'Тёплый пол','Потолочная сушилка','Подарочная карта'])]:[]),
 ];
 const hidden=sharedQuestions?{service:context.hidden?.service||subject.title}:context.hidden;
 const questions=[
 ...steps,
 {title:sharedQuestions?'Укажите номер телефона':consultation?'Как с вами связаться?':'Куда отправить расчёт?',contact:true}
];
 const totalSteps=questions.length,progress=quizProgress(totalSteps,context,sharedQuestions);
 const heading=consultation?'Получите <br>консультацию':context.heading,mobileTitle=consultation?'Получить консультацию':'Рассчитать стоимость',eyebrow=consultation?'БЕСПЛАТНАЯ КОНСУЛЬТАЦИЯ':'ПОНЯТНАЯ СТОИМОСТЬ',intro=consultation?'Ответьте на несколько коротких вопросов — менеджер разберётся в задаче и предложит подходящее решение.':'Ответьте только на вопросы, которые влияют на расчёт именно этой услуги.',note=consultation?'Замер и выезд бесплатно. Специалист уточнит детали и подскажет, какие материалы и работы подойдут вашему объекту.':'Замер и выезд бесплатно. После них учтём размеры, материалы и ваши пожелания для точного расчёта.',contactHint=consultation?'Менеджер свяжется с вами, ответит на вопросы и поможет подобрать решение.':'Менеджер уточнит размеры и детали, затем подготовит предварительную стоимость.',submitLabel=consultation&&!sharedQuestions?'Получить консультацию':'Получить расчёт';
 const hiddenFields=Object.entries(hidden||{}).map(([name,value])=>`<input type="hidden" name="${esc(name)}" value="${esc(value)}">`).join('');
 const title=sharedQuestions
  ?'<h2 id="quiz-title" class="ab-title">Рассчитайте стоимость работ по шагам</h2>'
  :`<h2 class="quiz-mobile-title">${mobileTitle}</h2>`;
 const introPanel=sharedQuestions?'':`<div class="quiz-intro"><p class="eyebrow">${eyebrow}</p><h2 id="quiz-title">${heading}</h2><p class="explanatory-subtitle">${intro}</p><div class="quiz-note"><span aria-hidden="true">↗</span><p>${note}</p></div><a href="tel:${company.tel}" data-event="phone_click" class="quiz-phone">Или просто позвоните<br><strong>${company.phone}</strong></a>${emailLink}</div>`;
 const fields=questions.map((item,i)=>{
  const hint=sharedQuestions?` data-hint="${esc(quizHints[item.contact?'contact':item.name])}"`:'';
  const contactCopy=sharedQuestions?'':`<p class="step-hint">${contactHint}</p>`;
  const content=item.contact?contactCopy+contactFields('quiz-consent',{phoneOnly:sharedQuestions}):renderQuizOptions(item,sharedQuestions);
  return `<fieldset data-step="${i}"${hint}${i?' hidden':''}><legend tabindex="-1">${item.title}</legend>${content}</fieldset>`;
 }).join('');
 const navigation=sharedQuestions
  ?`${progress}
   <button type="button" class="back-button" id="quiz-back" aria-label="Назад" disabled hidden>${uiIcon('arrowLeft')}</button>
   <button type="button" class="quiz-next-button" disabled>Далее${uiIcon('arrowRight')}</button>`
  :`<button type="button" class="back-button" id="quiz-back" disabled hidden>${renderButtonArrow('left')} Назад</button>`;
 const controls=`<p class="form-error" role="alert"></p><div class="quiz-controls">${navigation}<button type="submit" disabled class="button" id="quiz-submit" hidden>${submitLabel}${consultation?'':` ${buttonArrow}`}</button></div>`;
 const form=`<form class="quiz-form" data-lead-form="quiz" data-total-steps="${totalSteps}"${sharedQuestions?' data-shared-questions':''} novalidate>${hiddenFields}${sharedQuestions?'':progress}${fields}${controls}</form>`;
 return `<section class="section container cost-calculator-section" id="${sectionId}">${title}<div class="quiz-layout${sharedQuestions?' quiz-with-advisor':''}">${introPanel}${form}${sharedQuestions?quizAdvisor():''}</div></section>`;
}
// The inline estimate collects a goal and contacts together; the consultation modal keeps its quiz.
const estimateGoal=(label,match)=>({label,match});
const estimateProfile=subject=>{
 const slug=subject?.slug||'balkon-pod-klyuch';
 const advice=estimateGoal('Пока не знаю',null);
 if(slug==='osteklenie-kottedzhej')return {subject:'остекления',photoSubject:'остекления',goals:[estimateGoal('Остеклить террасу',/террас/i),estimateGoal('Остеклить веранду',/веранд/i),estimateGoal('Заменить окна дома',/дом|окон|окна/i),estimateGoal('Остеклить беседку',/бесед/i),advice]};
 if(slug==='obedinenie-balkona-s-komnatoj')return {subject:'вашего проекта',goals:[estimateGoal('Рабочая зона',/рабоч|кабинет/i),estimateGoal('Зона отдыха',/отдых|уют/i),estimateGoal('Продолжение кухни',/кухн/i),estimateGoal('Больше места для хранения',/хран|шкаф|тумб/i),advice]};
 if(slug.startsWith('uteplenie-'))return {subject:'утепления',goals:[estimateGoal('Утеплить весь контур',/контур|утеплен/i),estimateGoal('Подготовить к отделке',/отдел/i),estimateGoal('Дополнить тёплое остекление',/окон|остекл/i),estimateGoal('Обновить старое утепление',/утеплен/i),advice]};
 if(slug.startsWith('otdelka-'))return {subject:'отделки',goals:[estimateGoal('Обновить отделку',/светл|отдел/i),estimateGoal('Сделать зону отдыха',/отдых|уют/i),estimateGoal('Подготовить рабочее место',/рабоч|кабинет|стол/i),estimateGoal('Организовать хранение',/хран|шкаф|тумб/i),advice]};
 if(slug==='osteklenie-balkona-s-vynosom')return {subject:'остекления с выносом',goals:[estimateGoal('Расширить подоконник',/широк|подокон/i),estimateGoal('Заменить старые рамы',/замен|стар/i),estimateGoal('Сохранить площадь пола',/сохран|площад/i),estimateGoal('Остеклить открытый балкон',/открыт/i),advice]};
 if(slug==='osteklenie-balkona-v-hrushchevke')return {subject:'остекления в хрущёвке',goals:[estimateGoal('Остеклить открытый балкон',/открыт/i),estimateGoal('Заменить старые рамы',/стар|замен/i),estimateGoal('Удобно открывать окна',/компакт|небольш/i),estimateGoal('Подобрать лёгкую конструкцию',/остекл/i),advice]};
 if(slug.startsWith('teploe-osteklenie'))return {subject:'тёплого остекления',goals:[estimateGoal('Сделать тёплый контур',/тёпл|тепл/i),estimateGoal('Заменить старые окна',/замен|остекл/i),estimateGoal('Подготовить к утеплению',/отдел|утепл/i),estimateGoal('Уменьшить сквозняки',/остекл/i),advice]};
 if(/^(?:panoramnoe|frantsuzskoe)-osteklenie/.test(slug))return {subject:'остекления',goals:[estimateGoal('Больше света и обзора',/панорам|свет/i),estimateGoal('Окна от пола до потолка',/француз|панорам/i),estimateGoal('Заменить старые окна',/замен|остекл/i),estimateGoal('Объединить с комнатой',/объедин|комнат|кухн/i),estimateGoal('Освежить вид',/отдел|светл|обнов/i),advice]};
 if(slug==='razdvizhnoe-osteklenie'||slug.startsWith('holodnoe-osteklenie'))return {subject:'холодного остекления',goals:[estimateGoal('Защитить от ветра и дождя',/остекл/i),estimateGoal('Заменить старые рамы',/замен|стар/i),estimateGoal('Удобно открывать створки',/раздвиж|створк/i),estimateGoal('Сохранить свободный проход',/компакт|узк/i),advice]};
 if(slug==='osteklenie-balkonov'||slug==='osteklenie-lodzhii')return {subject:'остекления',goals:[estimateGoal('Защитить от ветра и дождя',/остекл/i),estimateGoal('Заменить старые рамы',/замен|стар/i),estimateGoal('Удобно открывать окна',/углов|компакт|лоджи/i),estimateGoal('Больше света и обзора',/панорам/i),advice]};
 return {subject:slug==='osteklenie-i-otdelka-balkonov'?'остекления и отделки':slug==='balkon-pod-klyuch'?'вашего балкона':'вашего проекта',goals:[estimateGoal('Зона отдыха',/отдых|уют/i),estimateGoal('Рабочее место',/рабоч|кабинет|стол/i),estimateGoal('Удобное хранение',/хран|шкаф|тумб/i),estimateGoal('Объединить с комнатой',/объедин|комнат|кухн/i),estimateGoal('Освежить вид',/отдел|светл|обнов/i),advice]};
};
export function inlineEstimate(subject=null){
 const context=quizContext(subject),profile=estimateProfile(subject);
 const gallery=serviceBeforeAfterProjects[subject?.slug||'balkon-pod-klyuch']||beforeAfterProjects;
 const usedPhotos=new Set();
 const choices=profile.goals.map((goal,index)=>{
  const candidates=gallery.filter(project=>!usedPhotos.has(project.after));
  const preferredProject=(subject?.slug||'balkon-pod-klyuch')==='balkon-pod-klyuch'&&goal.label==='Объединить с комнатой'?serviceBeforeAfterProjects['obedinenie-balkona-s-komnatoj'].find(project=>portfolioCaseId(project)==='work-142'):null;
  const project=preferredProject||candidates.find(project=>goal.match?.test(project.title+' '+(project.description||'')))||candidates[0]||gallery[index%gallery.length];
  usedPhotos.add(project.after);
  const title=projectDisplayTitle(project);
  return {...goal,key:'goal-'+(index+1),asset:afterPhotoAsset(project.after),alt:title};
 });
 if((subject?.slug||'balkon-pod-klyuch')==='balkon-pod-klyuch'){
  const requestedPhotos=[['Зона отдыха','work-291'],['Рабочее место','work-294'],['Удобное хранение','work-306']];
  for(const [label,caseId] of requestedPhotos){
   const project=[...gallery,...beforeAfterProjects].find(project=>portfolioCaseId(project)===caseId);
   const choice=choices.find(choice=>choice.label===label);
   if(project&&choice)Object.assign(choice,{asset:afterPhotoAsset(project.after),alt:projectDisplayTitle(project),width:960,height:1440});
  }
 }
 const service=context.hidden?.service||(subject?.slug==='osteklenie-balkonov'?'Остекление':'Под ключ');
 const objectQuestion=context.questions?.find(item=>item.name==='object');
 const objectPhotos=context.hidden?.object?[]:[
  {label:'Балкон',key:'object-balcony',caseId:'work-288',alt:'Балкон с зелёной отделкой и зоной отдыха'},
  {label:'Лоджия',key:'object-loggia',caseId:'work-292',alt:'Лоджия с угловой скамьёй и местом для хранения'},
  {label:'Не знаю',key:'object-unknown',caseId:'work-91',service:'otdelka-balkonov',alt:'Обновлённая лоджия для работы у окна'}
 ].map(photo=>({...photo,asset:afterPhotoAsset(serviceBeforeAfterProjects[photo.service||'balkon-pod-klyuch'].find(project=>portfolioCaseId(project)===photo.caseId).after)}));
 const defaultPhoto=objectPhotos[0]||choices[0];
 const gifts=[
  {key:'gift-1',label:'Светильник и розетки',asset:'promo-electrics.jpg'},
  {key:'gift-2',label:'Тёплый пол',asset:'promo-heated-floor.jpg'},
  {key:'gift-3',label:'Потолочная сушилка',asset:'promo-ceiling-dryer.jpg'},
  {key:'gift-4',label:'Подарочная карта',asset:'promo-gift-card-v2.svg'}
 ];
 const radioOptions=(name,options,photos=[])=>`<div class="project-estimate-options">${options.map(label=>{const photo=photos.find(photo=>photo.label===label)||photos[0];return `<label class="project-estimate-option"><input type="radio" name="${name}" value="${esc(label)}"${photo?` data-estimate-photo="${photo.key}" data-estimate-photo-alt="${esc(photo.alt)}"`:""} required><span>${esc(label)}</span></label>`;}).join('')}</div>`;
 const stages=[];
 if(!context.hidden?.object)stages.push({stage:'object',title:objectQuestion?.title||'У вас балкон или лоджия?',content:radioOptions('object',[...new Set([...(objectQuestion?.options||['Балкон','Лоджия']),'Не знаю'])],objectPhotos)});
 stages.push({stage:'goal',title:'Какую задачу хотите решить?',content:`<div class="project-estimate-options">${choices.map(choice=>`<label class="project-estimate-option"><input type="radio" name="detail" value="${esc(choice.label)}" data-estimate-photo="${choice.key}" data-estimate-photo-alt="${esc(choice.alt)}" required><span>${esc(choice.label)}</span></label>`).join('')}</div>`});
 stages.push({stage:'timing',title:'Когда планируете работы?',content:radioOptions('timing',['Как можно скорее','В течение недели','В течение месяца','Пока выбираю'])});
 stages.push({stage:'gift',title:'Выберите подарок',content:`<div class="project-estimate-gifts">${gifts.map(gift=>`<label class="project-estimate-gift"><input type="radio" name="gift" value="${esc(gift.label)}" data-estimate-photo="${gift.key}" data-estimate-photo-alt="${esc(gift.label)}" required><span class="project-estimate-gift-media"><img src="/assets/${gift.asset}" width="640" height="440" loading="lazy" decoding="async" alt="${esc(gift.label)}" aria-hidden="true"></span><span class="project-estimate-gift-label">${esc(gift.label)}</span></label>`).join('')}</div><p class="project-estimate-gift-terms">Состав подарка и условия акции уточняются после замера.</p>`});
 stages.push({stage:'contact',title:'',label:'Контактные данные',content:`${contactFields('project-estimate-consent')}<p class="project-estimate-note">Перезвоним в рабочее время, с 9:00 до 21:00.</p>`});
 const totalSteps=stages.length;
 const objectField=context.hidden?.object?`<input type="hidden" name="object" value="${esc(context.hidden.object)}">`:'';
 return `<section class="section container project-estimate-section project-estimate-section--quiz" id="quiz" aria-labelledby="project-estimate-title"><h2 class="project-estimate-title" id="project-estimate-title">Узнайте стоимость <span>${esc(profile.subject)}</span></h2><div class="project-estimate-card"><div class="project-estimate-visual" data-estimate-gallery data-estimate-default="${defaultPhoto.key}">${[...objectPhotos,...choices].map(choice=>`<figure class="project-estimate-photo${choice.height===1440?' project-estimate-photo--portrait':''}" data-estimate-preview="${choice.key}"${choice.key===defaultPhoto.key?'':' hidden'}><img data-estimate-image src="/assets/${choice.asset}" width="${choice.width||960}" height="${choice.height||1280}" loading="lazy" decoding="async" alt="${esc(choice.alt)}"></figure>`).join('')}${gifts.map(gift=>`<figure class="project-estimate-photo project-estimate-photo--gift" data-estimate-preview="${gift.key}" hidden><img data-estimate-image src="/assets/${gift.asset}" width="640" height="440" loading="lazy" decoding="async" alt="${esc(gift.label)}"></figure>`).join('')}</div><div class="project-estimate-copy"><form class="project-estimate-form project-estimate-form--quiz" data-lead-form="quiz" data-inline-estimate data-total-steps="${totalSteps}" novalidate><input type="hidden" name="service" value="${esc(service)}">${objectField}<div class="quiz-progress-row project-estimate-progress-row"><span>Предварительный расчёт</span><span id="step-count-inline">Шаг 1 из ${totalSteps}</span></div><progress class="project-estimate-progress" id="quiz-progress-inline" value="1" max="${totalSteps}" aria-label="Прогресс формы">1 из ${totalSteps}</progress>${stages.map((item,index)=>`<fieldset class="project-estimate-step" data-step="${index}" data-estimate-stage="${item.stage}"${item.label?` aria-label="${esc(item.label)}"`:""}${index?' hidden':''}>${item.title?`<legend tabindex="-1">${esc(item.title)}</legend>`:""}${item.content}</fieldset>`).join('')}<p class="form-error" role="alert"></p><div class="quiz-controls project-estimate-controls"><button type="button" class="back-button" disabled hidden>${renderButtonArrow('left')} Назад</button><button type="submit" disabled class="button project-estimate-submit" hidden>Получить расчёт ${buttonArrow}</button></div></form></div></div></section>`;
}

const asQuizModal=markup=>markup.replace('<section class="section container cost-calculator-section" id="quiz"><h2 class="quiz-mobile-title">Получить консультацию</h2><div class="quiz-layout">','<dialog class="quiz-modal" id="quiz-modal" aria-labelledby="quiz-title-modal"><div class="quiz-modal-shell"><button class="quiz-modal-close" type="button" aria-label="Закрыть форму консультации">×</button><div class="quiz-layout">').replace('</form></div></section>','</form></div></div></dialog>').replaceAll('id="quiz-title"','id="quiz-title-modal"').replaceAll('id="step-count"','id="step-count-modal"').replaceAll('id="quiz-progress"','id="quiz-progress-modal"').replaceAll('id="quiz-back"','id="quiz-back-modal"').replaceAll('id="quiz-submit"','id="quiz-submit-modal"').replaceAll('id="quiz-consent"','id="quiz-consent-modal"').replaceAll('for="quiz-consent"','for="quiz-consent-modal"');
export function quizModal(service=null,{withGlazingChoice=false}={}){return asQuizModal(quiz(service,{withGlazingChoice}));}
const callbackModal=()=>`<dialog class="application-modal callback-modal" id="callback-modal" aria-labelledby="callback-modal-title" aria-describedby="callback-modal-description">
 <div class="application-modal-shell">
  <button class="application-close callback-modal-close" type="button" aria-label="Закрыть форму"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
  <div class="application-modal-copy">
   <h2 id="callback-modal-title">Заказать звонок</h2>
   <p id="callback-modal-description">Посмотрю ваш дом на карте, обсудим балкон или лоджию и рассчитаем примерную стоимость.</p>
  </div>
  <form class="contact-form application-form" data-lead-form="callback" novalidate>
   ${contactInputs({compact:true})}
   <p class="form-error" role="alert"></p>
   <button class="button" type="submit" disabled>Заказать звонок</button>
   ${consent('callback-modal-consent')}
  </form>
 </div>
</dialog>`;

const giftLeadModal=({description='',note='Перезвоним в течение 10 мин.',consentAfterSubmit=true}={})=>{
 const terms=consent('callback-modal-consent');
 const action=`<p class="form-error" role="alert"></p><button class="button" type="submit" disabled>Заказать звонок ${buttonArrow}</button>`;
 return `<dialog class="application-modal callback-modal" id="callback-modal" aria-labelledby="callback-modal-title"><div class="application-modal-shell"><button class="application-close callback-modal-close" type="button" aria-label="Закрыть форму">×</button><div class="application-modal-copy"><p class="eyebrow">МЫ ПЕРЕЗВОНИМ</p><h2 id="callback-modal-title">Заказать звонок</h2>${description?`<p>${esc(description)}</p>`:''}<strong>Ежедневно, с 9:00 до 21:00</strong></div><form class="contact-form application-form" data-lead-form="callback" novalidate>${contactInputs()}${consentAfterSubmit?action+terms:terms+action}<p class="contact-note">${esc(note)}</p></form></div></dialog>`;
};

const retentionModal=()=>`<dialog class="retention-modal" id="retention-modal" aria-labelledby="retention-title" aria-describedby="retention-description"><div class="retention-shell"><button class="retention-close" type="button" data-retention-close aria-label="Закрыть предложение звонка" autofocus><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button><div class="retention-copy"><h2 id="retention-title">Можно вам <span class="retention-title-accent">позвонить?</span></h2><div class="retention-photo"><img src="/assets/callback-consultant-v9.webp" srcset="/assets/callback-consultant-v9-320.webp 320w, /assets/callback-consultant-v9-480.webp 480w, /assets/callback-consultant-v9.webp 960w" sizes="(max-width:444px) calc(100vw - 24px), (max-width:641px) 420px, 410px" width="960" height="1200" loading="lazy" decoding="async" alt="Консультант с телефоном за рабочим столом"></div><p class="retention-description" id="retention-description">Посмотрю ваш дом на карте, обсудим балкон или лоджию и рассчитаем примерную стоимость.</p><form class="retention-form" data-lead-form="callback-popup" novalidate><input type="hidden" name="trigger" value=""><label class="retention-phone-field" for="retention-phone"><span class="sr-only">Ваш номер телефона</span>${uiIcon('phone').replace('<svg','<svg width="21" height="21"')}<input id="retention-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="18" value="+7 (___) ___-__-__" placeholder="+7 (___) ___-__-__" required></label><div class="honeypot" aria-hidden="true"><label>Сайт<input name="website" tabindex="-1" autocomplete="off"></label></div><p class="form-error" role="alert"></p><button class="button retention-submit" type="submit" disabled>${uiIcon('phone','button-icon').replace('<svg','<svg width="20" height="20"')} Жду звонка</button>${consent('retention-consent')}</form><p class="retention-direct-call">Или позвоните нам:<a class="phone retention-phone" href="tel:${company.tel}" data-event="phone_click" data-retention-phone>${company.phone}</a></p></div></div></dialog>`;

const giftBadge=()=>`<button class="gift-badge" type="button" data-gift-open aria-haspopup="dialog" aria-controls="gift-modal" aria-label="Подарок до ${promotionDeadline} — выбрать подарок"><span>Подарок до ${promotionDeadline}</span><span class="gift-badge-icon" aria-hidden="true"><img class="gift-3d-fallback" src="/assets/promo-gift-gold.webp" width="192" height="192" alt="" aria-hidden="true"></span></button>`;
const giftDialogs=service=>{
 const choices=promotionSection(service).replaceAll('promotion-title','gift-title').replaceAll('data-application','data-promo-choice');
 const lead=giftLeadModal({
  consentAfterSubmit:false,
  description:'Оставьте имя и телефон. Менеджер свяжется с вами и уточнит условия акции для вашего комплексного заказа.',
  note:'Перезвоним в рабочее время.'
 }).replaceAll('callback-modal','gift-lead-modal').replace('data-lead-form="callback"','data-lead-form="transformation"').replace('МЫ ПЕРЕЗВОНИМ','ВАШ ПОДАРОК').replace('Заказать звонок','Получить подарок').replace('<strong>Ежедневно, с 9:00 до 21:00</strong>','<strong data-gift-selected></strong>').replace('novalidate>','novalidate><input type="hidden" name="project">');
 return `<dialog class="gift-modal" id="gift-modal" aria-labelledby="gift-title"><button type="button" class="gift-close" data-gift-close aria-label="Закрыть акцию"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>${choices}</dialog>${lead}`;
};

export function shellWithQuiz(body,options){const path=options?.path||'/';const pageContext=serviceForPath(path)||projects.find(item=>path===`/nashi-raboty/${item.slug}/`)||null;let pageBody=body.includes('id="quiz-modal"')?body:body+quizModal(pageContext,{withGlazingChoice:path==='/'});if(!pageBody.includes('id="callback-modal"'))pageBody+=callbackModal();const giftTarget=/<div class="(?:hero-visual|landing-photo|case-photo)(?:\s[^"]*)?"[^>]*>/;if(!pageBody.includes('data-gift-open'))pageBody=giftTarget.test(pageBody)?pageBody.replace(giftTarget,match=>match+giftBadge()):'<div class="container gift-banner">'+giftBadge()+'</div>'+pageBody;pageBody+=giftDialogs(pageContext||{title:'Балкон или лоджия под ключ'});return shell(pageBody,options).replace('/app.js?v=performance-1','/app.js?v=performance-context-1').replace(`<a class="messenger" href="${company.telegram}" target="_blank" rel="noopener" data-event="telegram_click">Написать в Telegram ${arrow}</a>`,socialIconLinks('final-social-icons')).replace(`<a href="${company.telegram}" target="_blank" rel="noopener" data-event="telegram_click">Telegram ↗</a>`,socialIconLinks('footer-social-icons'));}
const certificateFiles=['cert-01.png','cert-02.png','cert-03.jpg','cert-04.jpg','cert-05.jpg','cert-06.jpg','cert-07.jpg','cert-08.png','cert-09.jpg','cert-10.jpg','cert-11.jpg','cert-12.png','cert-13.png','cert-14.png'];
export const certificates=()=>`<section class="certificates-section" id="certificates" data-certificates><div class="section container"><div class="certificates-heading"><div><p class="eyebrow">ДОКУМЕНТЫ И ГАРАНТИИ</p><h2>Сертификаты соответствия</h2></div><div class="certificate-count"><span><strong data-cert-current>1</strong> / ${certificateFiles.length}</span></div></div><div class="certificate-gallery"><div class="certificate-track" data-cert-track tabindex="0" role="region" aria-label="Слайдер сертификатов">${certificateFiles.map((file,i)=>`<figure class="certificate-card"><a href="/assets/certificates/${file}" data-cert-open aria-haspopup="dialog" aria-controls="certificate-modal" aria-label="Открыть сертификат ${i+1} крупно"><span class="certificate-paper"><img src="/assets/certificates/${file}" width="566" height="800" loading="lazy" decoding="async" alt="Сертификат соответствия №${i+1} — документ ArtBalkon"></span><span class="certificate-caption"><span>СЕРТИФИКАТ</span></span></a></figure>`).join('')}</div><div class="certificate-controls"><button type="button" data-cert-prev aria-label="Предыдущий сертификат">${uiIcon('arrowLeft','certificate-arrow').replace('<svg','<svg width="24" height="24"')}</button><button type="button" data-cert-next aria-label="Следующий сертификат">${uiIcon('arrowRight','certificate-arrow').replace('<svg','<svg width="24" height="24"')}</button></div></div></div><dialog class="certificate-modal" id="certificate-modal" aria-labelledby="certificate-modal-title"><div class="certificate-modal-shell"><div class="certificate-modal-head"><h2 id="certificate-modal-title" aria-live="polite">Сертификат</h2><button class="comparison-close" type="button" data-cert-close aria-label="Закрыть сертификат">×</button></div><div class="certificate-modal-view"><img data-cert-image src="${imagePlaceholder(566,800)}" width="566" height="800" alt="Сертификат соответствия"><button class="comparison-nav certificate-modal-prev" type="button" data-cert-modal-prev aria-label="Предыдущий сертификат">${uiIcon('chevronLeft','control-arrow')}</button><button class="comparison-nav certificate-modal-next" type="button" data-cert-modal-next aria-label="Следующий сертификат">${uiIcon('chevronRight','control-arrow')}</button></div></div></dialog></section>`;
export function contact(context=null){
 const marker=`${context?.slug||''} ${context?.title||''} ${context?.type||''}`.toLowerCase();
 const isCombinedService=['osteklenie-i-otdelka-balkonov','osteklenie-balkonov','uteplenie-balkonov','otdelka-balkonov','balkon-pod-klyuch'].includes(context?.slug)||(context?.landingVariant&&!['osteklenie-balkona-s-vynosom','osteklenie-balkona-v-hrushchevke'].includes(context.slug));
 const subject=isCombinedService
  ?{own:'свой балкон или лоджию',office:'ваш балкон или лоджию'}
  :/(?:lodzh|лоджи)/.test(marker)
  ?{own:'свою лоджию',office:'вашу лоджию'}
  :/(?:kottedzh|коттедж|загородн|дом)/.test(marker)
   ?{own:'свой дом, веранду или террасу',office:'ваш проект остекления'}
   :/(?:obedinenie|объединение)/.test(marker)
    ?{own:'своё новое пространство',office:'ваш проект объединения'}
    :context
     ?{own:'свой балкон',office:'ваш балкон'}
     :{own:'свой балкон или лоджию',office:'ваш балкон или лоджию'};
 const finalCta=`<section class="container final-section final-visual-cta" id="callback" aria-labelledby="final-cta-title"><img class="final-cta-background" src="/assets/optimized/concept-finishing.webp" alt="" aria-hidden="true" loading="lazy" decoding="async" width="960" height="640"><div class="final-copy"><p class="eyebrow">ЗАМЕР И ВЫЕЗД БЕСПЛАТНО</p><h2 id="final-cta-title">Оставьте заявку<br> на замер</h2><p class="explanatory-subtitle explanatory-subtitle--light">Расскажите, каким хотите видеть ${subject.own}. Уточним детали, ответим на вопросы и подготовим предварительный расчёт.</p><div class="final-links"><a href="tel:${company.tel}" class="big-phone" data-event="phone_click">${company.phone}</a><a class="final-email" href="mailto:${company.email}">${company.email}</a><a class="messenger" href="${company.telegram}" target="_blank" rel="noopener" data-event="telegram_click">Написать в Telegram ${arrow}</a></div></div><form class="contact-form final-lead-form" data-lead-form="contact" novalidate><h3>Обсудим проект</h3><p class="final-form-intro">Оставьте контакты — перезвоним и договоримся об удобном времени замера.</p>${contactFields('contact-consent')}<p class="form-error" role="alert"></p><button class="button" type="submit" disabled>Отправить заявку ${buttonArrow}</button></form></section>`;
 const officeFrame=`<iframe src="https://yandex.ru/map-widget/v1/?um=constructor%3A39574105600d7e88580935f2a3f26d12b962e6e701aa48792fcf7cf24dae4776&amp;source=constructor" loading="lazy" title="Офис ArtBalkon на Яндекс Картах" allowfullscreen></iframe>`;
 const contactLocation=`<section class="container contact-location" id="contacts" aria-labelledby="office-title"><div class="contact-location-copy"><p class="eyebrow">ОФИС ARTBALKON</p><h2 id="office-title">Будем рады<br>встрече с вами</h2><p class="contact-location-intro explanatory-subtitle">Обсудим ${subject.office}, покажем материалы и ответим на вопросы. Пожалуйста, договоритесь о встрече заранее.</p><div class="contact-location-details"><div class="contact-location-detail"><div><small>Адрес</small><p>${company.address}</p></div></div><div class="contact-location-detail"><div><small>Посещение офиса</small><p>По предварительной записи</p></div></div><div class="contact-location-detail"><div><small>Связаться с нами</small><a href="tel:${company.tel}" data-event="phone_click">${company.phone}</a>${emailLink}</div></div></div><div class="contact-location-actions"><div class="contact-socials" role="group" aria-label="Социальные сети и мессенджеры"><a class="contact-social" href="${company.telegram}" target="_blank" rel="noopener" data-event="telegram_click"><img src="/assets/telegram-logo.svg" width="128" height="128" alt="" aria-hidden="true"><span>Telegram</span></a><a class="contact-social contact-social-max" href="${company.max}" target="_blank" rel="noopener"><img src="/assets/optimized/max-app-icon-128.webp" width="128" height="128" alt="" aria-hidden="true"><span>MAX</span></a><a class="contact-social" href="${company.vk}" target="_blank" rel="noopener"><img class="contact-social-vk" src="/assets/vk-logo.svg" width="48" height="48" alt="" aria-hidden="true"><span>ВКонтакте</span></a></div></div></div><div class="contact-map"><template data-office-map>${officeFrame}</template><noscript>${officeFrame}</noscript><a class="contact-map-label" href="https://yandex.ru/maps/org/${yandexReviews.organizationId}/" target="_blank" rel="noopener" aria-label="Открыть офис ArtBalkon в Люберцах на Яндекс Картах"><strong>ArtBalkon ${buttonArrow}</strong><span>Люберцы · офис 5</span></a></div></section>`;
 return finalCta+contactLocation;
}
export function footer(path='/'){const sectionBase=serviceForPath(path)?'':'/';return `<footer class="footer"><div class="container footer-grid"><div>${brand(path)}<p>Остекление, утепление и отделка<br>балконов и лоджий в Москве и Московской области.</p></div><div><p class="footer-title">Что мы делаем</p>${services.filter(s=>['osteklenie-balkonov','uteplenie-balkonov','otdelka-balkonov','osteklenie-i-otdelka-balkonov'].includes(s.slug)).map(s=>`<a href="/${s.slug}/">${s.title}</a>`).join('')}</div><div><p class="footer-title">ArtBalkon</p><a href="${sectionBase}#before-after">Наши работы</a><a href="${sectionBase}#reviews">Отзывы</a><a href="${sectionBase}#contacts">Контакты</a></div><div><a class="phone" href="tel:${company.tel}" data-event="phone_click">${uiIcon('phoneOutline','footer-contact-icon')}${company.phone}</a>${renderEmailLink(uiIcon('mail','footer-contact-icon'))}<p>${company.hours}</p><p>${company.address}<br>Посещение по предварительной записи.</p><a href="${company.telegram}" target="_blank" rel="noopener" data-event="telegram_click">Telegram ↗</a></div></div><div class="container footer-bottom"><a class="footer-copyright" href="https://romanulin.ru/" target="_blank" rel="noopener">© <span data-year>${new Date().getFullYear()}</span> ArtBalkon</a><a href="/privacy/">Политика конфиденциальности</a><a href="/consent/">Согласие на обработку данных</a><span>Москва и Московская область</span></div></footer>`;}
const absoluteUrl=value=>value.startsWith('http')?value:`${company.origin}${value}`;
const serviceRegion=[{'@type':'City',name:'Москва'},{'@type':'AdministrativeArea',name:'Московская область'}];
const structuredData=({path,title,description,image})=>{
 const canonical=`${company.origin}${path}`,imageUrl=absoluteUrl(image),businessId=`${company.origin}/#business`,websiteId=`${company.origin}/#website`;
 const service=serviceForPath(path);
 const graph=[
  {'@type':['HomeAndConstructionBusiness','LocalBusiness'],'@id':businessId,name:company.name,alternateName:'АртБалкон',url:`${company.origin}/`,logo:{'@type':'ImageObject',url:absoluteUrl('/assets/artbalkon-logo.svg')},image:imageUrl,telephone:company.tel,email:company.email,address:{'@type':'PostalAddress',addressLocality:'Люберцы',addressRegion:'Московская область',streetAddress:'Октябрьский проспект, 209, офис 5',addressCountry:'RU'},areaServed:serviceRegion,sameAs:[company.channel,company.vk,company.reviews,company.avito.split('?')[0]]},
  {'@type':'WebSite','@id':websiteId,url:`${company.origin}/`,name:company.name,alternateName:'АртБалкон',publisher:{'@id':businessId},inLanguage:'ru-RU'},
  {'@type':'WebPage','@id':`${canonical}#webpage`,url:canonical,name:title,description,isPartOf:{'@id':websiteId},about:{'@id':businessId},...(service?{mainEntity:{'@id':`${canonical}#service`}}:{}),primaryImageOfPage:{'@type':'ImageObject',url:imageUrl},inLanguage:'ru-RU'}
 ];

 const project=projects.find(item=>path===`/nashi-raboty/${item.slug}/`);
 if(service){
  const seo=serviceSeo[service.slug],price=service.heroPrice?Number(service.heroPrice.replace(/\D/g,'')):prices[service.price];
  const unit=service.heroPrice?(service.heroPriceUnit||''):'/м²';
  graph.push({'@type':'Service','@id':`${canonical}#service`,name:service.h1,serviceType:service.h1.replace(/ в Москве и Московской области$/,''),description,url:canonical,mainEntityOfPage:{'@id':canonical+'#webpage'},image:imageUrl,provider:{'@id':businessId},areaServed:serviceRegion,...(!showHeroPrices||price==null?{}:{offers:{'@type':'Offer',priceCurrency:'RUB',url:canonical,priceSpecification:{'@type':unit?'UnitPriceSpecification':'PriceSpecification',minPrice:price,priceCurrency:'RUB',...(unit?{unitText:unit.replace(/^\//,'')}: {})}}})});
  if(seo?.faq?.length){
   graph.find(node=>node['@type']==='WebPage').hasPart={'@id':canonical+'#faq'};
   graph.push({'@type':'FAQPage',inLanguage:'ru-RU',about:{'@id':canonical+'#service'},'@id':`${canonical}#faq`,isPartOf:{'@id':`${canonical}#webpage`},mainEntity:seo.faq.map(([question,answer])=>({'@type':'Question',name:question,acceptedAnswer:{'@type':'Answer',text:answer}}))});
  }
 }
 if(project)graph.push({'@type':'Article','@id':`${canonical}#project`,headline:project.title,description:project.intro,url:canonical,image:imageUrl,author:{'@id':businessId},publisher:{'@id':businessId},about:project.type,inLanguage:'ru-RU'});
 return {'@context':'https://schema.org','@graph':graph};
};
export function shell(body,{title='Балконы и лоджии под ключ в Москве и Московской области — ArtBalkon',description='Остекление, утепление и внутренняя отделка балконов и лоджий с гарантией по договору.',path='/',noindex=false,image='/assets/hero-balcony-v2.webp'}={}){
 // Pages without a consultation hero show the same scores below their title.
 const trackVisits=process.env.SITE_STATIC_ONLY!=='true'&&company.origin==='https://artbalkon.site';
 const preview=body.includes('id="ab-quick"');
 if(!preview&&!body.includes('class="hero-rating-badges"'))body=body.replace(/<\/h1>/,()=>'</h1><div class="page-rating-row">'+heroRatingBadges()+'</div>');
 const canonical=`${company.origin}${path}`,imageUrl=absoluteUrl(image),schema=structuredData({path,title,description,image}),ogType=path.startsWith('/nashi-raboty/')&&path!=='/nashi-raboty/'?'article':'website';
 return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${trackVisits?`<link rel="preconnect" href="https://mc.yandex.ru"><link rel="preconnect" href="https://cdn.callibri.ru"><link rel="dns-prefetch" href="https://module.callibri.ru"><link rel="dns-prefetch" href="https://cdn.gudok.tel">`:''}<meta name="theme-color" content="#00777e"><meta name="google-site-verification" content="1zFjALKtDQhRt3krz18zPgTMwcS87jTN1yLTm0X5BU8"><meta name="yandex-verification" content="2041860d5f693f62"><meta name="color-scheme" content="light"><meta name="referrer" content="strict-origin-when-cross-origin"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="${noindex?'noindex,follow':'index,follow,max-image-preview:large'}"><link rel="canonical" href="${esc(canonical)}"><link rel="alternate" hreflang="ru-RU" href="${esc(canonical)}"><link rel="alternate" hreflang="x-default" href="${esc(canonical)}"><meta property="og:type" content="${ogType}"><meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="ArtBalkon"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(imageUrl)}"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(imageUrl)}"><link rel="icon" href="/favicon.ico" type="image/vnd.microsoft.icon" sizes="16x16 32x32 48x48 120x120"><link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180"><link rel="preload" href="/assets/fonts/manrope-variable-cyrillic.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/manrope-variable-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/styles.css?v=performance-1"><style id="retention-popup-styles">${retentionPopupStyles}</style><script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script><script defer src="/app.js?v=performance-1"></script>${trackVisits?`<script src="https://cdn.callibri.ru/callibri.js" defer></script><!-- Yandex.Metrika counter -->
<script>
    (function(m,e,t,r,i,k,a){
        m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
        m[i].l=1*new Date();
        for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
        k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
    })(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=113425011', 'ym');

    ym(113425011, 'init', {ssr:true, webvisor:true, clickmap:true, ecommerce:"dataLayer", referrer: document.referrer, url: location.href, accurateTrackBounce:true, trackLinks:true});
</script>
<!-- /Yandex.Metrika counter -->`:''}</head><body${preview&&path!=='/'?' class="turnkey-page ab-service-page"':!noindex&&path==='/'?' class="turnkey-page"':''}>${trackVisits?`<noscript><div><img src="https://mc.yandex.ru/watch/113425011" style="position:absolute; left:-9999px;" alt="" /></div></noscript>`:''}${header(path,preview)}<aside class="cookie-notice" id="cookie-notice" aria-label="Использование файлов cookie" hidden><p>Мы используем файлы cookie для работы сайта и аналитики. Подробнее — в <a href="/privacy/">политике конфиденциальности</a>.</p><button class="button button-small cookie-notice-accept" type="button" data-cookie-dismiss>Принять</button></aside><main id="main"><noscript><div class="container"><p class="contact-note">Для отправки заявки включите JavaScript или позвоните <a href="tel:${company.tel}">${company.phone}</a>.${emailLink}</p></div></noscript>${body}</main>${footer(path)}${retentionModal()}<button class="scroll-top" id="scroll-top" type="button" aria-label="Вернуться наверх" title="Наверх" hidden>${uiIcon('arrowUp','control-arrow')}</button></body></html>`;
}
const heroRatingBadges=()=>`<div class="hero-rating-badges" role="group" aria-label="Рейтинги на независимых площадках"><a class="hero-rating-badge" href="${company.reviews}" target="_blank" rel="noopener" aria-label="Яндекс Карты: рейтинг ${yandexRatingScore} из 5, ${yandexReviewCount}"><span class="hero-rating-details"><span class="hero-rating-score"><img src="/assets/yandex-maps-rating-icon.png" width="64" height="64" alt="Яндекс Карты"><strong>${yandexRatingScore} <span class="hero-rating-star" aria-hidden="true">★</span></strong></span><span class="hero-rating-meta"><span class="hero-rating-count">${yandexReviewCount}</span><span class="hero-rating-platform">на Яндекс Картах</span></span></span></a><a class="hero-rating-badge" href="${company.avito}" target="_blank" rel="noopener" aria-label="Авито: рейтинг 4,9 из 5, ${avitoReviewCount}"><span class="hero-rating-details"><span class="hero-rating-score"><img src="/assets/avito-rating-icon.svg" width="64" height="64" alt="Авито"><strong>4,9 <span class="hero-rating-star" aria-hidden="true">★</span></strong></span><span class="hero-rating-meta"><span class="hero-rating-count">${avitoReviewCount}</span><span class="hero-rating-platform">на Авито</span></span></span></a></div>`;
// The home and service pages share the same quick estimate on GitHub Pages.
const previewLeadSection=service=>previewHero({
 consent,ratings:heroRatingBadges(),uiIcon,gift:giftBadge(),esc,projectDisplayTitle,service,
 heading:service&&headingWithLocation(service.h1),price:service&&servicePrice(service)
});
// Keep the full service layout as the reference used by the shared template tests.
export function previewHome(){
 const service=serviceForPath('/');
 const calculator=finishingCalculator(emailLink)
  .replace('CALCULATOR_CONTACT_FIELDS',contactFields('finishing-calc-consent'))
  .replace('<span>Калькулятор:</span> рассчитайте стоимость балкона онлайн','Калькулятор');
 const measurement=contact(service)
  .replace('Оставьте заявку<br> на замер','Запишитесь на бесплатный замер')
  .replace('Оставьте контакты — перезвоним и договоримся об удобном времени замера.','Оставьте номер телефона. Согласуем день и время выезда замерщика.')
  .replace('Отправить заявку','Записаться на замер');
 return [
  previewLeadSection(),
  calculator,
  reviewsSection().replace('Что говорят наши клиенты','Что говорят заказчики о нашей работе'),
  partnerBrandsSection(),
  processVideoSection().replace('Видео: процесс работы<br><span>До и после</span>','Как проходит монтаж и что получается в итоге'),
  // Legacy bundled-service URLs point to the existing turnkey scope question.
  serviceFaqSection(service).replace('<details>','<details id="complex-options">'),
  quiz(service,{sharedQuestions:true,sectionId:'cost-quiz'}),
  certificates(),
  measurement
 ].join('\n');
}
export function home(){
 const service=serviceForPath('/');
 return servicePageWithSeo(service,{home:true});
}
const heroPriceMarkup=(value,unit='')=>{
 if (!showHeroPrices) return '';
 const text=String(value),parts=text.match(/^(от)(\s+)(.*)$/u);
 const prefix=parts?`<span class="hero-price-from">${esc(parts[1])}</span>${esc(parts[2])}`:'';
 const amount=parts?parts[3]:text;
 return `<p class="landing-price"><span class="hero-price-line">${prefix}<span class="hero-price-amount">${esc(amount)}</span>${unit?` <small class="hero-price-unit">${esc(unit)}</small>`:''}</span></p>`;
};
const servicePrice=s=>s.heroPrice?heroPriceMarkup(s.heroPrice,s.heroPriceUnit):prices[s.price]===null?'':heroPriceMarkup(money(prices[s.price]),'/м²');
export function servicePage(s,{home=false}={}){const heroButtonClass=s.slug==='osteklenie-balkonov'?'button-icon-placeholder':'';return `<section class="container landing-hero${home?' home-hero':''}${s.slug==='uteplenie-balkonov'?' insulation-hero':''}"><div class="landing-grid${s.slug==='osteklenie-i-otdelka-balkonov'?' repair-hero-grid':''}"><div class="landing-copy"><div class="landing-copy-main"><h1>${headingWithLocation(s.h1)}</h1>${servicePrice(s)}<div class="hero-cta-stack">${button('Получить консультацию','#quiz',heroButtonClass,true,true)}${heroRatingBadges()}</div></div></div>${serviceHeroSlideshow(s,{home})}</div>${landingTrust()}</section>${campaignOffer()}${quiz(s)}${contact(s)}`;}
const turnkeyIncludedExtrasSection=service=>{
 if(service?.slug!=='balkon-pod-klyuch')return '';
 const items=[
  ['krysha-nad-balkonom','Крыша над балконом','Проектируем и монтируем крышу вместе с остеклением балкона.'],
  ['mebel-dlya-balkona','Мебель для балкона или лоджии','Шкафы, тумбы и столешницы проектируем только в составе комплексного заказа с остеклением и отделкой.'],
  ['elektrika-na-balkone','Электрика и освещение','Свет, розетки и выключатели закладываем до чистовой отделки как часть проекта под ключ.']
 ];
 const cards=items.map(([slug,title,text])=>{
  const project=slug==='elektrika-na-balkone'?serviceBeforeAfterProjects[slug].find(project=>project.title==='Два бра и удобные розетки'):serviceBeforeAfterProjects[slug][0];
  const before=beforePhotoAsset(project.before),after=afterPhotoAsset(project.after);
  const previewPrefix=slug==='krysha-nad-balkonom'?'roof':slug==='elektrika-na-balkone'?'lighting':null;
  const previewBefore=previewPrefix && slug!=='elektrika-na-balkone'?`extras-expanded-v1/${previewPrefix}-before.webp`:before;
  const previewAfter=previewPrefix && slug!=='elektrika-na-balkone'?`extras-expanded-v1/${previewPrefix}-after.webp`:after;
  const beforeVisualized=Boolean(project.beforeVisualized||project.visualized),beforeReal=project.beforeReal??!beforeVisualized;
  const beforeAlt='до работ';
  const afterAlt='после работ';
  return `<article class="turnkey-extra-card reveal${project.roofComparison||project.electricalComparison?' turnkey-extra-full-photo':''}"><div class="turnkey-extra-media"><span class="before-after-preview"><span><img src="/assets/${previewBefore}" width="960" height="1280" loading="lazy" decoding="async" alt="${esc(projectDisplayTitle(project))} — ${beforeAlt}"><b>До</b></span><span><img src="/assets/${previewAfter}" width="960" height="1280" loading="lazy" decoding="async" alt="${esc(projectDisplayTitle(project))} — ${afterAlt}"><b>После</b></span></span></div><div class="turnkey-extra-body"><h3>${title}</h3><p>${text}</p></div></article>`;
 }).join('');
 return `<section class="section container turnkey-extras" id="complex-options"><div class="section-heading services-heading"><div><h2>Дополнительные услуги</h2><p class="services-subtitle explanatory-subtitle">Эти работы выполняем только вместе с остеклением и отделкой — как часть одного комплексного заказа.</p></div></div><div class="turnkey-extra-grid">${cards}</div></section>`;
};
const glazingChoiceSection=()=>{
 const choices=[
  {key:'cold',className:'glazing-choice-card--cold',title:'Холодный балкон',subtitle:'Для сезонного использования',alt:'Балкон с холодным алюминиевым остеклением',features:[
   ['rain','Защита от осадков и ветра','Надёжно защищает от дождя, снега и пыли.'],
   ['storage','Хранение вещей','Удобное место для сезонных вещей.'],
   ['coins','Доступная стоимость','Алюминиевый профиль с одинарным стеклом.']
  ]},
  {key:'warm',className:'glazing-choice-card--warm',title:'Тёплый балкон',subtitle:'Комфорт круглый год',alt:'Утеплённый балкон с тёплым остеклением',features:[
   ['thermometer','Тепло даже зимой','С утеплением и источником обогрева.'],
   ['chair','Можно использовать как кабинет','Дополнительное пространство для работы.'],
   ['sound','Улучшает шумоизоляцию','ПВХ-профиль со стеклопакетом.']
  ]}
 ];
 return `<section class="section container glazing-choice" id="cold-warm-balcony" aria-labelledby="glazing-choice-title"><div class="section-heading"><div><h2 id="glazing-choice-title">Холодный или <span class="glazing-choice-title-accent">тёплый балкон?</span></h2><p class="section-description explanatory-subtitle">Выберите вариант, который подходит именно вам</p></div></div><div class="glazing-choice-grid">${choices.map(choice=>`<article class="glazing-choice-card ${choice.className}" data-glazing-choice="${choice.key}" aria-labelledby="glazing-choice-${choice.key}"><figure class="glazing-choice-media"><img src="/assets/glazing-choice-v2/${choice.key}-balcony.webp" width="1536" height="1024" loading="lazy" decoding="async" alt="${esc(choice.alt)}"></figure><div class="glazing-choice-body"><h3 id="glazing-choice-${choice.key}">${esc(choice.title)}</h3><p class="glazing-choice-subtitle">${esc(choice.subtitle)}</p><ul class="glazing-choice-features">${choice.features.map(([icon,title,description])=>`<li><span class="glazing-choice-icon">${uiIcon(icon)}</span><div><h4>${esc(title)}</h4><p>${esc(description)}</p></div></li>`).join('')}</ul><div class="glazing-choice-footer"><p class="glazing-choice-price"><span class="glazing-choice-from">от</span> <strong>${prices[choice.key].toLocaleString('ru-RU')} ₽<span class="glazing-choice-unit">/м²</span></strong></p>${button('Рассчитать стоимость','#quiz','glazing-choice-cta button-no-icon')}</div></div></article>`).join('')}</div></section>`;
};

// Keep the full project overview shared while retaining each page's own hero and forms.
const mergedTurnkeyProjects=()=>{
 const cases=new Set(),photos=new Set();
 return [...beforeAfterProjects,...serviceBeforeAfterProjects['balkon-pod-klyuch']].filter(project=>{
  const caseId=portfolioCaseId(project),after=afterPhotoAsset(project.after);
  if(cases.has(caseId)||photos.has(after))return false;
  cases.add(caseId);photos.add(after);return true;
 });
};
const completeProjectSections=(service=null,{home=false}={})=>{
 const items=service?mergedTurnkeyProjects():beforeAfterProjects;
 return `${beforeAfterSection(items,{serviceTitle:service?.title||''})}
${home?inlineEstimate(service):quiz(service,{sharedQuestions:true})}
${partnerBrandsSection()}
${promotionSection(service||{title:'Балкон или лоджия под ключ'})}
${reviewsSection()}
${home?'':thermalInspectionSection()}
${processVideoSection()}
${service?.slug==='balkon-pod-klyuch'?glazingChoiceSection():''}
${turnkeyIncludedExtrasSection(service)}
${aboutAndWasteSection()}
${finishingStylesSection()}
${socialSubscribeSection()}`;
};
const glazingBenefitsShowcases={
 'holodnoe-osteklenie':{title:'Преимущества холодного остекления',intro:'Практичное решение для балкона, которому прежде всего нужна защита от улицы без устройства тёплого контура.',image:'cold-sliding-glazing-v2.png',width:1536,height:1152,alt:'Готовый балкон с раздвижным холодным алюминиевым остеклением ArtBalkon',caption:'Готовая работа · раздвижное холодное остекление',items:[['Лёгкая конструкция','Создаёт меньшую нагрузку на основание и подходит для многих типовых балконов.'],['Защита от погоды','Закрывает пространство от дождя, снега, ветра и городской пыли.'],['Удобное открывание','Раздвижные створки движутся по направляющим и не занимают место внутри балкона.'],['Рациональная стоимость','Практичный вариант для сезонного использования и хранения.']],note:'Холодная система не поддерживает жилую температуру зимой — это важно учитывать при выборе.'},
 'teploe-osteklenie':{title:'Преимущества тёплого остекления',intro:'Основа для кабинета, зоны отдыха или другого пространства, которым планируют пользоваться круглый год.',image:'service-before-after/glazing-new-05-after.jpg',width:887,height:887,alt:'Готовая лоджия с тёплым остеклением ArtBalkon',caption:'Готовая работа · тёплое остекление',items:[['Сохранение тепла','Многокамерный профиль и подходящий стеклопакет уменьшают теплопотери.'],['Защита от шума','Герметичная конструкция делает городской шум заметно тише.'],['Комфортный микроклимат','Качественные примыкания помогают избежать сквозняков и промерзания.'],['Гибкая комплектация','Подбираем профиль, стеклопакет и фурнитуру под расположение и задачи балкона.']],note:'Для зимнего комфорта тёплые окна дополняют утеплением стен, пола и потолка и безопасным обогревом.'},
 'panoramnoe-osteklenie':{title:'Преимущества панорамного остекления',intro:'Выразительное решение с большой площадью стекла, которое меняет восприятие балкона и фасада.',image:'service-before-after/panoramic-glazing-after.jpg',width:768,height:1024,alt:'Готовый балкон с панорамным остеклением ArtBalkon',caption:'Готовая работа · панорамное остекление',items:[['Больше дневного света','Остекление от пола визуально раскрывает пространство и лучше пропускает свет.'],['Открытый обзор','Минимум глухих участков сохраняет вид и ощущение простора.'],['Современный внешний вид','Тонкое деление и аккуратный профиль подчёркивают архитектуру дома.'],['Безопасная конструкция','Секции, стекло и крепления рассчитываем с учётом размеров и нагрузки.']],note:'Возможность панорамного остекления определяем после осмотра плиты, парапета и требований к фасаду.'},
 'frantsuzskoe-osteklenie':{title:'Преимущества французского остекления',intro:'Оконная конструкция от пола до потолка открывает вид и делает балкон светлее. Комплектацию подбираем под ваш дом и задачи.',image:'service-before-after/panoramic-glazing-after.jpg',width:768,height:1024,alt:'Пример французского остекления балкона от пола до потолка',caption:'Вариант остекления от пола до потолка',items:[['Больше света','Остеклённая нижняя часть пропускает дневной свет и визуально раскрывает пространство.'],['Открытый вид','Вместо обычного глухого парапета — нижние оконные секции с выбранным заполнением.'],['Выбор по назначению','Подбираем холодный или тёплый профиль, стеклопакеты и удобные створки.'],['Продуманная безопасность','Оцениваем основание, нижние секции и крепления, учитываем приватность и условия ухода.']],note:'Возможность изменения парапета и остекления от пола определяем после осмотра балкона. Точную комплектацию и стоимость согласуем по замеру.'}
};
const glazingBenefitsShowcase=service=>{const data=glazingBenefitsShowcases[service?.slug];if(!data)return '';return `<section class="glazing-benefits-showcase${service.slug==='holodnoe-osteklenie'?' glazing-benefits-showcase--cold':''}${['panoramnoe-osteklenie','frantsuzskoe-osteklenie'].includes(service.slug)?' glazing-benefits-showcase--compact':''}" aria-labelledby="glazing-benefits-title"><div class="container glazing-benefits-showcase-grid"><div class="glazing-benefits-copy"><div class="glazing-benefits-heading"><h2 id="glazing-benefits-title">${data.title}</h2><p class="glazing-benefits-intro explanatory-subtitle">${data.intro}</p></div><div class="glazing-benefits-overlay"><ul>${data.items.map(([title,text],index)=>`<li class="glazing-benefit-item${index===0?' is-open':''}"><h3 class="glazing-benefit-heading"><button class="glazing-benefit-toggle" type="button" aria-expanded="${index===0?'true':'false'}"><span class="glazing-benefit-check" aria-hidden="true">✓</span><span class="glazing-benefit-title">${title}</span><span class="glazing-benefit-marker" aria-hidden="true">+</span></button></h3><p>${text}</p></li>`).join('')}</ul><p class="glazing-benefits-note">${data.note}</p>${button('Получить консультацию','#quiz')}</div></div><figure class="glazing-benefits-photo reveal"><img src="/assets/${data.image}" width="${data.width}" height="${data.height}" loading="lazy" decoding="async" alt="${data.alt}"><figcaption>${data.caption}</figcaption></figure></div></section>`;};
export function servicePageWithSeo(s,{home=false,preview=false}={}){
 const isTurnkey=s.slug==='balkon-pod-klyuch';
 const serviceProjects=serviceBeforeAfterProjects[s.slug]||[];

 const thermalSection=thermalInspectionForService(s);
 const thermalAfterMaterials=/^uteplenie-(?:balkonov|lodzhii)$/.test(s.slug);
 const scopedQuiz=quiz(s,{sharedQuestions:true});
 const finishingMaterials=(/^otdelka-(?:balkonov|lodzhii)$/.test(s.slug)||s.slug==='osteklenie-i-otdelka-balkonov')?sourceServiceDetailsSection(s):'';
 const finishingOptions=s.slug==='otdelka-balkonov'?finishingStylesSection():'';
 const calculator=s.slug==='osteklenie-kottedzhej'?'':finishingCalculator(emailLink,s.slug).replace('CALCULATOR_CONTACT_FIELDS',contactFields('finishing-calc-consent'));
 const gallery=isTurnkey?'':preview&&serviceGalleries[s.slug]
  ?renderServiceGallery(serviceGalleries[s.slug],{esc,button,buttonIcon})
  :beforeAfterSection(serviceProjects,{serviceTitle:s.title,previewSlug:preview?s.slug:'',photoCards:s.slug==='osteklenie-balkonov'});
 const openingSections=isTurnkey
  ?completeProjectSections(s,{home})
  :`${scopedQuiz}${finishingMaterials}${insulationMaterialsSection(s)}${thermalAfterMaterials?thermalSection:''}${promotionSection(s)}${reviewsSection()}${partnerBrandsSection()}${thermalAfterMaterials?'':thermalSection}${aboutAndWasteSection(s)}${finishingOptions}`;
 const details=`${serviceFaqSection(s)}${glazingBenefitsShowcase(s)}${certificates()}`;
 if(preview&&!isTurnkey)return [previewLeadSection(s),gallery,calculator,openingSections,details,contact(s)].join('\n');

 const offer=campaignOffer();
 const quizSlot='<!-- scoped-quiz-slot -->';
 const rawPage=servicePage(s,{home}).replace(quiz(s),quizSlot);
 return rawPage.replace(offer,calculator+offer+gallery+openingSections).replace(quizSlot,details);
}
