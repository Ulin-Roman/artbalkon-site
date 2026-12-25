import {readFile,writeFile,readdir,realpath,rm} from 'node:fs/promises';
import {resolve,join,relative,sep,isAbsolute} from 'node:path';

// Source URLs and originals stay intact; only byte-identical published files share a URL.
const candidates=[
 ['assets/optimized/direct-feed/frantsuzskoe-osteklenie.jpg','assets/optimized/direct-feed/panoramnoe-osteklenie.jpg'],
 ['assets/responsive/7c11500c11e419a2-960.webp','assets/responsive/85b9c56512d40236-960.webp'],
 ['assets/responsive/7c11500c11e419a2-640.webp','assets/responsive/85b9c56512d40236-640.webp'],
 ['assets/responsive/7c11500c11e419a2-320.webp','assets/responsive/85b9c56512d40236-320.webp'],
 ['assets/responsive/00b5a84fa0d5e3b5-610.webp','assets/responsive/38fbf8a4ebec2903-610.webp'],
 ['assets/responsive/00b5a84fa0d5e3b5-320.webp','assets/responsive/38fbf8a4ebec2903-320.webp']
];
const escapePattern=value=>value.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&');

export async function deduplicatePublishedAssets(outputDirectory,{prune=false}={}){
 const root=await realpath(resolve(outputDirectory));
 if(prune&&(root!==resolve(outputDirectory)||!root.endsWith(sep+'dist')))throw Error('Only prune the physical dist directory.');
 const withinRoot=file=>{
  const absolute=resolve(file),local=relative(root,absolute);
  if(!local||isAbsolute(local)||local==='..'||local.startsWith('..'+sep)||resolve(root,local)!==absolute)throw Error('Asset rewrite must stay in the output directory: '+file);
  return absolute;
 };
 const actualFile=async file=>withinRoot(await realpath(withinRoot(file)));
 const aliases=[];
 for(const [duplicate,canonical] of candidates){
  try{
   const duplicateFile=await actualFile(join(root,duplicate)),canonicalFile=await actualFile(join(root,canonical));
   const [duplicateBytes,canonicalBytes]=await Promise.all([readFile(duplicateFile),readFile(canonicalFile)]);
   if(duplicateBytes.equals(canonicalBytes))aliases.push({duplicate,canonical,bytes:duplicateBytes.length});
  }catch(error){if(error.code!=='ENOENT')throw error;}
 }
 // Index once. Validate the entire output tree before the first write.
 const textFiles=[],assets=[],assetRoot=join(root,'assets')+sep;
 async function collect(directory){
  for(const entry of await readdir(directory,{withFileTypes:true})){
   const file=withinRoot(join(directory,entry.name));
   if(entry.isSymbolicLink())throw Error('Unexpected symlink in the build output: '+file);
   if(prune&&entry.isFile()&&file.startsWith(assetRoot))assets.push(file);
   if(entry.isDirectory())await collect(await actualFile(file));
   else if(/\.(?:html|css|js|json|xml|txt|svg)$/.test(entry.name))textFiles.push(await actualFile(file));
  }
 }
 await collect(root);
 const references=[];
 let rewrittenFiles=0;
 for(const file of textFiles){
  const source=await readFile(file,'utf8');
  let result=source;
  for(const {duplicate,canonical} of aliases){
   const pattern=new RegExp('(^|[^A-Za-z0-9_.-])'+escapePattern(duplicate)+'(?=$|[\\s\"\'<>),?&#\\]])','g');
   result=result.replace(pattern,(_,prefix)=>prefix+canonical);
  }
  if(result!==source){await writeFile(file,result);rewrittenFiles++;}
  if(prune)references.push(result);
 }
 const stats={aliases:aliases.length,duplicateBytes:aliases.reduce((total,alias)=>total+alias.bytes,0),rewrittenFiles};
 if(!prune)return stats;
 if(!references.length)throw Error('Refusing to prune assets without published documents.');
 const referenceText=references.join('\n').replaceAll('\\','/');
 let omitted=0;
 for(const file of assets){
  const asset=relative(root,file).split(sep).join('/');
  if(!referenceText.includes(asset)){await rm(file);omitted++;}
 }
 return {...stats,omitted};
}
