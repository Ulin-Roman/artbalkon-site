import {resolve} from 'node:path';
import {company} from '../src/content.mjs';
import {readBuildTarget} from './build-target.mjs';
import {deduplicatePublishedAssets} from './deduplicate-assets.mjs';
import {publishTree} from './compiler/output.mjs';
import {bundle, styles} from './compiler/assets.mjs';
import {plan} from './compiler/routes.mjs';
import {createImages} from './compiler/images.mjs';
import {socialImage, publishServices} from './compiler/search.mjs';

if (resolve('.') !== resolve(import.meta.dirname, '..')) throw Error('Run the build from the project root.');
const target = readBuildTarget(company.origin);

function forTarget(html) {
  const {base, staticOnly} = target;
  if (staticOnly) {
    html = html.replace(/(<meta name="robots" content=")[^"]+("\s*\/>|">)/, '$1noindex,follow$2');
  }
  if (base === '/') return html;
  return html.replace(/((?:href|src|poster|data-src|data-poster|data-mobile-src|data-mobile-poster)=")\/(?!\/)/g, '$1' + base)
    .replace(/\b((?:data-)?srcset)="([^"]+)"/g, (_, attr, value) =>
      attr + '="' + value.replace(/(^|,\s*)\/(?!\/)/g, '$1' + base) + '"');
}

async function compile(output) {
  const {tags, dynamic, appVersion} = await bundle(output);
  const {home, pages, redirects} = await plan(tags);
  const css = await styles(output, target.base, pages, dynamic);
  const optimize = await createImages(output.root, home, appVersion, css.version);
  const indexed = [];
  for (const page of pages) {
    // POST also protects contacts when scripts fail to initialise.
    const markup = page.html.replace(/<form\b(?=[^>]*\bdata-lead-form=)(?![^>]*\smethod=)/g, '<form method="post"');
    const template = page.interactive ? css.attach(markup, page.path) : markup;
    let html = optimize(template, page.path, page.interactive);
    if (page.indexed) {
      const result = socialImage(html, page.path);
      indexed.push({path: page.path, image: result.image});
      html = result.html;
    }
    await output.write(page.file, forTarget(html));
  }
  await publishServices(output, target, redirects, indexed);
  const {aliases, omitted} = await deduplicatePublishedAssets(output.root, {prune: true});
  return {pages: pages.length, indexed: indexed.length, redirects: redirects.length, aliases, omitted};
}

const release = await publishTree(compile);
console.log('ArtBalkon build:', release);
