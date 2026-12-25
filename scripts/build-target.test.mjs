import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,readdir,writeFile,rm,symlink} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {readBuildTarget} from './build-target.mjs';
import {deduplicatePublishedAssets} from './deduplicate-assets.mjs';

const origin='https://artbalkon.site';
test('build targets share form guards, base paths and reproducible feed time',()=>{
 const mail={SITE_MAIL_FORMS:'true'};
 assert.deepEqual(readBuildTarget(origin,mail),{base:'/',mailForms:true,staticOnly:false,feedDate:undefined});
 assert.throws(()=>readBuildTarget('https://example.org',mail),/production PHP/);
 assert.throws(()=>readBuildTarget(origin,{...mail,SITE_STATIC_ONLY:'true'}),/production PHP/);
 assert.throws(()=>readBuildTarget(origin,{...mail,SITE_BASE_PATH:'/preview/'}),/production PHP/);
 const pages=readBuildTarget('https://example.org',{SITE_BASE_PATH:'/artbalkon-site/',SITE_STATIC_ONLY:'true',SOURCE_DATE_EPOCH:'1700000000'});
 assert.equal(pages.feedDate.toISOString(),'2023-11-14T22:13:20.000Z');
 assert.equal(pages.mailForms,false);
 for(const base of ['//example.org/','relative/','/a/../','/./','/a/./b/'])assert.throws(()=>readBuildTarget(origin,{SITE_BASE_PATH:base}),/SITE_BASE_PATH/);
 for(const epoch of ['','-1','1e9','253402300800'])assert.throws(()=>readBuildTarget(origin,{SOURCE_DATE_EPOCH:epoch}),/SOURCE_DATE_EPOCH/);
});

async function fixture(t){
 const holder=await mkdtemp(join(tmpdir(),'artbalkon-output-'));
 t.after(()=>rm(holder,{recursive:true,force:true}));
 const root=join(holder,'dist');
 await mkdir(join(root,'assets','responsive'),{recursive:true});
 return root;
}

test('only identical assets merge, references are checked after rewriting and pruning is opt-in',async t=>{
 const root=await fixture(t);
 const base='assets/responsive/';
 const duplicate=base+'7c11500c11e419a2-320.webp',canonical=base+'85b9c56512d40236-320.webp';
 const differing=base+'7c11500c11e419a2-640.webp',unused=base+'85b9c56512d40236-640.webp';
 for(const [name,value] of [[duplicate,'image'],[canonical,'image'],[differing,'new'],[unused,'old']])await writeFile(join(root,name),value);
 await writeFile(join(root,'index.html'),'<img src="/'+duplicate+'?v=1">');
 await writeFile(join(root,'other.xml'),'<picture>/'+differing+'</picture>');
 await writeFile(join(root,'sentinel.txt'),'root');
 const initial=await deduplicatePublishedAssets(root);
 assert.equal(initial.aliases,1);
 assert.equal(await readFile(join(root,duplicate),'utf8'),'image');
 assert.equal(await readFile(join(root,'index.html'),'utf8'),'<img src="/'+canonical+'?v=1">');
 const stats=await deduplicatePublishedAssets(root,{prune:true});
 assert.equal(stats.omitted,2);
 assert.deepEqual((await readdir(join(root,base))).sort(),[canonical,differing].map(p=>p.slice(base.length)).sort());
 assert.equal(await readFile(join(root,'sentinel.txt'),'utf8'),'root');
 assert.equal((await deduplicatePublishedAssets(root,{prune:true})).omitted,0);
});

test('reject unsafe output paths before removing anything',async t=>{
 const root=await fixture(t);
 const file=join(root,'assets','keep.webp');
 await writeFile(file,'safe');
 await assert.rejects(deduplicatePublishedAssets(join(root,'assets'),{prune:true}),/physical dist/);
 await assert.rejects(deduplicatePublishedAssets(root,{prune:true}),/without published documents/);
 await writeFile(join(root,'index.html'),'<main></main>');
 const outside=join(root,'..','outside');
 await mkdir(outside);
 await symlink(outside,join(root,'linked'),process.platform==='win32'?'junction':'dir');
 await assert.rejects(deduplicatePublishedAssets(root,{prune:true}),/symlink/);
 assert.equal(await readFile(file,'utf8'),'safe');
});
