import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {company,services,prices} from '../src/content.mjs';
import {showHeroPrices} from '../src/landing-pages.mjs';
import {directFeedDescriptions} from '../src/direct-feed-copy.mjs';
import {jpegDimensions} from './jpeg-dimensions.mjs';


const xml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
// Stable IDs; extras are available only within a larger order, not independently.
const ids={
 'osteklenie-balkonov':101,'holodnoe-osteklenie':107,'teploe-osteklenie':108,'panoramnoe-osteklenie':109,'frantsuzskoe-osteklenie':110,
 'uteplenie-balkonov':102,'otdelka-balkonov':103,'osteklenie-i-otdelka-balkonov':111,'balkon-pod-klyuch':104,'osteklenie-kottedzhej':106,
 'osteklenie-balkona-s-vynosom':112,'razdvizhnoe-osteklenie':113,'osteklenie-balkona-v-hrushchevke':114,
 'otdelka-balkona-pvh-panelyami':115,'otdelka-balkona-laminatom':116,'otdelka-balkona-vagonkoj':117,
 'otdelka-balkona-kvarcvinilom':118,'otdelka-balkona-derevom':119,'otdelka-balkona-mdf-panelyami':120,
 'obedinenie-balkona-s-komnatoj':121
};
export async function renderDirectFeed({origin=company.origin,now=new Date()}={}){
 const root=origin.replace(/\/$/,'');
 const entries=await Promise.all(Object.entries(ids).map(async([slug,id])=>{
  const service=services.find(s=>s.slug===slug);
  if(!service)throw Error(`Missing feed service: ${slug}`);
  const photos=await Promise.all(Array.from({length:5},async(_,index)=>{
   const asset=`optimized/direct-feed-square-v1/${id}-${index+1}.jpg`,bytes=await readFile(`public/assets/${asset}`);
   if(bytes.length>10*1024*1024)throw Error(`Feed picture too large: ${asset}`);
   const {width,height}=jpegDimensions(bytes);
   if(width!==1200||height!==1200)throw Error(`Feed picture must be 1200×1200, got ${width}×${height}: ${asset}`);
   const hash=createHash('sha256').update(bytes).digest('hex').slice(0,12);
   return {picture:`${root}/assets/${asset}?v=${hash}`,hash};
  }));
  if(new Set(photos.map(photo=>photo.hash)).size!==photos.length)throw Error(`Feed pictures must be distinct: ${slug}`);
  const category=id===111?`${service.title} в Москве и МО`:service.h1.replace(' в Москве и Московской области',' в Москве и МО');
  const title=slug==='otdelka-balkona-derevom'?'Отделка балконов стеновым паркетом в Москве и МО':category;
  if(title.length>56)throw Error(`Advertising title exceeds 56 characters: ${slug}`);
  const price=service.heroPrice?Number(service.heroPrice.replace(/\D/g,'')):prices[service.price];
  if(price!=null&&!(price>0))throw Error(`Invalid feed price: ${slug}`);
  const unit=service.heroPrice?(service.heroPriceUnit||''):'/м²';
  const priceText=showHeroPrices&&price!=null?` Цена от ${price.toLocaleString('ru-RU')} ₽${unit}.`:'';
  const copy=directFeedDescriptions[slug];
  if(!copy)throw Error(`Missing advertising description: ${slug}`);
  const description=copy+priceText;
  if(description.length>81)throw Error(`Advertising description exceeds 81 characters: ${slug}`);
  return {id,category,title,url:slug==='balkon-pod-klyuch'?`${root}/`:`${root}/${slug}/`,pictures:photos.map(photo=>photo.picture),description};
 }));
 const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(now);
 const offers=entries.map(e=>`      <offer id="${e.id}" available="true">
        <url>${xml(e.url)}</url>
        <categoryId>${e.id}</categoryId>
${e.pictures.map(picture=>`        <picture>${xml(picture)}</picture>`).join('\n')}
        <name>${xml(e.title)}</name>
        <description>${xml(e.description)}</description>
        <collectionId>${e.id}</collectionId>
      </offer>`).join('\n');
 const collections=entries.map(e=>`      <collection id="${e.id}">
        <url>${xml(e.url)}</url>
${e.pictures.map(picture=>`        <picture>${xml(picture)}</picture>`).join('\n')}
        <name>${xml(e.title)}</name>
        <description>${xml(e.description)}</description>
      </collection>`).join('\n');
 return `<?xml version="1.0" encoding="UTF-8"?>
<yml_catalog date="${date}">
  <shop>
    <name>${xml(company.name)}</name>
    <company>${xml(company.operator)}</company>
    <url>${xml(root)}/</url>
    <currencies><currency id="RUB" rate="1"/></currencies>
    <categories>
${entries.map(e=>`      <category id="${e.id}">${xml(e.category)}</category>`).join('\n')}
    </categories>
    <offers>
${offers}
    </offers>
    <collections>
${collections}
    </collections>
  </shop>
</yml_catalog>
`;
}
