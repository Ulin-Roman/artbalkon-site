import {company, services, serviceSeo} from '../../src/content.mjs';
import {shellWithQuiz, previewHome, servicePageWithSeo, serviceHeroAsset} from '../../src/components.mjs';
import {showHeroPrices} from '../../src/landing-pages.mjs';
import {documents, redirects} from '../../src/routes.mjs';

const quoteOnly = new Set([
  'osteklenie-balkonov', 'uteplenie-balkonov', 'holodnoe-osteklenie',
  'teploe-osteklenie', 'panoramnoe-osteklenie',
]);

function metadata(service) {
  const {slug} = service;
  const seo = serviceSeo[slug];
  const title = seo?.metaTitle || service.h1 + ' — цены и замер | ArtBalkon';
  const picture = serviceHeroAsset(service);
  return {
    title: !showHeroPrices && quoteOnly.has(slug)
      ? title.replace(/ — цена(?: за м²)?(?= \| ArtBalkon$)/, '') : title,
    description: seo?.metaDescription || service.offer,
    image: '/assets/' + picture + (/\.[a-z0-9]+$/i.test(picture) ? '' : '.webp'),
  };
}

export function validateRoutes(pages, aliases) {
  const known = new Set();
  function claim(path) {
    if (known.has(path) || !/^\/(?:[a-z0-9-]+\/)*$/.test(path) && path !== '/404.html') {
      throw Error('Invalid or duplicate route: ' + path);
    }
    known.add(path);
  }
  for (const {path} of pages) claim(path);
  if (!known.has('/')) throw Error('Missing home page');
  const canonical = new Set(known);
  for (const {path, target} of aliases) {
    claim(path);
    if (typeof target !== 'string' || !/^\/(?:[a-z0-9-]+\/)*(?:#[\w-]+)?$/.test(target) ||
        !canonical.has(target.split('#')[0])) {
      throw Error('Redirect must have a direct local destination: ' + target);
    }
  }
}

export async function plan(tags) {
  const pages = [];
  function add(path, body, meta) {
    let html = shellWithQuiz(body, {path, ...meta});
    const interactive = body.includes('id="ab-quick"');
    // Bind calculators and forms before the third-party call tracking library.
    if (interactive) {
      const tracker = '<script src="https://cdn.callibri.ru/callibri.js"';
      const anchor = html.includes(tracker) ? tracker : '</head>';
      html = html.replace(anchor, () => tags + anchor);
    }
    const file = path.endsWith('/') ? path.slice(1) + 'index.html' : path.slice(1);
    pages.push({path, file, html, interactive, indexed: !meta.noindex});
  }
  const home = previewHome();
  add('/', home, {
    description: serviceSeo['balkon-pod-klyuch'].metaDescription,
    image: '/assets/owner-projects/balcony-office-after.webp',
  });
  const retired = new Set(redirects.map(item => item.path));
  for (const service of services) {
    const path = '/' + service.slug + '/';
    if (!retired.has(path)) add(path, servicePageWithSeo(service, {preview: true}), metadata(service));
  }
  await documents(add, company);
  validateRoutes(pages, redirects);
  return {home, pages, redirects};
}
