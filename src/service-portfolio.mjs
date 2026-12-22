import {previewProjects} from './preview-projects.mjs';
import {coldProjects,featuredCold} from './cold-projects.mjs';

// The homepage shows this project as a comparison. Only its finished photos
// belong in the service albums. All files are shared with the homepage.
const sconces={
 title:'drive-sconces',object:'Балкон',
 description:'Заменили деревянные рамы на тёплые окна Melke 70. Парапет обшили липой под кирпич, а боковые стены и потолок отделали ламинатом «Дуб Мичиган». Установили два бра и тёплый пол.',
 photos:[
  'Светлый торец балкона с розеткой и потолочным светильником',
  'Два бра над парапетом из окрашенной липы',
  'Подсветка у окна и отделка под кирпич',
  'Ламинат на полу у выхода из комнаты',
  'Отделка стен и пола у двери на балкон'
 ].map((alt,i)=>({file:'drive-sconces-'+(i+1)+'.jpg',alt}))
};
// Reuse existing photos. The owner confirmed the cladding on the sliding
// balcony. Only the finished photo from the warm glazing case belongs here.
const liningBalcony={
 title:'lining-balcony',object:'Балкон',
 description:'Торцы и парапет обшили светлой деревянной вагонкой. Планки расположили вертикально. Сушилку закрепили под потолком, чтобы оставить проход свободным.',
 photos:[
  {file:'drive-cold-pine-2.jpg',alt:'Светлая деревянная вагонка на торце и парапете балкона'},
  {file:'drive-cold-pine-1.jpg',alt:'Обшивка противоположного торца балкона и потолочная сушилка'}
 ]
};
const liningCeiling={
 title:'lining-ceiling',object:'Лоджия',
 description:'Потолок лоджии обшили деревянной вагонкой и встроили в него точечный светильник. Для торцевой стены выбрали отделку под кирпич.',
 photos:[{folder:'service-gallery-v2',file:'real-after-012.jpg',alt:'Деревянная вагонка на потолке лоджии и встроенный светильник у окна'}]
};
// АртБалкон, Яндекс Карты, июль 2025, карточка 140677858820, фото 2a00000197e98764312d7a5c830545a9ac4f.
const cottagePines={
 title:'ya-cottage-pines',object:'Дом',
 description:'На обоих этажах установили окна с тёмными рамами. Они выделяются на светлом кирпичном фасаде и сочетаются с кровлей и водосточными трубами.',
 photos:[{file:'ya-cottage-pines.webp',width:1280,height:960,alt:'Окна с тёмными рамами на двух этажах кирпичного дома среди сосен'}]
};
const projects=new Map([...previewProjects,...coldProjects,sconces,liningBalcony,liningCeiling,cottagePines].map(p=>[p.title,p]));

// Ordered by service. The optional third field picks a one-based cover from
// the original album, without changing the order on the homepage.
const warm=[
 ['drive-walnut','REHAU Grazio 70'],['drive-curve','Melke Centum 80',2],
 ['pro-skyline','Тёплые окна REHAU',2],['pro-blinds','Melke 70'],
 ['tg-insulation','Melke 70',2],['drive-pale','Melke 60'],
 ['pro-warm','Melke Evolution 70'],['drive-shades','Тёплые окна Melke'],
 ['tg-brick','Melke 70',4],['drive-wide','Melke 70',3],
 ['pro-counter','Melke 70',2],['pro-quartz','Melke Evolution 70',4],
 ['drive-sconces','Melke 70',3]
];
const fullHeight=[
 ['tg-corner','Угловое остекление'],['tg-fullheight','Окна до пола'],
 ['drive-walnut','Рамы под орех',2],['tg-insulation','Окна до пола',2],
 ['drive-panorama','Окна до пола',4],['pro-sunlight','Панорамные окна']
];
const finishing=[
 'pro-slats','drive-track','drive-honey','pro-quartz','drive-panorama','pro-kitchen',
 'drive-wide','drive-walnut','tg-blue','drive-oak','tg-marble','drive-shades',
 'pro-linden','pro-counter','drive-timber','pro-brickwall','drive-sconces',
 'tg-brick','drive-bay','pro-warm','tg-green','pro-sunlight','drive-pale',
 'pro-skyline','tg-insulation','pro-blinds','drive-curve','tg-corner'
];
const glazing=[fullHeight[0],['pro-brickwall','Замена остекления'],fullHeight[1],...warm];
featuredCold.forEach((project,index)=>glazing.splice(4*index+1,0,[project.title,project.scope]));
const byService={
 'osteklenie-kottedzhej':[['ya-cottage-pines','Остекление дома']],
 'holodnoe-osteklenie':coldProjects.map(p=>[p.title,p.scope]),
 'razdvizhnoe-osteklenie':coldProjects.filter(p=>p.sliding).map(p=>[
  p.title,'Раздвижные окна',p.title==='drive-cold-brick'||p.featured?2:1
 ]),
 'teploe-osteklenie':warm,
 'osteklenie-balkonov':glazing,
 'panoramnoe-osteklenie':fullHeight,
 'frantsuzskoe-osteklenie':[
  ['tg-fullheight','Окна до пола'],['drive-panorama','Окна до пола',1],
  ['tg-corner','Угловые окна до пола'],['tg-insulation','Окна до пола',7],
  ['pro-sunlight','Окна до пола'],['drive-walnut','Рамы под орех',2]
 ],
 'osteklenie-i-otdelka-balkonov':[
  'pro-blinds','pro-warm','drive-walnut','pro-counter','drive-wide','drive-curve',
  'tg-brick','pro-quartz','drive-pale','pro-skyline','drive-shades','tg-insulation',
  'drive-sconces','pro-brickwall'
 ].map(id=>[id,'Окна и отделка']),
 'uteplenie-balkonov':[
  ['pro-warm','Утепление и тёплый пол',5],['tg-insulation','Стены и парапет',8],
  ['pro-brickwall','Монтаж утеплителя',8],['pro-linden','PIR-плиты 30 мм',5],
  ['drive-oak','Стены, пол и потолок'],['drive-panorama','Утепление лоджии'],
  ['drive-pale','Утепление и тёплый пол'],['pro-skyline','Стены, пол и потолок'],
  ['drive-walnut','Утепление лоджии'],['drive-shades','Утепление и тёплый пол'],
  ['drive-track','Утепление балкона'],['pro-counter','Утепление и тёплый пол'],
  ['pro-slats','Утепление лоджии'],['pro-quartz','Утепление балкона'],
  ['pro-kitchen','Утепление и тёплый пол'],['pro-blinds','Утепление балкона'],
  ['drive-wide','Утепление лоджии'],['drive-sconces','Утепление и тёплый пол'],
  ['tg-brick','Утепление лоджии']
 ],
 'obedinenie-balkona-s-komnatoj':[
  ['pro-kitchen','Проём в кухню',2],['pro-counter','Столешница в проёме',8,'lower'],
  ['tg-opening','Проём в комнату'],['pro-quartz','Столешница в проёме'],
  ['drive-bay','Широкий проём',2]
 ],
 'otdelka-balkonov':finishing.map(id=>[id,'Отделка']),
 'otdelka-balkona-vagonkoj':[
  ['lining-balcony','Обшивка вагонкой'],['lining-ceiling','Вагонка на потолке',1,'ceiling']
 ],
 'otdelka-balkona-laminatom':[
  ['drive-track','Ламинат на стенах',2],['drive-oak','Ламинат на парапете',3],
  ['drive-panorama','Ламинат на торце',3],['tg-insulation','Ламинат «Бостон»'],
  ['drive-shades','Два цвета ламината',4],['pro-counter','Ламинат «Санторини»',5],
  ['pro-kitchen','Ламинат «Дуб Менто»'],['pro-warm','Ламинат на стенах',2],
  ['pro-skyline','Ламинат на стенах'],['drive-pale','Ламинат «Дуб Пале»'],
  ['pro-blinds','Ламинат «Дуб Пале»',7],['drive-sconces','Ламинат «Дуб Мичиган»']
 ],
 'otdelka-balkona-kvarcvinilom':[
  ['drive-honey','Кварцвинил на полу'],['drive-wide','Кварцвинил под дуб',2],
  ['drive-panorama','Кварцвинил на полу',5],['pro-sunlight','Кварцвинил под дуб'],
  ['drive-oak','Кварцвинил на полу']
 ],
 'otdelka-balkona-derevom':[
  ['pro-linden','Паркет из липы'],['tg-brick','Окрашенная липа'],
  ['drive-honey','Липа под лаком'],['pro-slats','Бирюзовая липа',4],
  ['drive-walnut','Липа под кирпич',4],['pro-kitchen','Липа под белёным лаком',5],
  ['pro-sunlight','Липа под кирпич',5],['drive-sconces','Парапет из липы',3,'lower']
 ]
};

function estimateChoice(slug){
 if(slug.startsWith('otdelka-'))return 'Отделка';
 if(slug==='uteplenie-balkonov')return 'Утепление';
 if(['obedinenie-balkona-s-komnatoj','osteklenie-i-otdelka-balkonov'].includes(slug))return 'Всё под ключ';
 return 'Остекление';
}

export function serviceProjectsFor(slug){
 const seen=new Set();
 const defaultFocus={
  'otdelka-balkona-kvarcvinilom':'floor',
  'panoramnoe-osteklenie':'lower',
  'frantsuzskoe-osteklenie':'lower'
 }[slug];
 return (byService[slug]||[]).map(([id,scope,cover=1,focus=defaultFocus])=>{
   const project=projects.get(id);
   if(!project?.photos[cover-1]||seen.has(id))throw Error('Invalid portfolio entry: '+slug+' / '+id);
   seen.add(id);
   const photos=project.photos.slice();
   if(cover!==1)photos.unshift(...photos.splice(cover-1,1));
   if(focus)photos[0]={...photos[0],focus};
   return {...project,scope,photos,service:estimateChoice(slug)};
 });
}
