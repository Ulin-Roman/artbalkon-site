import {servicePhotos} from './service-photos.mjs';
import {pvcGallery,pvcSlug} from './pvc-portfolio.mjs';

// Each set describes the material or construction shown, independently of project tags.
// For topics without verified photos, label the existing design examples separately.
export const serviceGalleries={
 [pvcSlug]:pvcGallery,
 'otdelka-balkona-laminatom':{
  title:'Ламинат',accent:'для стен и пола',
  benefits:[
   'Рекомендуем влагостойкий ламинат 32-го или 33-го класса',
   'Подберём оттенок в тон полу квартиры',
   'Рисунок пола можно продолжить на стене'
  ]
 },
 'otdelka-balkona-vagonkoj':{
  title:'Деревянная',accent:'вагонка',
  benefits:[
   'Крепим доски вертикально или горизонтально',
   'Защищаем дерево от влаги и УФ-лучей, сохраняя его рисунок',
   'Цвет можно обновить без замены досок'
  ]
 },
 'otdelka-balkona-derevom':{
  title:'Стеновой паркет',accent:'«Липа под кирпич»',
  benefits:[
   'Планки из натуральной липы тёплые на ощупь',
   'Пыль легко убрать мягкой салфеткой',
   'Рельеф кладки сохраняется после покраски'
  ]
 },
 'otdelka-balkona-kvarcvinilom':{
  title:'Кварцвинил',accent:'для пола, стен и потолка',
  benefits:[
   'Устойчив к влаге и солнечному свету',
   'Тёплый на ощупь',
   'Приглушает звук шагов'
  ]
 },
 'otdelka-balkona-mdf-panelyami':{
  title:'Отделка стен',accent:'МДФ-панелями',
  benefits:[
   'Однотонная отделка или рисунок под дерево',
   'Широкие панели оставляют меньше стыков',
   'Готовые стены не нужно шпаклевать и красить'
  ],
  examples:'Варианты отделки',individual:true
 },
 'teploe-osteklenie':{
  title:'Тёплое',accent:'остекление',
  benefits:[
   'Закрытые окна помогают снизить шум с улицы',
   'Стеклопакеты уменьшают потери тепла',
   'Створки можно приоткрыть для проветривания'
  ]
 },
 'holodnoe-osteklenie':{
  title:'Холодное',accent:'остекление',
  benefits:[
   'Защита от дождя, снега и ветра',
   'Узкий профиль оставляет больше места для стекла',
   'Раздвижные створки экономят место на балконе'
  ]
 },
 'panoramnoe-osteklenie':{
  title:'Панорамное',accent:'остекление',
  benefits:[
   'Широкий обзор с балкона или лоджии',
   'Тёплые и холодные варианты остекления',
   'Удобное расположение створок для мытья и проветривания'
  ]
 },
 'frantsuzskoe-osteklenie':{
  title:'Французское',accent:'остекление',
  benefits:[
   'Прозрачный низ пропускает больше света',
   'Матовое стекло позволяет сохранить приватность',
   'Цвет рам можно подобрать под фасад дома'
  ]
 },
 'razdvizhnoe-osteklenie':{
  title:'Раздвижные',accent:'окна для балкона',
  benefits:[
   'Створки не занимают место в проходе',
   'Для проветривания не придётся убирать вещи с подоконника',
   'Москитная сетка тоже может сдвигаться в сторону'
  ]
 },
 'osteklenie-balkona-s-vynosom':{
  title:'Остекление',accent:'с выносом',
  benefits:[
   'На подоконнике поместятся цветы и рассада',
   'В проходе останется место для движения',
   'Подберём глубину подоконника и отделку снаружи'
  ],
  examples:'Варианты остекления',individual:true
 },
 'osteklenie-balkona-v-hrushchevke':{
  title:'Остекление балкона',accent:'в хрущёвке',
  benefits:[
   'Лёгкие алюминиевые рамы для холодного остекления',
   'Раздвижные створки оставляют проход свободным',
   'При необходимости включим в смету демонтаж старых рам'
  ],
  examples:'Варианты остекления'
 },
 'uteplenie-balkonov':{
  title:'Утепление',accent:'балконов и лоджий',
  benefits:[
   'Подбираем толщину утеплителя под размеры лоджии',
   'Герметизируем стыки и примыкания к окнам',
   'Заранее учитываем высоту пола у балконной двери'
  ],
  heading:'Этапы утепления и результат'
 },
 'obedinenie-balkona-s-komnatoj':{
  title:'Лоджия',accent:'и комната',
  benefits:[
   'Подберём остекление и утепление под задачи комнаты',
   'Подоконный блок можно обыграть столешницей',
   'Подберём отделку пола и стен в тон интерьеру'
  ],
  heading:'Примеры оформления проёма',individual:true
 },
 'osteklenie-kottedzhej':{
  title:'Остекление',accent:'загородного дома',
  benefits:[
   'Тёплое остекление для жилых помещений',
   'Раздвижные конструкции для выхода на террасу',
   'Цвет рам можно согласовать с отделкой фасада'
  ],
  heading:'Остекление кирпичного дома',individual:true
 }
};
for(const [slug,info] of Object.entries(serviceGalleries)){
 if(slug!==pvcSlug)info.photos=servicePhotos[slug];
 if(!info.photos?.length)throw Error('Missing service gallery: '+slug);
}
