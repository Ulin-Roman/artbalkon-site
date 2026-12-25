import {company} from '../../src/content.mjs';
import {esc} from '../../src/components.mjs';

export function redirectPage({path, target, label}, base) {
  const destination = base === '/' ? target : base + target.slice(1);
  const canonical = company.origin.replace(/\/$/, '') + target.split('#')[0];
  return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,follow"><title>Страница перенесена — ArtBalkon</title><link rel="canonical" href="'+esc(canonical)+'"><meta http-equiv="refresh" content="0;url='+esc(destination)+'"><script>const destination=new URL('+JSON.stringify(destination)+',location.href);destination.search=location.search;if(!destination.hash&&location.hash)destination.hash=location.hash;location.replace(destination.href);</script></head><body><h1>Страница перенесена</h1><p>'+esc(label)+'</p><p><a href="'+esc(destination)+'">Перейти к актуальной странице</a></p></body></html>';
}

export function apacheRules(aliases, base) {
 const permanentRedirects = [...aliases];
 const escapePattern=value=>value.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&');
 // The crawler recorded these two malformed paths. Keep unrelated 404s intact.
 for(const path of ['/uteplenie-balkonov/','/otdelka-balkonov/']){
  permanentRedirects.push({path:path+'preload',target:path});
 }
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
<IfModule mod_deflate.c>
 AddOutputFilterByType DEFLATE text/html text/plain text/css application/javascript text/javascript application/json application/xml text/xml image/svg+xml
</IfModule>
<IfModule mod_headers.c>
 <FilesMatch "\\.(?:html|json|xml|txt)$">
  Header set Cache-Control "no-cache"
 </FilesMatch>
 <FilesMatch "^(?:styles\\.css|app\\.js|gift-3d\\.js|calculator-scene\\.js)$">
  Header set Cache-Control "public, max-age=31536000, immutable"
 </FilesMatch>
 <FilesMatch "\\.(?:webp|jpg|jpeg|png|svg|ico|woff2|mp4)$">
  Header set Cache-Control "public, max-age=604800"
 </FilesMatch>
 # Only filenames versioned by their content can be immutable across releases.
 <FilesMatch "^(?:ab-[a-f0-9]{16}-[0-9]+\\.webp|(?:styles|sections)-[a-f0-9]{12}\\.css|preview-(?:home|form)-[A-Z0-9]+\\.(?:css|js))$">
  Header set Cache-Control "public, max-age=31536000, immutable"
 </FilesMatch>
</IfModule>
`;
 return normalizationRules+'\n'+performanceRules+'\n# Fallback for hosts without mod_rewrite.\n<IfModule !mod_rewrite.c>\n'+rules.join('\n')+'\n</IfModule>\n';
}
