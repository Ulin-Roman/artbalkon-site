import {execFile} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {promisify} from 'node:util';
import {build as bundleScript} from 'esbuild';
import {mkdir,readFile,writeFile,cp,rm,readdir,stat} from 'node:fs/promises';
import {resolve,relative,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {optimizeCss,imageSource} from './optimize.mjs';
import {renderDirectFeed} from './direct-feed.mjs';
import {deduplicatePublishedAssets} from './deduplicate-assets.mjs';
import {heroImageSizes} from './hero-image-sizes.mjs';
const responsiveImages=JSON.parse(await readFile('src/responsive-images.json','utf8'));
const cottageGalleryPreviews=JSON.parse(await readFile('src/cottage-gallery-previews.json','utf8'));
const appSource=await readFile('public/app.js','utf8');
const styleSource=(await readFile('public/styles.css','utf8'))+'\n'+(await readFile('public/styles-extra.css','utf8'));
const giftVersion=createHash('sha256').update(await readFile('src/gift-3d.mjs','utf8')).update(await readFile('package-lock.json','utf8')).digest('hex').slice(0,12);
const calculatorSceneVersion=createHash('sha256').update(await readFile('public/calculator-scene.mjs','utf8')).update(await readFile('package-lock.json','utf8')).digest('hex').slice(0,12);
// Static imports are bundled into the existing classic deferred script.
const appContents=appSource.replace("'gift-3d.js'","'gift-3d.js?v="+giftVersion+"'").replace("'calculator-scene.js'","'calculator-scene.js?v="+calculatorSceneVersion+"'");
const appBundle=await bundleScript({stdin:{contents:appContents,resolveDir:resolve('public'),sourcefile:'app.js',loader:'js'},bundle:true,minify:true,format:'iife',target:['chrome100','firefox100','safari15.4'],legalComments:'none',write:false});
const appCode=appBundle.outputFiles[0].text;
const fingerprint=text=>createHash('sha256').update(text).digest('hex').slice(0,12);
// Use the prepared full-size WebP in comparisons as well as thumbnails.
const comparisonAsset=src=>responsiveImages[src.startsWith('/')?src:'/'+src]?.src.slice(1)||src;
const preciselySizedDesktopHeroPaths=new Set(['/','/uteplenie-balkonov/','/otdelka-balkonov/','/holodnoe-osteklenie/']);
const optimizeHtml=(html,pagePath)=>html.replace(/https:\/\/[^"\s<>]+\/assets\/[^"\s<>]+/g,url=>{
 const asset='/assets/'+url.split('/assets/')[1],entry=responsiveImages[asset];
 return entry?url.replace(asset,entry.src):url;
}).replace(/href="(\/assets\/certificates\/[^"<>]+)"/g,(_,src)=>'href="'+(responsiveImages[src]?.src||src)+'"').replace(/(data-(?:before|after)=")([^"]+)(")/g,(_,prefix,src,suffix)=>prefix+comparisonAsset(src)+suffix).replace(/<img\b[^>]*>/g,tag=>{
 const src=imageSource(tag),entry=responsiveImages[src];if(!entry)return tag;
 // Account for cover cropping in the quiz photo as well as the width of its column.
 if(tag.includes('data-estimate-image')){
  const largest=entry.variants?.reduce((a,v)=>v.width>(a?.width||0)?v:a,null);
  const fullSize=largest?.src||entry.src,ratio=entry.width/entry.height;
  if(!Number.isFinite(ratio)||ratio<=0)throw Error('Missing estimate photo dimensions: '+src);
  const mobileCover='max(calc(100vw - 32px), clamp('+Math.ceil(240*ratio)+'px, '+(75*ratio).toFixed(4)+'vw, '+Math.ceil(480*ratio)+'px))';
  // The desktop column is at most 45% of 1328px. Leave room for taller quiz steps.
  const desktopCover=Math.min(largest?.width||entry.width,Math.max(600,Math.ceil(800*ratio)));
  const sizes='(max-width:800px) '+mobileCover+', '+desktopCover+'px';
  return tag.replace(/\s(?:srcset|sizes)="[^"]*"/g,'').replace('src="'+src+'"','src="'+fullSize+'"').replace('>',' srcset="'+entry.variants.map(v=>v.src+' '+v.width+'w').join(', ')+'" sizes="'+sizes+'">');
 }
 // Cover crops need enough source pixels for both the card width and height.
 const finishingPhoto=tag.match(/data-finishing-photo="(\d+)"/);
 const isPortfolioThumbnail=tag.includes('width="960"');
 let sizes;
 if(/\bclass="[^"]*\bhero-image\b/.test(tag)){
  sizes=heroImageSizes(entry.width/entry.height,{insulation:pagePath==='/uteplenie-balkonov/',preserveDesktop:!preciselySizedDesktopHeroPaths.has(pagePath)});
 }else if(src.startsWith('/assets/finishing-materials/')){
  // Square samples are 88/116 CSS pixels plus the 6% hover zoom.
  sizes='(max-width:640px) 94px, 123px';
 }else if(finishingPhoto){
  const ratio=entry.width/entry.height,small=Number(finishingPhoto[1])<2;
  if(!Number.isFinite(ratio)||ratio<=0)throw Error('Missing finishing photo dimensions: '+src);
  const coverWidth=(height,width)=>Math.ceil(Math.max(height*ratio,width)*1.025);
  // A portrait in the first column can make both grid rows taller than the minimum.
  const stylePrefix=src.replace(/-\d+\.[^.]+$/,'-');
  const firstPhotos=Object.entries(responsiveImages).filter(([key])=>key.startsWith(stylePrefix)&&/-[12]\.[^/]+$/.test(key)).map(([,photo])=>photo);
  if(firstPhotos.length!==2)throw Error('Missing finishing gallery companions: '+src);
  const gallerySize=(minimumHeight,firstWidth,wideWidth)=>{
   const rowHeight=Math.max((minimumHeight-12)/2,...firstPhotos.map(photo=>firstWidth*photo.height/photo.width));
   return coverWidth(small?rowHeight:2*rowHeight+12,small?firstWidth:wideWidth);
  };
  sizes='(max-width:640px) max(calc((100vw - 80px) / 2), '+Math.ceil(190*ratio*1.025)+'px), (max-width:900px) '+gallerySize(430,215,300)+'px, '+gallerySize(460,210,285)+'px';
 }else if(src==='/assets/insulation-materials/technonikol-xps.png')sizes='(max-width:640px) 54px, 76px';
 else if(['/assets/insulation-materials/penoplex.png','/assets/insulation-materials/penofol.png'].includes(src))sizes='(max-width:640px) 41px, 59px';
 else if(/^\/assets\/social-(?:telegram|vk)-finishing-v1\//.test(src)){
  const ratio=entry.width/entry.height;
  if(!Number.isFinite(ratio)||ratio<=0)throw Error('Missing social photo dimensions: '+src);
  const coverWidth=height=>Math.ceil(height*ratio*1.025);
  // Match the three-photo columns and their fixed cover heights at each breakpoint.
  sizes=[
   `(max-width:360px) max(calc((100vw - 74px) / 3), ${coverWidth(200)}px)`,
   `(max-width:430px) max(calc((100vw - 82px) / 3), ${coverWidth(220)}px)`,
   `(max-width:640px) max(calc((100vw - 100px) / 3), ${coverWidth(235)}px)`,
   `(max-width:700px) max(calc((100vw - 124px) / 3), ${coverWidth(235)}px)`,
   `(max-width:1000px) max(calc((100vw - 204px) / 6), ${coverWidth(225)}px)`,
   `(max-width:1200px) max(calc((100vw - 224px) / 6), ${coverWidth(250)}px)`,
   `max(min(calc((100vw - 256px) / 6), 195px), ${coverWidth(250)}px)`
  ].join(', ');
 }
 else if(isPortfolioThumbnail){
  const ratio=entry.width/entry.height;
  if(!Number.isFinite(ratio)||ratio<=0)throw Error('Missing portfolio thumbnail dimensions: '+src);
  sizes=[
   `(max-width:640px) max(calc((100vw - 32px) / 2), ${Math.round(250*ratio)}px)`,
   `(max-width:900px) max(calc((100vw - 80px) / 4), ${Math.round(255*ratio)}px)`,
   `max(220px, ${Math.round(270*ratio)}px)`
  ].join(', ');
 }
 else if(['/assets/promo-electrics.jpg','/assets/promo-heated-floor.jpg','/assets/promo-ceiling-dryer.jpg'].includes(src)){
  const ratio=entry.width/entry.height;
  if(!Number.isFinite(ratio)||ratio<=0)throw Error('Missing promotion photo dimensions: '+src);
  // Four desktop columns, two below 900px; include the cover crop and hover scale.
  const cover=(frame,height)=>'calc(max('+frame+', '+Math.ceil(height*ratio)+'px) * 1.04)';
  sizes=[
   '(max-width:430px) '+cover('calc((100vw - 46px) / 2)',130),
   '(max-width:640px) '+cover('calc((100vw - 54px) / 2)',130),
   '(max-width:1100px) '+cover('calc((100vw - 86px) / 2)',190),
   '(max-width:1200px) '+cover('calc((100vw - 126px) / 4)',190),
   cover('min(calc((100vw - 158px) / 4), 316.5px)',190)
  ].join(', ');
 }
 else if(src.startsWith('/assets/glazing-choice-v2/'))sizes='(max-width:760px) calc(100vw - 58px), (max-width:1100px) 50vw, 614px';
 else sizes='(max-width:640px) calc(100vw - 32px), (max-width:1100px) 50vw, 700px';
 // Keep the encoded aspect ratio before the first paint, including service heroes.
 const declaredDimensions=Number.isSafeInteger(entry.width)&&entry.width>0&&Number.isSafeInteger(entry.height)&&entry.height>0;
 const dimensionedTag=declaredDimensions&&(src.startsWith('/assets/landing-gallery-v1/')||/\bclass="[^"]*\bhero-image\b/.test(tag))
  ?tag.replace(/\bwidth="\d+"/,'width="'+entry.width+'"').replace(/\bheight="\d+"/,'height="'+entry.height+'"')
  :tag;
 // Keep responsive candidates deferred too; the slider selects a cover-sized source on activation.
 if(tag.includes('data-src="'))return dimensionedTag.replace('data-src="'+src+'"','data-src="'+entry.src+'"').replace('>',' data-srcset="'+entry.variants.map(v=>v.src+' '+v.width+'w').join(', ')+'" data-sizes="'+sizes+'">');
 // Only the cottage portfolio needs this intermediate preview width.
 const preview=pagePath==='/osteklenie-kottedzhej/'&&isPortfolioThumbnail?cottageGalleryPreviews[entry.src]:undefined;
 const variants=preview?[...entry.variants,preview].sort((a,b)=>a.width-b.width):entry.variants;
 return dimensionedTag.replace(/\s(?:srcset|sizes)="[^"]*"/g,'').replace('src="'+src+'"','src="'+entry.src+'"') .replace('>',' srcset="'+variants.map(v=>v.src+' '+v.width+'w').join(', ')+'" sizes="'+sizes+'">');
}).replace(/\/app\.js\?v=[^" ]+/g,'/app.js?v='+fingerprint(appCode));
import {shellWithQuiz as shell,home,servicePageWithSeo as servicePage,esc,homeHeroImage,serviceHeroAsset} from '../src/components.mjs';
import {company,services,serviceSeo,integrations} from '../src/content.mjs';
import {showHeroPrices} from '../src/landing-pages.mjs';
const rawBase=process.env.SITE_BASE_PATH||'/';
if(!/^\/(?:[a-zA-Z0-9._-]+\/)*$/.test(rawBase))throw Error('SITE_BASE_PATH must be an absolute path ending with /.');
const base=rawBase;
const staticOnly=process.env.SITE_STATIC_ONLY==='true';
const mailForms=process.env.SITE_MAIL_FORMS==='true';
if(mailForms&&(staticOnly||base!=='/'||company.origin!=='https://artbalkon.site'))throw Error('Mail forms are only supported on the production PHP host.');
const imageAsset=name=>`/assets/${/\.[a-z0-9]+$/i.test(name)?name:`${name}.webp`}`;
// The publicly accessible Pages preview must not compete with the production site in search.
const baseHtml=html=>{
 if(staticOnly)html=html.replace(/(<meta name="robots" content=")[^"]+("\s*\/>|">)/,'$1noindex,follow$2');
 return base==='/'?html:html.replace(/((?:href|src|poster|data-src|data-poster|data-mobile-src|data-mobile-poster)=")\/(?!\/)/g,`$1${base}`).replace(/\b((?:data-)?srcset)="([^"]+)"/g,(_,attribute,value)=>`${attribute}="${value.replaceAll('/assets/',base+'assets/')}"`);
};
const baseCss=css=>base==='/'?css:css.replace(/url\((['"]?)\/(?!\/)/g,`url($1${base}`);
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
await cp('public','dist',{recursive:true});
await writeFile('dist/app.js',appCode);
await bundleScript({entryPoints:['src/gift-3d.mjs'],outfile:'dist/gift-3d.js',bundle:true,minify:true,format:'esm',target:['es2020'],legalComments:'eof'});
await bundleScript({entryPoints:['public/calculator-scene.mjs'],outfile:'dist/calculator-scene.js',bundle:true,minify:true,format:'esm',target:['chrome100','firefox100','safari15.4'],legalComments:'none'});
await rm('dist/styles-extra.css');
// Only bundled scripts are published; the drawing module stays separate and lazy.
await rm('dist/calculator-estimate.mjs');
await rm('dist/glazing-prices.mjs');
await rm('dist/calculator-scene-loader.mjs');
await rm('dist/calculator-scene.mjs');
await rm('dist/retention-popup.mjs');
await rm('dist/media-lifecycle.mjs');
await rm('dist/phone-mask.mjs');
await rm('dist/promotion-month.mjs');
await writeFile('dist/.nojekyll','');
const routes=[];
// Render only sizes used by the initial gallery, calculator, hero and small illustrations.
// Local builds without ImageMagick keep the original responsive candidates.
const previews=new Map(),usedPreviews=new Map();
const convertWebp=promisify(execFile);
let canResize=process.platform!=='win32';
async function previewFor(src,width){
 if(!canResize||!/^\/assets\/(?:(?:responsive|optimized\/calculator|turnkey-green-v2|home-reading-book-v5|portfolio-before-geometry-v1|finishing-materials)\/[a-z0-9-]+\.webp|finishing-materials\/pvc-panels\.jpg|promo-gift-gold\.webp)$/i.test(src))return;
 const key=src+':'+width;
 if(previews.has(key))return previews.get(key);
 let result;
 try{
  const {stdout}=await convertWebp('convert',['dist'+src,'-resize',width+'x','-strip','-quality',...(width>=640?['83','-define','webp:method=5']:['85']),'webp:-'],{encoding:'buffer',timeout:12000,maxBuffer:2097152});
  if(stdout.toString('ascii',8,12)!=='WEBP')throw Error('Invalid WebP preview');
  if(stdout.length<(await stat('dist'+src)).size){
   result='/assets/derived/preview-'+fingerprint(stdout)+'-'+width+'.webp';
   await mkdir('dist/assets/derived',{recursive:true});
   await writeFile('dist'+result,stdout);
  }
 }catch(error){
  if(error.code==='ENOENT')canResize=false;
  console.warn('Using original image for '+src+': '+error.message);
 }
 previews.set(key,result);
 return result;
}
// Compare with the candidate a browser would otherwise fetch, not just the original.
// Keep existing URLs for full-size views, failed encodes and marginal savings.
async function withPreviews(tag,widths,{originalWidth,sizes,repack640=false}={}){
 const source=tag.match(/\ssrc="([^"]+)"/)?.[1];
 const existing=tag.match(/\ssrcset="([^"]+)"/)?.[1];
 if(!source||(!existing&&!(originalWidth&&sizes)))return tag;
 const candidates=new Map();
 for(const item of (existing||source+' '+originalWidth+'w').split(',')){
  const match=item.trim().match(/^(\/assets\/[a-zA-Z0-9./_-]+) (\d+)w$/);
  if(!match||match[1].includes('..'))return tag;
  candidates.set(Number(match[2]),match[1]);
 }
 const largest=Math.max(...candidates.keys());
 if(candidates.get(largest)!==source)return tag;
 let changed=false;
 for(const width of [...widths].sort((a,b)=>b-a)){
  if(width>=largest||(candidates.has(width)&&!(repack640&&width===640)))continue;
  const next=Math.min(...[...candidates.keys()].filter(w=>w>=width));
  const candidate=await previewFor(source,width);
  if(!candidate)continue;
  const [before,after]=await Promise.all([candidates.get(next),candidate].map(path=>stat('dist'+path)));
  if(after.size>before.size*.9)continue;
  usedPreviews.set(candidate,width);
  candidates.set(width,candidate);changed=true;
 }
 if(!changed)return tag;
 const value=[...candidates].sort(([a],[b])=>a-b).map(([w,url])=>url+' '+w+'w').join(', ');
 return existing?tag.replace(existing,()=>value):tag.replace('>',' srcset="'+value+'" sizes="'+sizes+'">');
}
async function prepareMedia(html){
 // The remaining photos are hidden until the visitor expands the gallery.
 const gallery=html.match(/<section\b[^>]*id="before-after"[^>]*>[\s\S]*?<\/section>/)?.[0];
 const first=gallery?.split(/<article\b[^>]*\bhidden\b/)[0]||'';
 for(const [tag] of first.matchAll(/<img\b[^>]*>/g)){
  if(!tag.includes(' 320w,')||!tag.includes(' 640w'))continue;
  // Respect the full cover width, including landscape photos inside tall cards.
  const cover=Number(tag.match(/max\(220px, (\d+)px\)/)?.[1]);
  const widths=[];
  if(cover>0&&cover<=256)widths.push(cover<=224?224:256);
  if(!/ [345]\d\dw/.test(tag.replace(' 320w,','')))widths.push(400);
  if(cover>224&&cover<=256)widths.push(480);
  const result=await withPreviews(tag,widths);
  html=html.replace(tag,()=>result);
 }
 const calc=html.match(/<img\b[^>]*\bdata-calc-fallback\b[^>]*>/)?.[0];
 const source='/assets/optimized/calculator/balcony-apartment-v5-c27569d43ab4.webp';
 if(calc?.includes('src="'+source+'"')&&!calc.includes('srcset=')){
  const result=await withPreviews(calc,[360,600,720],{originalWidth:1055,sizes:'auto, (max-width:640px) 100vw, 340px'});
  html=html.replace(calc,()=>result.replace('<img ','<img fetchpriority="low" decoding="async" '));
 }
 for(const [,tag] of html.matchAll(/<figure class="finishing-material-thumb">\s*(<img\b[^>]*>)/g)){
  const pvc=tag.includes('src="/assets/finishing-materials/pvc-panels.jpg"');
  const result=await withPreviews(tag,[128,256],pvc?{originalWidth:640,sizes:'(max-width:640px) 94px, 123px'}:{});
  html=html.replace(tag,()=>result);
 }
 const gift=html.match(/<img\b[^>]*class="gift-3d-fallback"[^>]*>/)?.[0];
 if(gift?.includes('src="/assets/promo-gift-gold.webp"')){
  // The animation draws the gift at 158px even when the visible badge is smaller.
  const result=await withPreviews(gift,[160],{originalWidth:256,sizes:'160px'});
  html=html.replace(gift,()=>result.replace('<img ','<img decoding="async" fetchpriority="low" '));
 }
 // preloadHero reads the resulting srcset after the Pages prefix is applied.
 for(const [tag] of html.matchAll(/<img\b[^>]*(?:class="hero-image is-active"|\bdata-estimate-image\b)[^>]*>/g)){
  if(!tag.includes(' 640w,'))continue;
  const widths=[640];
  if(/ 640w, [^, ]+ 1\d{3}w/.test(tag))widths.push(832);
  const result=await withPreviews(tag,widths,{repack640:true});
  html=html.replace(tag,()=>result);
 }
 // hydrateVideo already restores data-poster within 500px of the viewport.
 let fallback;
 html=html.replace(/<video\b[^>]*\bdata-ambient-video\b[^>]*>/g,tag=>{
  const poster=tag.match(/\sposter="(\/assets\/video\/[\w.-]+)"/)?.[1];
  if(!poster)return tag;
  fallback='<noscript><style>.home-advantages-video{background:center/cover no-repeat url("'+base+poster.slice(1)+'")}</style></noscript>';
  return tag.replace(' poster="',' data-poster="');
 });
 return fallback?html.replace('</head>',()=>fallback+'</head>'):html;
}
// Optional at development time. Both CI builds install the same pinned encoder.
// Compare each candidate to the actual WebP that the old markup would request.
const {default:sharp}=await import('sharp').catch(error=>{
 if(error.code!=='ERR_MODULE_NOT_FOUND'||process.env.GITHUB_ACTIONS)throw error;
 return {};
});
const encodedHeroes=new Map();
function structuralSimilarity(a,b,width,height){
 // Mean local luminance SSIM, 8x8 windows, 8-bit constants. Avoid averaged
 // scores over a single full-size window, which can hide loss of texture.
 let sum=0,blocks=0;
 for(let y=0;y<height;y+=8)for(let x=0;x<width;x+=8){
  let u=0,v=0,aa=0,bb=0,ab=0,n=0;
  for(let row=y;row<Math.min(y+8,height);row++){
   const end=row*width+Math.min(x+8,width);
   for(let i=row*width+x;i<end;i++){
    const p=a[i],q=b[i];u+=p;v+=q;aa+=p*p;bb+=q*q;ab+=p*q;n++;
   }
  }
  u/=n;v/=n;
  sum+=((2*u*v+6.5025)*(2*(ab/n-u*v)+58.5225))/((u*u+v*v+6.5025)*(aa/n-u*u+bb/n-v*v+58.5225));
  blocks++;
 }
 return sum/blocks;
}
async function encodeHero(src,width){
 const input=await readFile('dist'+src);
 const meta=await sharp(input).metadata();
 if(meta.width!==width||meta.hasAlpha||meta.pages>1)return;
 const pixels=data=>sharp(data).removeAlpha().greyscale().raw().toBuffer({resolveWithObject:true});
 const original=await pixels(input);
 for(const quality of [54,62,70,76]){
  const data=await sharp(input).avif({quality,effort:5,chromaSubsampling:'4:2:0'}).toBuffer();
  if(data.length>=input.length)break;
  const decoded=await pixels(data);
  if(decoded.info.width!==width||decoded.info.height!==meta.height||decoded.info.channels!==1)break;
  const score=structuralSimilarity(original.data,decoded.data,width,meta.height);
  if(score>=0.975)return {src,width,data,score,webp:input.length,path:'/assets/derived/hero-'+fingerprint(data)+'-'+width+'.avif'};
 }
}
async function firstPhoto(html,pagePath){
 if(!sharp)return html;
 const tag=html.match(/<img\b[^>]*class="hero-image is-active"[^>]*>/)?.[0];
 const list=tag?.match(/\ssrcset="([^"]+)"/)?.[1],sizes=tag?.match(/\ssizes="([^"]+)"/)?.[1];
 if(!list||!sizes||!tag.includes('fetchpriority="high"'))return html;
 const variants=[];
 for(const item of list.split(',')){
  const match=item.trim().match(/^(\/assets\/(?:[\w-]+\/)*[\w.-]+\.webp) (\d+)w$/);
  if(!match)return html;
  const [,src,w]=match;
  if(!encodedHeroes.has(src))encodedHeroes.set(src,await encodeHero(src,Number(w)));
  const image=encodedHeroes.get(src);
  if(!image||image.width!==Number(w)){
   console.log('Hero WebP retained',pagePath,w+'w: no smaller equivalent');return html;
  }
  variants.push(image);
 }
 // A complete set keeps the browser's original density and resolution choices.
 const targetWidth=Math.min(640,Math.max(...variants.map(v=>v.width)));
 if(!variants.some(v=>v.width>=targetWidth&&v.data.length<=v.webp*0.9))return html;
 await mkdir('dist/assets/derived',{recursive:true});
 for(const v of variants)await writeFile('dist'+v.path,v.data);
 const candidates=variants.map(v=>v.path+' '+v.width+'w').join(', ');
 console.log('Hero AVIF',pagePath,variants.map(v=>v.width+'w '+v.webp+' -> '+v.data.length+' SSIM '+v.score.toFixed(4)).join(' | '));
 const picture=img=>'<picture style="display:contents"><source type="image/avif" srcset="'+candidates+'" sizes="'+sizes+'">'+img+'</picture>';
 const original=tag.match(/\ssrc="([^"]+)"/)?.[1];
 // The first gallery card can show the same photo as the hero. Reuse its
 // chosen resource at every density, including in browsers using WebP.
 // Only touch lazy copies with the exact same source; leave full-size links alone.
 return html.replace(/<img\b[^>]*>/g,img=>{
  if(img===tag)return picture(img);
  if(!original||!img.includes(' src="'+original+'"')||!img.includes(' loading="lazy"')||img.includes(' data-src='))return img;
  const copy=img.replace(/\s(?:srcset|sizes)="[^"]*"/g,'').replace('>',()=> ' srcset="'+list+'" sizes="'+sizes+'">');
  return picture(copy);
 });
}
// Hint only the preferred format. Browsers without AVIF skip the typed hint
// and discover the unchanged WebP fallback on the eager high-priority img.
function preloadHero(html){
 const hero=html.match(/<img\b[^>]*class="hero-image is-active"[^>]*>/)?.[0];
 if(!hero?.includes('fetchpriority="high"'))return html;
 const avif=html.match(/<source type="image\/avif"[^>]*>(?=<img class="hero-image is-active")/)?.[0];
 const active=avif||hero;
 const sources=active.match(/\ssrcset="([^"]+)"/)?.[1],sizes=active.match(/\ssizes="([^"]+)"/)?.[1];
 if(!sources||!sizes)return html;
 const hint='<link rel="preload" as="image" fetchpriority="high"'+(avif?' type="image/avif"':'')+' imagesrcset="'+sources+'" imagesizes="'+sizes+'">';
 return html.replace(/<meta name="viewport"[^>]*>/,tag=>tag+hint);
}
// Build one blocking stylesheet per document. All service pages share a cache key.
// Use final HTML (including dialogs and noscript) and the emitted JS, not the
// entire component library: the library contains markup for unrelated pages.
const styleGroups=new Map();
function queuePage(file,html,styleFile){
 if(!styleGroups.has(styleFile))styleGroups.set(styleFile,[]);
 styleGroups.get(styleFile).push({file,html});
}
async function writeStyledPages(){
 const scripts=await Promise.all(['app.js','gift-3d.js','calculator-scene.js'].map(name=>readFile('dist/'+name,'utf8')));
 const runtime=[appSource,...scripts].join('\n');
 const marker='href="'+base+'styles.css?v=performance-1"';
 for(const [styleFile,pages] of styleGroups){
  const rendered=pages.map(page=>page.html).join('\n');
  const {code,removed}=await optimizeCss(styleSource,runtime+'\n'+rendered);
  const sheet=baseCss(code);
  const href='href="'+base+styleFile+'?v='+fingerprint(sheet)+'"';
  await writeFile('dist/'+styleFile,sheet);
  for(const {file,html} of pages){
   if(html.split(marker).length!==2)throw Error('Expected exactly one stylesheet placeholder in '+file);
   await writeFile(file,html.replace(marker,href));
  }
  console.log(styleFile+': '+pages.length+' pages, '+removed.length+' unused selectors removed, '+Buffer.byteLength(sheet)+' bytes ('+gzipSync(sheet).length+' gzip)');
 }
}
async function page(path,body,meta={}){
 const dir='dist'+path;
 await mkdir(dir,{recursive:true});
 const html=await prepareMedia(optimizeHtml(shell(body,{path,...meta}),path));
 const styleFile=path==='/'?'styles.css':meta.noindex?'styles-documents.css':'styles-services.css';
 queuePage(dir+'index.html',preloadHero(baseHtml(await firstPhoto(html,path))),styleFile);
 if(!meta.noindex)routes.push(path);
}
const permanentRedirects=[];
async function redirect(path,target,label){
 const dir='dist'+path,destination=base==='/'?target:base+target.slice(1),canonical=company.origin.replace(/\/$/,'')+target.split('#')[0];
 await mkdir(dir,{recursive:true});
 // GitHub Pages cannot issue HTTP redirects; keep only a small, non-indexable fallback.
 const html='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,follow"><title>Страница перенесена — ArtBalkon</title><link rel="canonical" href="'+esc(canonical)+'"><meta http-equiv="refresh" content="0;url='+esc(destination)+'"><script>const destination=new URL('+JSON.stringify(destination)+',location.href);destination.search=location.search;if(!destination.hash&&location.hash)destination.hash=location.hash;location.replace(destination.href);</script></head><body><h1>Страница перенесена</h1><p>'+esc(label)+'</p><p><a href="'+esc(destination)+'">Перейти к актуальной странице</a></p></body></html>';
 await writeFile(dir+'index.html',html);
 permanentRedirects.push({path,target});
}
await page('/',home(),{image:imageAsset(homeHeroImage)});
const bundledServiceSlugs=new Set(['balkon-pod-klyuch','krysha-nad-balkonom','mebel-dlya-balkona','elektrika-na-balkone']);
// These pages offer an individual quote while their starting prices are hidden.
const quoteOnlySlugs=new Set(['osteklenie-balkonov','uteplenie-balkonov','holodnoe-osteklenie','teploe-osteklenie','panoramnoe-osteklenie']);
for(const service of services.filter(item=>!bundledServiceSlugs.has(item.slug))){
 const seo=serviceSeo[service.slug];
 const fullTitle=seo?.metaTitle||`${service.h1} — цены и замер | ArtBalkon`;
 const title=!showHeroPrices&&quoteOnlySlugs.has(service.slug)
  ?fullTitle.replace(/ — цена(?: за м²)?(?= \| ArtBalkon$)/,'')
  :fullTitle;
 await page(`/${service.slug}/`,servicePage(service),{title,description:seo?.metaDescription||service.offer,image:imageAsset(serviceHeroAsset(service))});
}
await redirect('/balkon-pod-klyuch/','/','Балконы и лоджии под ключ — теперь на главной странице');
await redirect('/krysha-nad-balkonom/','/#complex-options','Крыша над балконом — только в составе проекта под ключ');
await redirect('/mebel-dlya-balkona/','/#complex-options','Мебель для балкона или лоджии — только в составе проекта под ключ');
await redirect('/elektrika-na-balkone/','/#complex-options','Электрика и освещение — только в составе проекта под ключ');
await redirect('/osteklenie-lodzhii/','/osteklenie-balkonov/','Остекление балконов и лоджий в Москве и Московской области');
await redirect('/uteplenie-lodzhii/','/uteplenie-balkonov/','Утепление балконов и лоджий в Москве и Московской области');
await redirect('/otdelka-lodzhii/','/otdelka-balkonov/','Отделка балконов и лоджий в Москве и Московской области');
await redirect('/remont-balkonov/','/osteklenie-i-otdelka-balkonov/','Остекление и отделка балконов и лоджий');
await redirect('/lodzhiya-pod-klyuch/','/','Балконы и лоджии под ключ в Москве и Московской области');
await redirect('/holodnoe-osteklenie-lodzhii/','/holodnoe-osteklenie/','Холодное остекление балконов и лоджий в Москве и Московской области');
await redirect('/teploe-osteklenie-lodzhii/','/teploe-osteklenie/','Тёплое остекление балконов и лоджий в Москве и Московской области');
await redirect('/panoramnoe-osteklenie-lodzhii/','/panoramnoe-osteklenie/','Панорамное остекление балконов и лоджий в Москве и Московской области');
// Retired standalone cases now lead directly to the home portfolio.
for(const path of ['/nashi-raboty/','/nashi-raboty/lodzhiya-v-golubom/','/nashi-raboty/lodzhiya-na-anohina/','/nashi-raboty/lodzhiya-v-himkah/']){
 await redirect(path,'/#before-after','Наши работы — в портфолио на главной странице');
}
// Apache production hosting sends permanent redirects before serving the static fallback.
if(!staticOnly){
 const escapePattern=value=>value.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&');
 const rules=permanentRedirects.map(({path,target})=>{
  const source=escapePattern(base+path.slice(1).replace(/\/$/,''));
  const destination=company.origin.replace(/\/$/,'')+target;
  return 'RedirectMatch 301 "^'+source+'(?:/index\\.html|/)?$" "'+destination+'"';
 });
 const canonicalOrigin=company.origin.replace(/\/$/,'');
 const rewriteRedirects=permanentRedirects.map(({path,target})=>{
  const source=escapePattern(path.slice(1).replace(/\/$/,''));
  const destination=canonicalOrigin+target;
  const rule=' RewriteRule ^'+source+'(?:/index\\.html|/)?$ ';
  // Explicit query placement keeps campaign parameters before an anchor.
  const withQuery=target.includes('#')?' RewriteCond %{QUERY_STRING} !^$\n'+rule+destination.replace('#','?%{QUERY_STRING}#')+' [R=301,L,NE]\n':'';
  return withQuery+rule+destination+' [R=301,L,NE]';
 }).join('\n');
 const normalizationRules=String.raw`# Canonical URL: normalize explicit index requests, hostname and scheme.
<IfModule mod_rewrite.c>
 RewriteEngine On
 # Retired routes run before index, host and scheme normalization.
${rewriteRedirects}
 # THE_REQUEST excludes internal DirectoryIndex and ErrorDocument rewrites.
 RewriteCond %{THE_REQUEST} "\s/+((?:[^?\s]*/)?)index\.html(?:[?\s])"
 RewriteRule ^(?:.*/)?index\.html$ ${canonicalOrigin}/%1 [R=301,L,NE]
 # Serve the same favicon directly on all mirrors while pages stay canonical.
 RewriteCond %{REQUEST_FILENAME} -f
 RewriteRule ^favicon\.ico$ - [L]
 # Capture the raw request path so percent-encoded characters stay encoded.
 RewriteCond %{HTTP_HOST} ^www\.artbalkon\.site(?::\d+)?$ [NC]
 RewriteCond %{THE_REQUEST} "\s(/[^?\s]*)(?:[?\s])"
 RewriteRule ^ ${canonicalOrigin}%1 [R=301,L,NE]
 # REG.RU may terminate TLS at a reverse proxy; respect its HTTPS markers.
 RewriteCond %{HTTPS} !=on
 RewriteCond %{ENV:HTTPS} !=on
 RewriteCond %{HTTP:X-Forwarded-Proto} !^https$ [NC]
 RewriteCond %{THE_REQUEST} "\s(/[^?\s]*)(?:[?\s])"
 RewriteRule ^ ${canonicalOrigin}%1 [R=301,L,NE]
</IfModule>
`;
 const performanceRules=`# Serve the generated error page with the original HTTP 404 status.
ErrorDocument 404 ${base}404.html
# Compression and caching for the production Apache host.
<IfModule mod_mime.c>
 AddType image/avif .avif
</IfModule>
<IfModule mod_deflate.c>
 AddOutputFilterByType DEFLATE text/html text/plain text/css application/javascript text/javascript application/json application/xml text/xml image/svg+xml
</IfModule>
<IfModule mod_headers.c>
 <FilesMatch "\\.(?:html|json|xml|txt)$">
  Header set Cache-Control "no-cache"
 </FilesMatch>
 <FilesMatch "^(?:styles(?:-services|-documents)?\\.css|app\\.js|gift-3d\\.js|calculator-scene\\.js)$">
  Header set Cache-Control "public, max-age=31536000, immutable"
 </FilesMatch>
 <FilesMatch "\\.(?:avif|webp|jpg|jpeg|png|svg|ico|woff2|mp4)$">
  Header set Cache-Control "public, max-age=604800"
 </FilesMatch>
</IfModule>
`;
 await writeFile('dist/.htaccess',normalizationRules+'\n'+performanceRules+'\n# Fallback for hosts without mod_rewrite.\n<IfModule !mod_rewrite.c>\n'+rules.join('\n')+'\n</IfModule>\n');
}
const privacy=(await readFile('src/privacy.html','utf8')).replaceAll('{{SITE_URL}}',esc(company.origin.replace(/\/$/,''))).replaceAll('{{SITE_LABEL}}',esc(company.origin.replace(/^https?:\/\//,'').replace(/\/$/,'')));
await page('/privacy/',`<article class="container legal"><p class="eyebrow">ДОКУМЕНТЫ</p><h1>Политика конфиденциальности</h1>${privacy}</article>`,{title:'Политика конфиденциальности — ArtBalkon',description:'Политика обработки персональных данных посетителей сайта ArtBalkon: цели обработки, права пользователей, защита данных и контакты оператора.',noindex:true});
await page('/consent/',`<article class="container legal"><p class="eyebrow">ДОКУМЕНТЫ</p><h1>Согласие на обработку персональных данных</h1><p>Отправляя форму с отмеченным полем согласия, я разрешаю ${esc(company.operator)} обрабатывать предоставленные мной имя, номер телефона и сведения о заявке для связи со мной, подготовки расчёта и обсуждения заказа.</p><p>Обработка включает сбор, запись, систематизацию, накопление, хранение, уточнение, использование и удаление указанных данных. Данные об источнике перехода и рекламные метки используются для определения источника заявки.</p><p>Согласие действует до достижения целей обработки или его отзыва. Я могу отозвать согласие по электронной почте <a href="mailto:${company.privacyEmail}">${company.privacyEmail}</a>, указав в теме «Отзыв согласия на обработку персональных данных».</p><p>Подробные условия изложены в <a href="/privacy/">политике конфиденциальности</a>.</p></article>`,{title:'Согласие на обработку персональных данных — ArtBalkon',description:'Условия согласия на обработку персональных данных при отправке заявки в ArtBalkon: состав данных, цели обработки, срок действия и порядок отзыва.',noindex:true});
queuePage('dist/404.html',baseHtml(optimizeHtml(shell('<section class="section container legal"><p class="eyebrow">404</p><h1>Такой страницы нет</h1><p class="explanatory-subtitle">Вернитесь на главную — там услуги, цены и наши работы.</p><a class="button" href="/">На главную ↗</a></section>',{title:'Страница не найдена — ArtBalkon',description:'Запрошенная страница не найдена. Перейдите на главную страницу ArtBalkon.',path:'/404.html',noindex:true}))),'styles.css');
await writeStyledPages();
if(mailForms){
 await mkdir('dist/api',{recursive:true});
 for(const file of ['leads.php','mail-lib.php'])await cp('server/'+file,'dist/api/'+file);
 const {allowed}=await import('./leads.mjs');
 await writeFile('dist/api/lead-options.json',JSON.stringify(allowed));
}
await writeFile('dist/site-config.json',JSON.stringify({...integrations,basePath:base,leadEndpoint:mailForms?'/api/leads.php':staticOnly?null:integrations.leadEndpoint}));
// Keep preview pages crawlable so robots can see noindex; only production publishes a sitemap.
await writeFile('dist/robots.txt',`User-agent: *\nAllow: ${base}\nDisallow: ${base}api/\nClean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid\n${staticOnly?'':`Sitemap: ${company.origin}/sitemap.xml\n`}`);
if(!staticOnly)await writeFile('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.map(path=>`<url><loc>${company.origin}${path}</loc></url>`).join('')+'</urlset>');
await writeFile('dist/yandex-direct.xml',await renderDirectFeed());
// Keep source originals in public; publish only assets referenced by the built site.
async function builtFiles(dir){const files=[];for(const entry of await readdir(dir,{withFileTypes:true})){const file=join(dir,entry.name);files.push(...entry.isDirectory()?await builtFiles(file):[file]);}return files;}
const builtRoot=resolve('dist'),assetRoot=join(builtRoot,'assets');
const previewCounts={};
for(const width of usedPreviews.values())previewCounts[width]=(previewCounts[width]||0)+1;
console.log('Responsive previews by width:',JSON.stringify(previewCounts));
const duplicates=await deduplicatePublishedAssets(builtRoot);
const built=await builtFiles(builtRoot);
const referenceText=(await Promise.all(built.filter(file=>/\.(html|css|js|json|xml|txt|svg)$/.test(file)).map(file=>readFile(file,'utf8')))).join('\n').replaceAll('\\','/');
let omitted=0;
for(const file of built){
 if(!file.startsWith(assetRoot+sep))continue;
 const asset=relative(builtRoot,file).replaceAll('\\','/');
 if(!referenceText.includes(asset)){await rm(file);omitted++;}
}
console.log(`Shared assets: ${duplicates.aliases} byte-identical duplicates (${duplicates.duplicateBytes} bytes)`);
console.log('Bundled JS: '+Buffer.byteLength(appCode)+' bytes');
console.log(`ArtBalkon: ${routes.length+2} pages built; ${omitted} unused source assets omitted from dist`);
