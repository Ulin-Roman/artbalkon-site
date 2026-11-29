import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const organizationId='99931581991';
const sourceUrl=`https://yandex.ru/maps/org/${organizationId}/reviews/`;
const publishedUrl='https://artbalkon.site/yandex-reviews.json';
const defaultSnapshotPath=new URL('../public/yandex-reviews.json',import.meta.url);
const maximumBytes=3*1024*1024;
const voidTags=new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));

function organizationUrl(value){
 if(typeof value!=='string')throw Error('Invalid organization URL');
 let url;
 try{url=new URL(value);}catch{throw Error('Invalid organization URL');}
 if(url.protocol!=='https:'||!['yandex.ru','yandex.com'].includes(url.hostname)||url.port||url.username||url.password
  ||!new RegExp(`^/maps/org/(?:[a-z0-9_%.-]+/)?${organizationId}/reviews/?$`,'i').test(url.pathname))throw Error('Unexpected organization URL');
 return url;
}

export function validateSnapshot(value,{now=new Date()}={}){
 if(!value||typeof value!=='object'||Array.isArray(value)||value.organizationId!==organizationId)throw Error('Invalid review organization');
 organizationUrl(value.sourceUrl);
 if(typeof value.ratingValue!=='number'||!Number.isFinite(value.ratingValue)||value.ratingValue<1||value.ratingValue>5)throw Error('Invalid review rating');
 if(!Number.isSafeInteger(value.reviewCount)||value.reviewCount<1||value.reviewCount>10000000)throw Error('Invalid review count');
 const checked=new Date(value.checkedAt),current=new Date(now);
 if(typeof value.checkedAt!=='string'||!Number.isFinite(checked.getTime())||checked.toISOString()!==value.checkedAt
  ||!Number.isFinite(current.getTime())||checked.getTime()>current.getTime()+300000)throw Error('Invalid review timestamp');
 return {organizationId,ratingValue:value.ratingValue,reviewCount:value.reviewCount,sourceUrl:value.sourceUrl,checkedAt:value.checkedAt};
}

function decodeAttribute(value){
 return value.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[\da-f]+);/gi,entity=>{
  const named={'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>'};
  if(named[entity.toLowerCase()])return named[entity.toLowerCase()];
  const number=entity.slice(2,-1),code=number[0].toLowerCase()==='x'?parseInt(number.slice(1),16):parseInt(number,10);
  return code>0&&code<=0x10ffff?String.fromCodePoint(code):'';
 });
}

function attributes(tag){
 const result={};
 for(const match of tag.replace(/^<\/?[\w:-]+/,'').matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)){
  result[match[1].toLowerCase()]=decodeAttribute(match[2]??match[3]??match[4]??'');
 }
 return result;
}

// Read only the primary LocalBusiness microdata, never nearby businesses or ratingCount.
export function parseYandexReviews(html,{now=new Date()}={}){
 if(typeof html!=='string'||Buffer.byteLength(html)>maximumBytes)throw Error('Invalid review page');
 if(/<title\b[^>]*>[^<]*(?:captcha|ой!|проверка[^<]*робот)/i.test(html)
  ||/<form\b[^>]*action=["'][^"']*(?:checkcaptcha|showcaptcha)/i.test(html))throw Error('Review page is unavailable');
 const stack=[],businesses=[],ratings=[],canonicals=[];
 const tags=/<!--[\s\S]*?-->|<\/?([a-z][\w:-]*)\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
 let match;
 while((match=tags.exec(html))){
  if(!match[1])continue;
  const tag=match[1].toLowerCase(),raw=match[0];
  if(raw.startsWith('</')){
   const index=stack.findLastIndex(entry=>entry.tag===tag);
   if(index!==-1)stack.length=index;
   continue;
  }
  const attrs=attributes(raw),scope=stack.findLast(entry=>entry.scope);
  if(tag==='link'&&attrs.rel?.toLowerCase().split(/\s+/).includes('canonical'))canonicals.push(attrs.href);
  const entry={tag,attrs,scope:Object.hasOwn(attrs,'itemscope')};
  const types=(attrs.itemtype||'').split(/\s+/),properties=(attrs.itemprop||'').split(/\s+/);
  if(entry.scope&&types.some(type=>/^https?:\/\/schema\.org\/LocalBusiness\/?$/.test(type))&&attrs['data-id']===organizationId){
   entry.business=true;businesses.push(entry);
  }
  if(entry.scope&&scope?.business&&properties.includes('aggregateRating')
   &&types.some(type=>/^https?:\/\/schema\.org\/AggregateRating\/?$/.test(type))){
   entry.rating={business:scope,fields:{}};ratings.push(entry.rating);
  }
  if(tag==='meta'&&scope?.rating){
   for(const property of properties.filter(property=>['reviewCount','ratingValue'].includes(property))){
    if(Object.hasOwn(scope.rating.fields,property))throw Error('Ambiguous review metadata');
    scope.rating.fields[property]=attrs.content;
   }
  }
  if(['script','style','textarea','title'].includes(tag)){
   const end=new RegExp(`</${tag}\\s*>`,'gi');end.lastIndex=tags.lastIndex;
   const closing=end.exec(html);tags.lastIndex=closing?end.lastIndex:html.length;
  }else if(!voidTags.has(tag)&&!raw.endsWith('/>'))stack.push(entry);
 }
 // Yandex can insert its canonical with a script. The primary scope's exact
 // data-id still identifies the business without evaluating any page code.
 if(canonicals.length>1)throw Error('Ambiguous review page identity');
 if(canonicals.length)organizationUrl(canonicals[0]);
 if(businesses.length!==1||ratings.length!==1||ratings[0].business!==businesses[0])throw Error('Missing primary review summary');
 const fields=ratings[0].fields;
 if(!/^\d+$/.test(fields.reviewCount||'')||!/^\d+(?:\.\d+)?$/.test(fields.ratingValue||''))throw Error('Missing review values');
 return validateSnapshot({organizationId,ratingValue:Number(fields.ratingValue),reviewCount:Number(fields.reviewCount),sourceUrl,checkedAt:new Date(now).toISOString()},{now});
}

async function fetchText(url,{fetchImpl,timeoutMs,maxBytes=maximumBytes,allowUrl,maxRedirects=0}){
 const controller=new AbortController();
 let timer;
 const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Review request timed out'));},timeoutMs);});
 const request=async()=>{
  let current=new URL(url);
  for(let redirects=0;;redirects++){
   allowUrl(current.href);
   const response=await fetchImpl(current.href,{redirect:'manual',credentials:'omit',signal:controller.signal,headers:{Accept:'text/html, application/json;q=0.9'}});
   if([301,302,303,307,308].includes(response.status)){
    const location=response.headers.get('location');
    await response.body?.cancel();
    if(!location||redirects>=maxRedirects)throw Error('Unexpected review redirect');
    current=new URL(location,current);allowUrl(current.href);continue;
   }
   if(response.status!==200)throw Error('Review source did not return HTTP 200');
   if(response.url)allowUrl(response.url);
   const length=response.headers.get('content-length');
   if(length&&Number(length)>maxBytes){await response.body?.cancel();throw Error('Review response is too large');}
   if(!response.body)throw Error('Review response is empty');
   const reader=response.body.getReader(),chunks=[];let size=0;
   try{
    for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;
     if(size>maxBytes){await reader.cancel();throw Error('Review response is too large');}chunks.push(value);}
   }finally{reader.releaseLock();}
   return new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
  }
 };
 try{return await Promise.race([request(),deadline]);}finally{clearTimeout(timer);}
}

export async function syncYandexReviews({snapshotPath=defaultSnapshotPath,fetchImpl=fetch,now=new Date(),log=console.log,
 sourceTimeoutMs=20000,fallbackTimeoutMs=5000}={}){
 const time=new Date(now);
 let baseline=null;
 try{baseline=validateSnapshot(JSON.parse(await readFile(snapshotPath,'utf8')),{now:time});}catch{}
 let fresh;
 try{
  const html=await fetchText(sourceUrl,{fetchImpl,timeoutMs:Math.min(sourceTimeoutMs,20000),allowUrl:organizationUrl,maxRedirects:3});
  fresh=parseYandexReviews(html,{now:time});
 }catch{log('Yandex reviews: public summary unavailable; checking the last published snapshot.');}
 if(fresh){
  await writeFile(snapshotPath,JSON.stringify(fresh,null,2)+'\n');
  log(`Yandex reviews: ${fresh.reviewCount} reviews, rating ${fresh.ratingValue}; refreshed.`);
  return {status:'updated',snapshot:fresh};
 }
 let published=null;
 try{
  const text=await fetchText(publishedUrl,{fetchImpl,timeoutMs:Math.min(fallbackTimeoutMs,5000),maxBytes:65536,
   allowUrl:value=>{if(value!==publishedUrl)throw Error('Unexpected snapshot URL');}});
  published=validateSnapshot(JSON.parse(text),{now:time});
 }catch{log('Yandex reviews: published snapshot unavailable; retaining the local confirmed snapshot.');}
 const snapshot=published&&(!baseline||published.checkedAt>baseline.checkedAt)?published:baseline;
 if(!snapshot)throw Error('No valid Yandex review snapshot is available');
 if(snapshot===published)await writeFile(snapshotPath,JSON.stringify(snapshot,null,2)+'\n');
 log(`Yandex reviews: retained ${snapshot.reviewCount} reviews, rating ${snapshot.ratingValue}.`);
 return {status:snapshot===published?'fallback':'retained',snapshot};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{await syncYandexReviews();}catch{console.error('Yandex reviews: synchronization could not preserve a valid snapshot.');process.exitCode=1;}
}
