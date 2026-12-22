import {CALCULATOR_RATES as rates} from '../public/calculator-estimate.mjs';
import {buttonArrow} from './button-arrow.mjs';
const format = value => value.toLocaleString('ru-RU');
const choices = {
 walls: [['pvc','ПВХ-панели'],['laminate','Ламинат'],['lining','Вагонка'],['parquet','Стеновой паркет']],
 ceiling: [['pvc','ПВХ-панели'],['laminate','Ламинат'],['lining','Вагонка'],['stretch','Натяжной']],
 floor: [['linoleum','Линолеум'],['laminate','Ламинат'],['vinyl','Кварцвинил'],['tile','Плитка']],
 exterior: [['siding','Сайдинг'],['metal','Профлист']],
 glazing: [['cold','Холодное'],['warm','Тёплое']],
 insulation: [['yes','Пеноплексом + Пенофолом']],
 lighting: [['spots','Точечное'],['pendant','Подвесное']]
};
const rateUnit=(key,value)=>key==='exterior'?'/пог. м':key==='lighting'?(value==='spots'?' за 1,5 м':'/комплект'):'/м²';
function group(key, title, selected, enabled) {
 const compactTitle = {walls:'Стены',ceiling:'Потолок'}[key];
 const heading = compactTitle ? `<span class="finish-calc-heading-long">${title}</span><span class="finish-calc-heading-short">${compactTitle}</span>` : title;
 const toggle = `<label class="finish-calc-switch"><input type="checkbox" name="${key}-enabled" ${enabled?'checked':''} aria-label="Включить: ${title.toLowerCase()}"><span aria-hidden="true"></span></label>`;
 return `<fieldset class="finish-calc-group" data-calc-group="${key}"><legend>${title}</legend><div class="finish-calc-group-head" aria-hidden="true">${heading}</div>${toggle}<div class="finish-calc-options">${choices[key].map(([value,label])=>`<label class="finish-calc-option"><input type="radio" name="${key}" value="${value}" ${value===selected?'checked':''} ${!enabled?'disabled':''}><span class="finish-calc-swatch" data-swatch="${value}" aria-hidden="true"></span><span>${label}</span><small>от ${format(rates[key][value])} ₽${rateUnit(key,value)}</small></label>`).join('')}</div></fieldset>`;
}
function scene() {
 // The sheet stays outside the glazed frame; its rear face is drawn first.
 const vanishing=[180.606,199.829],houseNear=[33.5,54.5],innerNear=[309.5,54.5],outerNear=[352,63.5];
 const farScale=(vanishing[1]-155)/(vanishing[1]-innerNear[1]);
 const far=near=>near.map((value,i)=>vanishing[i]+(value-vanishing[i])*farScale);
 const houseFar=far(houseNear),innerFar=far(innerNear),outerFar=far(outerNear),thickness=1.4;
 const along=(near,far,v)=>near.map((value,i)=>Number((value+(far[i]-value)*v).toFixed(2))).join(' ');
 const point=p=>p.map(v=>Number(v.toFixed(2))).join(' ');
 const lower=(p,scale=1)=>[p[0],p[1]+thickness*scale];
 const roofRibs=Array.from({length:7},(_,i)=>{const depth=(i+1)/8,v=depth/(farScale+(1-farScale)*depth);return `<path d="M${along(houseNear,houseFar,v)} ${along(innerNear,innerFar,v)} ${along(outerNear,outerFar,v)}"/>`;}).join('');
 return `<div class="finish-calc-scene-wrap"><svg class="finish-calc-scene" viewBox="16 18 340 448" data-calc-canopy-joint="${point([340-innerNear[0],innerNear[1]+thickness])}" data-calc-canopy-surface="${[innerNear,outerNear,outerFar,innerFar].map((p,i)=>point([340-p[0],p[1]+thickness*(i<2?1:farScale)])).join(';')}" role="img" aria-label="Выбранная отделка балкона: уличная сторона справа, дверь и окно в квартиру слева">
 <defs>
 <clipPath id="finish-calc-cutout" clipPathUnits="userSpaceOnUse"><polygon points="41.5,19.01 309.5,19.01 309.5,292.51 313.90,296.70 313.57,415.57 313.57,464.86 41.5,464.86"/><polygon points="33.5,19.01 41.5,19.01 41.5,464.86 36,464.86 36,418.5 31.08,63 31,55 33.5,55"/></clipPath>
 <clipPath id="finish-calc-cutout-exterior" clipPathUnits="userSpaceOnUse"><polygon points="41.5,19.01 309.5,19.01 309.5,304.8 309,304.8 309,464.86 41.5,464.86"/><polygon points="33.5,19.01 41.5,19.01 41.5,464.86 36,464.86 36,418.5 31.08,63 31,55 33.5,55"/></clipPath>
 <clipPath id="finish-calc-cutout-exterior-cold" clipPathUnits="userSpaceOnUse"><polygon points="41.5,19.01 309.5,19.01 309.5,304.8 303.7,304.8 303.7,464.86 41.5,464.86"/><polygon points="33.5,19.01 41.5,19.01 41.5,464.86 36,464.86 36,418.5 31.08,63 31,55 33.5,55"/></clipPath>
 <clipPath id="finish-calc-canopy-exterior" clipPathUnits="userSpaceOnUse"><path d="M${innerNear[0]} 0H356V480H${innerNear[0]}Z"/></clipPath>
 <linearGradient id="finish-calc-canopy-metal" x1="309.5" y1="54.5" x2="352" y2="63.5" gradientUnits="userSpaceOnUse"><stop stop-color="#aeb8be"/><stop offset=".35" stop-color="#dce2e5"/><stop offset=".78" stop-color="#d2d9de"/><stop offset="1" stop-color="#adb8bf"/></linearGradient>
 <linearGradient id="finish-calc-canopy-end" x1="309.5" y1="54.5" x2="352" y2="64.9" gradientUnits="userSpaceOnUse"><stop stop-color="#a4adb2"/><stop offset=".45" stop-color="#edf0f1"/><stop offset="1" stop-color="#929fa7"/></linearGradient>
 </defs>
 <style>
 .finishing-calculator:has([name="exterior-enabled"]:checked) .finish-calc-scene>foreignObject{clip-path:url(#finish-calc-cutout-exterior)}
 .finishing-calculator:has([name="exterior-enabled"]:checked):has([name="glazing-enabled"]:checked):has([name="glazing"][value="cold"]:checked) .finish-calc-scene>foreignObject{clip-path:url(#finish-calc-cutout-exterior-cold)}
 .finishing-calculator:has([name="glazing-enabled"]:not(:checked)) :is([data-calc-canopy],.finish-calc-canopy-fixing){display:none}
 </style>
 <g clip-path="url(#finish-calc-canopy-exterior)"><g id="finish-calc-canopy" data-calc-canopy aria-hidden="true" pointer-events="none">
 <path d="M${point(houseNear)} ${point(innerNear)} ${point(innerFar)} ${point(houseFar)}Z" fill="#c6cdd0"/>
 <path d="M${point(innerNear)} ${point(outerNear)} ${point(outerFar)} ${point(innerFar)}Z" fill="url(#finish-calc-canopy-metal)"/>
 <g fill="none" stroke="#89949b30" stroke-width=".28">${roofRibs}</g>
 <path d="M${point(outerNear)} ${point(outerFar)} ${point(lower(outerFar,farScale))} ${point(lower(outerNear))}Z" fill="#939fa7"/>
 <path d="M${point(innerNear)} ${point(outerNear)} ${point(lower(outerNear))} ${point(lower(innerNear))}Z" fill="url(#finish-calc-canopy-end)"/>
 <path d="M${point(innerNear)} ${point(outerNear)} ${point(outerFar)}" fill="none" stroke="#f2f5f6" stroke-width=".55"/>
 <path d="M${point(lower(innerNear))} ${point(lower(outerNear))} ${point(lower(outerFar,farScale))}" fill="none" stroke="#7b8a94" stroke-width=".4"/>
 <path d="M318.8 57.6 321.9 58.6" fill="none" stroke="#59676b70" stroke-width=".7"/>
 </g></g>
 <foreignObject x="0" y="0" width="340" height="480" clip-path="url(#finish-calc-cutout)"><div xmlns="http://www.w3.org/1999/xhtml" class="finish-calc-raster-wrap"><img loading="lazy" data-calc-fallback class="finish-calc-raster finish-calc-fallback" src="/assets/optimized/calculator/balcony-apartment-v5-c27569d43ab4.webp" width="340" height="480" alt="Балкон в разрезе: наружное остекление справа, дверь и окно в квартиру слева"><canvas data-calc-canvas class="finish-calc-raster" width="1020" height="1440" hidden></canvas></div></foreignObject>
 <g class="finish-calc-canopy-fixing" aria-hidden="true" pointer-events="none">
 <path d="M${point(houseNear)} ${point(innerNear)} ${point(lower(innerNear))} ${point(lower(houseNear))}Z" fill="#b3bec2"/>
 <path d="M${point(houseNear)} ${point(innerNear)}" fill="none" stroke="#edf1f2" stroke-width=".45"/>
 <path d="M${point(lower(houseNear))} ${point(lower(innerNear))}" fill="none" stroke="#6d7c8459" stroke-width=".35"/>
 </g>
 </svg></div>`;
}

// Only the matching service changes the initial selection. The estimator
// and the material breakdown both read the selected controls.
const serviceDefaults={
 'holodnoe-osteklenie':{glazing:'cold'},
 'razdvizhnoe-osteklenie':{glazing:'cold'},
 'otdelka-balkona-derevom':{walls:'parquet'},
 'otdelka-balkona-pvh-panelyami':{walls:'pvc'},
 'otdelka-balkona-vagonkoj':{walls:'lining'},
 'otdelka-balkona-kvarcvinilom':{floor:'vinyl'}
};

export function finishingCalculator(emailLink='',slug='') {
 const defaults=serviceDefaults[slug]||{};
 return `<section class="section container finishing-calculator" id="finishing-calculator" data-finishing-calculator aria-labelledby="finishing-calculator-title">
 <div class="section-heading"><div><p class="eyebrow">ВАШ БАЛКОН — ВАШ ВЫБОР</p><h2 id="finishing-calculator-title"><span>Калькулятор:</span> рассчитайте стоимость балкона онлайн</h2></div></div>
 <p class="finish-calc-intro explanatory-subtitle">Укажите размеры, выберите материалы и посмотрите предварительную стоимость работ.</p>
 <div class="finish-calc-layout"><div class="finish-calc-controls">
 <form data-calc-controls>
 <div class="finish-calc-topline"><p class="finish-calc-gift">Сделайте расчёт и получите подарок&nbsp;<span aria-hidden="true">🎁</span></p><div class="finish-calc-dimensions">${[['length','Длина, см',200,100,1200],['width','Ширина, см',70,50,400]].map(([name,label,value,min,max])=>`<label>${label}<input name="${name}" type="number" inputmode="decimal" value="${value}" min="${min}" max="${max}" step="1" required></label>`).join('')}</div></div>
 <p class="finish-calc-validation" data-calc-error role="status"></p>
 <div class="finish-calc-groups">
 ${group('walls','Отделка стен',defaults.walls||'laminate',true)}
 ${group('ceiling','Отделка потолка','pvc',true)}
 ${group('floor','Отделка пола',defaults.floor||'laminate',true)}
 ${group('exterior','Наружная отделка','siding',false)}
 ${group('lighting','Освещение','spots',false)}
 ${group('glazing','Остекление',defaults.glazing||'warm',true)}
 ${group('insulation','Утепление','yes',true)}
 <div class="finish-calc-result"><div class="finish-calc-price"><span class="finish-calc-result-label" data-calc-from>от</span><output data-calc-total>—</output></div><button class="button" type="button" data-calc-request>Получить расчёт ${buttonArrow()}</button></div>
 </div></form>
 <noscript><p>Для интерактивного расчёта включите JavaScript или позвоните: <a href="tel:+74951653905">+7 (495) 165-39-05</a>.${emailLink}</p></noscript>
 </div><figure class="finish-calc-preview">${scene()}</figure></div>
 <dialog class="application-modal" id="finishing-calc-modal" aria-labelledby="finishing-calc-modal-title"><div class="application-modal-shell"><button class="application-close" type="button" data-calc-close aria-label="Закрыть форму">×</button><div class="application-modal-copy"><p class="eyebrow">РАСЧЁТ ВАШЕГО ПРОЕКТА</p><h2 id="finishing-calc-modal-title">Уточним стоимость</h2><p>Уточним смету по вашим размерам и материалам.</p><div class="finish-calc-summary" data-calc-summary><div class="finish-calc-overview"><p class="finish-calc-overview-size"><strong>Размеры:</strong> <span data-calc-summary-size></span></p><p class="finish-calc-overview-total"><span>Предварительно</span><strong data-calc-summary-total></strong></p></div><details class="finish-calc-details" data-calc-details><summary>Материалы и расчёт</summary><div class="finish-calc-details-body"><dl class="finish-calc-attributes" data-calc-summary-materials></dl><div class="finish-calc-breakdown" data-calc-summary-breakdown></div><p class="finish-calc-note">Для расчёта приняты: высота 260 см, переднее остекление высотой 160 см.</p><p class="finish-calc-note">Площадь стен без вычета квартирных проёмов. Итог уточняется после замера.</p></div></details></div></div><form class="contact-form application-form" data-calc-lead data-lead-form="callback" novalidate>CALCULATOR_CONTACT_FIELDS<input type="hidden" name="calculation"><p class="form-error" role="alert"></p><button class="button" type="submit" disabled>Получить расчёт</button><p class="contact-note">Перезвоним в рабочее время, с 9:00 до 21:00.</p></form></div></dialog>
 </section>`;
}
