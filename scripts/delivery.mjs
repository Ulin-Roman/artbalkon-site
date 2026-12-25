import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,renameSync} from 'node:fs';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';

// Header-only rules never apply to the lower page. Shared selectors such as
// .section and mixed selector lists must keep their original order in both
// contexts, otherwise a component's early padding can override a later reset.
const topOnly=/^(?:site-header|header|desktop-nav|nav-section|mobile-menu|menu-toggle|cookie-notice|hero-rating|ab-hero|ab-mini|skip-link)(?:-|$)/;
const shared=/^(?:ab|card|container|turnkey-page|section|soft-section|before-after|button|brand|ui-icon|consent|form-error|honeypot|legal|eyebrow|scroll-top|gift-badge|gift-banner|gift-3d|landing-price|location-accent|messenger|telegram-messenger|max-messenger|phone|contact-email|reveal|is|menu-open|modal-open|no-js)(?:-|$)/;
export function splitSections(css){
  const core=postcss.parse(css),sections=postcss.root();
  function split(parent,late){
    for(const node of [...parent.nodes]){
      if(node.type==='atrule'&&node.nodes&&/^(media|supports|container)$/.test(node.name)){
        const wrapper=node.clone({nodes:[]});
        split(node,wrapper);
        if(wrapper.nodes.length)late.append(wrapper);
        if(!node.nodes.length)node.remove();
      }else if(node.type==='rule'){
        // Ignore negated and relational pseudo-class arguments. Only a direct
        // class in the selector is a necessary condition for it to match.
        const groups=selectorParser().astSync(node.selector).nodes.map(selector=>
          selector.nodes.filter(n=>n.type==='class').map(n=>n.value));
        if(groups.every(classes=>classes.some(c=>topOnly.test(c))))continue;
        if(groups.some(classes=>classes.every(c=>shared.test(c)||topOnly.test(c)))){
          late.append(node.clone());
        }else{
          node.remove();
          late.append(node);
        }
      }
    }
  }
  split(core,sections);
  return {core:core.toString(),sections:sections.toString()};
}

// Only content-addressed derivatives get the long cache lifetime. Originals
// remain available to the viewer and the comparison dialog via src/data-*.
export function makePreviews(encoder,promotions=new Set(),root='dist'){
  if(!encoder)return html=>html;
  const dir='/assets/preview-sizes',cache=new Map();
  mkdirSync(root+dir,{recursive:true});
  function variant(source,width){
    const key=source+'@'+width;
    if(cache.has(key))return cache.get(key);
    const input=root+source,output=root+dir+'/next.webp';
    // Keep full-size gallery assets intact. Compress only the intermediate covers.
    const quality=width<=200?'76':(width===448||width===688||promotions.has(source)||source.startsWith('/assets/quiz-'))?'77':'82';
    const args=encoder==='cwebp'
      ?['-quiet','-q',quality,'-m','3','-resize',String(width),'0',input,'-o',output]
      :[input,'-auto-orient','-strip','-resize',width+'x','-quality',quality,output];
    execFileSync(encoder,args,{timeout:15000});
    const bytes=readFileSync(output);
    if(bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid preview: '+source);
    const hash=createHash('sha256').update(bytes).digest('hex').slice(0,16);
    const url=dir+'/ab-'+hash+'-'+width+'.webp';
    renameSync(output,root+url);
    cache.set(key,url);
    return url;
  }
  function update(tag,album=false){
    const src=tag.match(/\ssrc="(\/assets\/[\w./-]+)"/)?.[1];
    if(!src||tag.includes('data-src=')||src.includes('..'))return tag;
    const owner=/^\/assets\/owner-projects\/(?:tg|pro|drive|ya)-.+\.(?:jpg|webp)$/.test(src);
    const consultant=src==='/assets/callback-consultant-v9-320.webp';
    const scene=tag.includes('data-calc-fallback');
    const gift=src==='/assets/promo-gift-gold.webp';
    const quiz=src==='/assets/quiz-balcony-beige.webp'||src==='/assets/quiz-loggia-brick.webp';
    const promo=promotions.has(src);
    if(!owner&&!album&&!consultant&&!scene&&!gift&&!quiz&&!promo)return tag;
    const set=new Map();
    const original=tag.match(/\ssrcset="([^"]+)"/)?.[1]||'';
    for(const item of original.split(',')){
      const match=item.trim().match(/^(\S+) (\d+)w$/);
      if(match)set.set(Number(match[2]),match[1]);
    }
    let sizes=tag.match(/\ssizes="([^"]+)"/)?.[1];
    // Service-only images and original WebPs may not have a homepage thumbnail.
    if(owner&&!set.size){
      const width=Number(tag.match(/\bwidth="(\d+)"/)?.[1]);
      if(!(width>320))return tag;
      set.set(320,variant(src,320));
      set.set(width,src);
      sizes='(max-width:767px) 92vw, (max-width:1513px) 46vw, 652px';
    }
    if(quiz){
      // Both the floating and inline quizzes use these two lazy images.
      // Let the browser use the actual card width when supported.
      const max=Number(tag.match(/\swidth="(\d+)"/)?.[1]);
      if(!(max>0))return tag;
      sizes='auto, (max-width:640px) 44vw, 280px';
      for(const width of [192,320,448,576]){
        if(width<max)set.set(width,variant(src,width));
      }
      set.set(max,src);
    }else if(promo){
      // Small cards at 1.75–2x no longer need to jump from 320 to 640.
      for(const width of [384,448])set.set(width,variant(src,width));
    }else if(gift){
      sizes='(max-width:640px) 76px, 98px';
      set.set(144,variant(src,144));
      set.set(256,src);
    }else if(consultant){
      sizes='48px';
      set.set(112,variant(src,112));
      set.set(320,src);
    }else if(scene){
      sizes='(max-width:380px) 90vw, 340px';
      for(const width of [340,680])set.set(width,variant(src,width));
      set.set(1055,src);
    }else{
      if(!set.size||!sizes)return tag;
      const max=Math.max(...set.keys());
      // A 412px screen at 1.75x needs about 664px. Keep the existing 320px
      // fallback, and offer an intermediate size before the full resolution.
      for(const width of [192,448,688]){
        if(width<max&&!set.has(width))set.set(width,variant(src,width));
      }
      if(owner&&src.endsWith('.jpg'))set.set(max,variant(src,max));
      if(album)sizes='auto, '+sizes;
    }
    const candidates=[...set].sort(([a],[b])=>a-b).map(([w,url])=>url+' '+w+'w');
    return tag.replace(/\s(?:srcset|sizes)="[^"]*"/g,'').replace(/\s*\/?>$/,' srcset="'+candidates.join(', ')+'" sizes="'+sizes+'">');
  }
  return html=>html.replace(/<button\b[^>]*\bdata-comparison\b[^>]*>[\s\S]*?<\/button>|<img\b[^>]*>/g,block=>
    block.startsWith('<button')?block.replace(/<img\b[^>]*>/g,tag=>update(tag,true)):update(block));
}
