import {readFile} from 'node:fs/promises';
import {execFileSync, spawnSync} from 'node:child_process';
import {imageSource} from '../optimize.mjs';
import {makePreviews} from '../delivery.mjs';
import {heroImageSizes} from '../hero-image-sizes.mjs';

function findEncoder() {
  return ['magick', 'convert', 'cwebp'].find(cmd => {
    const result = spawnSync(cmd, ['-version'], {encoding: 'utf8'});
    return result.status === 0 && (cmd === 'cwebp' || result.stdout.includes('ImageMagick'));
  });
}

export async function createImages(root, home, appVersion, cssVersion) {
  const [responsiveImages, cottageGalleryPreviews] = await Promise.all(
    ['src/responsive-images.json', 'src/cottage-gallery-previews.json'].map(async name => JSON.parse(await readFile(name, 'utf8')))
  );
  // Use the prepared full-size WebP in comparisons as well as thumbnails.
  const comparisonAsset=src=>responsiveImages[src.startsWith('/')?src:'/'+src]?.src.slice(1)||src;
  const preciselySizedDesktopHeroPaths=new Set(['/','/uteplenie-balkonov/','/otdelka-balkonov/','/holodnoe-osteklenie/']);
  // Create only the missing preview size for owner JPEGs. Full-size files stay
  // untouched for the gallery. A local build without an encoder still uses JPEG.
  const projectThumbs=new Map();
  function prepareProjectThumbs(html){
   const inputs=new Set(Array.from(html.matchAll(/<img src="(\/assets\/owner-projects\/(?:tg|drive)-[a-z0-9-]+\.jpg)"/g),m=>m[1]));
   const encoder = findEncoder();
   if(!encoder){console.warn('No WebP encoder available, keeping original project photos.');return null;}
   for(const source of inputs){
     const thumb=source.replace(/\.jpg$/,'-320.webp');
     const input=root+source,output=root+thumb;
     const args=encoder==='cwebp'
       ?['-quiet','-q','82','-resize','320','0',input,'-o',output]
       :[input,'-auto-orient','-strip','-resize','320x','-quality','82',output];
     execFileSync(encoder,args,{timeout:15000});
     projectThumbs.set(source,thumb);
   }
   console.log('Portfolio previews: '+projectThumbs.size+' WebP thumbnails built with '+encoder);
   return encoder;
  }
  const promotionPhotos=['/assets/promo-electrics.jpg','/assets/promo-heated-floor.jpg','/assets/promo-ceiling-dryer.jpg'];
  const previews = makePreviews(prepareProjectThumbs(home), new Set(promotionPhotos.map(src => responsiveImages[src].src)), root);
  const optimizeHtml=(html,pagePath)=>html.replace(/https:\/\/[^"\s<>]+\/assets\/[^"\s<>]+/g,url=>{
   const asset='/assets/'+url.split('/assets/')[1],entry=responsiveImages[asset];
   return entry?url.replace(asset,entry.src):url;
  }).replace(/href="(\/assets\/certificates\/[^"<>]+)"/g,(_,src)=>'href="'+(responsiveImages[src]?.src||src)+'"').replace(/(data-(?:before|after)=")([^"]+)(")/g,(_,prefix,src,suffix)=>prefix+comparisonAsset(src)+suffix).replace(/<img\b[^>]*>/g,tag=>{
   const src=imageSource(tag),entry=responsiveImages[src];
   const thumb=projectThumbs.get(src);
   if(thumb&&!tag.includes('srcset=')){
     const width=Number(tag.match(/\bwidth="(\d+)"/)?.[1]);
     if(width>320)return tag.replace('>',' srcset="'+thumb+' 320w, '+src+' '+width+'w" sizes="(max-width:767px) 92vw, (max-width:1513px) 46vw, 652px">');
   }
   if(!entry)return tag;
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
   if(pagePath==='/' && /^\/assets\/(?:owner-projects\/balcony-office-|social-(?:telegram|vk)-finishing-)/.test(src)){
    // The comparison opens with one full card. Only the thumbnail strip uses smaller sizes.
    sizes='(max-width:767px) 92vw, (max-width:1513px) 46vw, 652px';
   }else if(/\bclass="[^"]*\bhero-image\b/.test(tag)){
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
   else if(tag.includes('data-ab-focus=')){
    // An existing comparison image can also be the full cover of a finished project.
    sizes='(max-width:767px) 92vw, (max-width:1513px) 46vw, 652px';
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
   else if(promotionPhotos.includes(src)){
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
   const dimensionedTag=declaredDimensions&&(isPortfolioThumbnail||src.startsWith('/assets/landing-gallery-v1/')||/\bclass="[^"]*\bhero-image\b/.test(tag))
    ?tag.replace(/\bwidth="\d+"/,'width="'+entry.width+'"').replace(/\bheight="\d+"/,'height="'+entry.height+'"')
    :tag;
   // Keep responsive candidates deferred too; the slider selects a cover-sized source on activation.
   if(tag.includes('data-src="'))return dimensionedTag.replace('data-src="'+src+'"','data-src="'+entry.src+'"').replace('>',' data-srcset="'+entry.variants.map(v=>v.src+' '+v.width+'w').join(', ')+'" data-sizes="'+sizes+'">');
   // Only the cottage portfolio needs this intermediate preview width.
   const preview=pagePath==='/osteklenie-kottedzhej/'&&isPortfolioThumbnail?cottageGalleryPreviews[entry.src]:undefined;
   const variants=preview?[...entry.variants,preview].sort((a,b)=>a.width-b.width):entry.variants;
   return dimensionedTag.replace(/\s(?:srcset|sizes)="[^"]*"/g,'').replace('src="'+src+'"','src="'+entry.src+'"') .replace('>',' srcset="'+variants.map(v=>v.src+' '+v.width+'w').join(', ')+'" sizes="'+sizes+'">');
  }).replace(/\/(styles\.css|app\.js)\?v=[^" ]+/g,(_,file)=>'/'+file+'?v='+(file === 'styles.css' ? cssVersion : appVersion));
  return (html, path, interactive) => {
    const result = optimizeHtml(html, path);
    return interactive ? previews(result) : result;
  };
}
