import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {basename, resolve} from 'node:path';
import {build} from 'esbuild';
import {optimizeCss} from '../optimize.mjs';
import {splitSections} from '../delivery.mjs';

const targets = ['chrome100', 'firefox100', 'safari15.4'];
const defaults = {bundle: true, minify: true, target: targets, write: false, legalComments: 'none'};
const text = path => readFile(path, 'utf8');
export const fingerprint = (...values) => {
  const sha = createHash('sha256');
  for (const value of values) sha.update(value);
  return sha.digest('hex').slice(0, 12);
};

export async function bundle({assets, write, root}) {
  await assets(new Set([
    'styles.css', 'styles-extra.css', 'app.js', 'calculator-estimate.mjs',
    'glazing-prices.mjs', 'calculator-scene-loader.mjs', 'calculator-scene.mjs',
    'retention-popup.mjs', 'media-lifecycle.mjs', 'phone-mask.mjs', 'promotion-month.mjs',
  ]));
  const [source, lockfile, gift, scene] = await Promise.all([
    'public/app.js', 'package-lock.json', 'src/gift-3d.mjs', 'public/calculator-scene.mjs',
  ].map(text));
  const contents = source.replace("'gift-3d.js'", "'gift-3d.js?v=" + fingerprint(gift, lockfile) + "'")
    .replace("'calculator-scene.js'", "'calculator-scene.js?v=" + fingerprint(scene, lockfile) + "'");
  const [app, giftModule, sceneModule, preview] = await Promise.all([
    build({...defaults, stdin: {contents, resolveDir: resolve('public'), sourcefile: 'app.js', loader: 'js'}, format: 'iife'}),
    build({...defaults, entryPoints: ['src/gift-3d.mjs'], target: ['es2020'], format: 'esm', legalComments: 'eof'}),
    build({...defaults, entryPoints: ['public/calculator-scene.mjs'], format: 'esm'}),
    build({...defaults, entryPoints: ['src/preview-home.css', 'src/preview-form.js'],
      outdir: root, entryNames: '[name]-[hash]', format: 'iife'}),
  ]);
  const appCode = app.outputFiles[0].text;
  const tags = [];
  const dynamic = [source, appCode];
  for (const file of preview.outputFiles) {
    const name = basename(file.path);
    await write(name, file.contents);
    if (name.endsWith('.css')) tags.push('<link rel="stylesheet" href="/' + name + '">');
    else {
      tags.push('<script src="/' + name + '" defer></script>');
      dynamic.push(file.text);
    }
  }
  for (const [file, name] of [[sceneModule, 'calculator-scene.js'], [giftModule, 'gift-3d.js']]) {
    const output = file.outputFiles[0];
    dynamic.push(output.text);
    await write(name, output.contents);
  }
  await write('app.js', appCode);
  await write('.nojekyll', '');
  return {tags: tags.join(''), dynamic, appVersion: fingerprint(appCode)};
}

export async function styles({write}, base, documents, dynamic) {
  const source = [...documents.map(item => item.html), ...dynamic].join('\n');
  const sheets = await Promise.all(['public/styles.css', 'public/styles-extra.css'].map(text));
  const {code} = await optimizeCss(sheets.join('\n'), source);
  const {core, sections} = splitSections(code);
  const rebase = css => base === '/' ? css : css.replace(/url\((['"]?)\/(?!\/)/g, 'url($1' + base);
  async function versioned(name, content) {
    const css = rebase(content);
    const file = name + '-' + fingerprint(css) + '.css';
    await write(file, css);
    return '/' + file;
  }
  await write('styles.css', rebase(code));
  const critical = await versioned('styles', core);
  const extra = await versioned('sections', sections);
  const preload = '<link rel="preload" as="style" href="' + extra +
    '" onload="this.onload=null;this.rel=\'stylesheet\'"><noscript><link rel="stylesheet" href="' + extra + '"></noscript>';
  return {
    version: fingerprint(code),
    attach(html, path) {
      // Discover the interactive stylesheet before deferred sections, without changing cascade order.
      const sheet = html.match(/<link rel="stylesheet" href="(\/preview-home-[\w-]+\.css)">/)?.[1];
      const hint = sheet ? '<link rel="preload" as="style" href="' + sheet + '">' : '';
      const result = html.replace(/<link\b[^>]*href="\/styles\.css\?v=[^"]+"[^>]*>/,
        tag => tag.replace(/\/styles\.css\?v=[^"]+/, critical) + hint + preload);
      if (!result.includes(extra)) throw Error('Missing styles for ' + path);
      return result;
    },
  };
}
