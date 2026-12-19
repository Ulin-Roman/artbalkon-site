import {transform} from 'esbuild';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';
// Remove an earlier value only if a later rule in the same scope always
// overrides it. Leave fallbacks for newer units, functions and prefixed
// values intact. Never reorder rules or cross layers, keyframes or @supports.
function pruneOverrides(root){
 const rules=[];
 root.walkRules(rule=>{
  const parent=rule.parent;
  if(parent!==root&&!(parent.parent===root&&parent.type==='atrule'&&parent.name==='media'))return;
  if(rule.nodes.some(n=>n.type!=='decl'&&n.type!=='comment'))return;
  rules.push(rule);
 });
 const covered=new Set();
 const lengthProp=/^(?:(?:min-|max-)?(?:width|height)|top|left|bottom|right|font-size|letter-spacing|(?:column-|row-)?gap|border-radius|(?:padding|margin)(?:-(?:top|right|bottom|left|block|inline))?)$/;
 const length=/^(?:0|(?:\d*\.)?\d+(?:px|em|rem|vw|vh))$/;
 for(const rule of rules.reverse()){
  const media=rule.parent===root?null:rule.parent.params;
  const keys=[];
  for(const decl of [...rule.nodes]){
   if(decl.type!=='decl')continue;
   const key=JSON.stringify([media,rule.selector,decl.prop,!!decl.important]);
   if(covered.has(key)){decl.remove();continue;}
   if(lengthProp.test(decl.prop)&&decl.value.split(/\s+/).every(v=>length.test(v)))keys.push(key);
   else if(/^(color|background|background-color|border-color)$/.test(decl.prop)&&/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(decl.value))keys.push(key);
  }
  for(const k of keys)covered.add(k);
  if(!rule.nodes.some(n=>n.type==='decl'))rule.remove();
 }
}
export async function optimizeCss(css, sourceText){
 const words=new Set(sourceText.match(/[A-Za-z_][A-Za-z0-9_-]*/g)||[]),root=postcss.parse(css),removed=[];
 root.walkRules(rule=>{
  const ast=selectorParser().astSync(rule.selector);
  for(const selector of [...ast.nodes]){
   let unused=false;selector.walkClasses(node=>{let parent=node.parent;while(parent){if(parent.type==='pseudo')return;parent=parent.parent;}if(!words.has(node.value))unused=true;});
   if(unused){removed.push(selector.toString());selector.remove();}
  }
  if(!ast.nodes.length)rule.remove();else rule.selector=ast.toString();
 });
 pruneOverrides(root);
 const {code}=await transform(root.toString(),{loader:'css',minify:true,target:['chrome100','firefox100','safari15.4']});
 return {code,removed};
}

// Deferred slides keep a valid placeholder in src; optimize their actual image.
export function imageSource(tag){return tag.match(/\sdata-src="([^"]+)"/)?.[1]||tag.match(/\ssrc="([^"]+)"/)?.[1];}
