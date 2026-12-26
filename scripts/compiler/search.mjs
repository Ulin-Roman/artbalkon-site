import {company, integrations} from '../../src/content.mjs';
import {esc} from '../../src/components.mjs';
import {readFile} from 'node:fs/promises';
import {renderDirectFeed} from '../direct-feed.mjs';
import {allowed} from '../../src/lead-options.mjs';
import {apacheRules, redirectPage} from './redirects.mjs';

export function socialImage(html, path) {
  const image = html.match(/<meta property="og:image" content="([^"]+)">/)?.[1];
  if (!image?.startsWith(company.origin + '/assets/')) throw Error('Missing local preview on ' + path);
  const src = image.slice(company.origin.length);
  const photo = html.match(/<img\b[^>]*>/g)?.find(img => img.includes(' src="' + src + '"'));
  const alt = photo?.match(/\salt="([^"]+)"/)?.[1];
  if (!alt) throw Error('Missing matching preview image on ' + path + ': ' + src);
  // Copy the alt of the final, visible image. Undo exactly one pass of esc().
  const entities = {'&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'"};
  const caption = alt.replace(/&(?:amp|lt|gt|quot|#39);/g, entity => entities[entity]);
  html = html.replace(/(<script type="application\/ld\+json">)([^<]*)(<\/script>)/, (tag, start, json, end) => {
    const data = JSON.parse(json);
    const page = data['@graph']?.find(node => node['@type'] === 'WebPage');
    const publisher = data['@graph']?.find(node => node['@type'] === 'WebSite')?.publisher;
    if (!publisher || page?.primaryImageOfPage?.url !== image) throw Error('Schema image mismatch: ' + path);
    page.publisher = publisher;
    Object.assign(page.primaryImageOfPage, {
      '@id': page.url + '#primaryimage', contentUrl: image, inLanguage: page.inLanguage, caption,
    });
    return start + JSON.stringify(data).replace(/</g, '\\u003c') + end;
  });
  return {
    image,
    html: html.replace(/<meta property="og:image:alt" content="[^"]*">/, () =>
      '<meta property="og:image:alt" content="' + alt + '"><meta name="twitter:image:alt" content="' + alt + '">'),
  };
}

function siteMap(records) {
  const rows = records.map(({path, image}) => {
    if (!image) throw Error('Missing sitemap image: ' + path);
    return '<url><loc>' + esc(company.origin + path) + '</loc><image:image><image:loc>' +
      esc(image) + '</image:loc></image:image></url>';
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    rows.join('\n') + '\n</urlset>\n';
}

export async function publishServices({write}, target, aliases, records) {
  const {base, staticOnly, mailForms, feedDate} = target;
  for (const route of aliases) {
    await write(route.path.slice(1) + 'index.html', redirectPage(route, base));
  }
  if (!staticOnly) {
    await write('.htaccess', apacheRules(aliases, base));
    await write('sitemap.xml', siteMap(records));
  }
  if (mailForms) {
    for (const entry of ['leads.php', 'mail-lib.php']) {
      await write('api/' + entry, await readFile('server/' + entry));
    }
    await write('api/lead-options.json', JSON.stringify(allowed));
  }
  const leadEndpoint = mailForms ? '/api/leads.php' : staticOnly ? null : integrations.leadEndpoint;
  await write('site-config.json', JSON.stringify({...integrations, basePath: base, leadEndpoint}));
  const robots = [
    'User-agent: *', 'Allow: ' + base, 'Disallow: ' + base + 'api/',
    'Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&utm_id&yclid&ysclid&gclid&gbraid&wbraid',
  ];
  if (!staticOnly) robots.push('Sitemap: ' + company.origin + '/sitemap.xml');
  await write('robots.txt', robots.join('\n') + '\n');
  await write('yandex-direct.xml', await renderDirectFeed({now: feedDate}));
}
