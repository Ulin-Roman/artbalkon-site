import {servicePhotos} from './service-photos.mjs';
import {pvcGallery,pvcSlug} from './pvc-portfolio.mjs';

// Each set describes the material or construction shown, independently of project tags.
// For topics without verified photos, label the existing design examples separately.
export const serviceGalleries={
 [pvcSlug]:pvcGallery,
 'otdelka-balkona-laminatom':{
  title:'Ламинат',accent:'для стен и пола'
 },
 'otdelka-balkona-vagonkoj':{
  title:'Деревянная',accent:'вагонка'
 },
 'otdelka-balkona-derevom':{
  title:'Стеновой паркет',accent:'«Липа под кирпич»'
 },
 'otdelka-balkona-kvarcvinilom':{
  title:'Кварцвинил',accent:'для пола, стен и потолка'
 },
 'otdelka-balkona-mdf-panelyami':{
  title:'Отделка стен',accent:'МДФ-панелями',
  examples:true,individual:true
 },
 'teploe-osteklenie':{
  title:'Тёплое',accent:'остекление'
 },
 'holodnoe-osteklenie':{
  title:'Холодное',accent:'остекление'
 },
 'panoramnoe-osteklenie':{
  title:'Панорамное',accent:'остекление'
 },
 'frantsuzskoe-osteklenie':{
  title:'Французское',accent:'остекление'
 },
 'razdvizhnoe-osteklenie':{
  title:'Раздвижные',accent:'окна для балкона'
 },
 'osteklenie-balkona-s-vynosom':{
  title:'Остекление',accent:'с выносом',
  examples:true,individual:true
 },
 'osteklenie-balkona-v-hrushchevke':{
  title:'Остекление балкона',accent:'в хрущёвке',
  examples:true
 },
 'uteplenie-balkonov':{
  title:'Утепление',accent:'балконов и лоджий'
 },
 'obedinenie-balkona-s-komnatoj':{
  title:'Лоджия',accent:'и комната',individual:true
 },
 'osteklenie-kottedzhej':{
  title:'Остекление',accent:'загородного дома',individual:true
 }
};
for(const [slug,info] of Object.entries(serviceGalleries)){
 if(slug!==pvcSlug)info.photos=servicePhotos[slug];
 if(!info.photos?.length)throw Error('Missing service gallery: '+slug);
}
