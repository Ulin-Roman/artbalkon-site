import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, readdir, realpath, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {validateRoutes} from './compiler/routes.mjs';
import {publishTree} from './compiler/output.mjs';

const pages = [{path: '/'}, {path: '/service/'}, {path: '/404.html'}];
test('route ownership, direct local redirects and fragments', () => {
  validateRoutes(pages, [{path: '/old/', target: '/service/#work'}]);
  assert.throws(() => validateRoutes(pages.slice(1), []), /Missing home/);
  assert.throws(() => validateRoutes([...pages, pages[1]], []), /duplicate/);
  assert.throws(() => validateRoutes(pages, [{path: '/service/', target: '/'}]), /duplicate/);
  for (const target of ['https://outside.invalid/', '//outside.invalid/', '/old/', '/missing/', '/?x', '/#bad"']) {
    assert.throws(() => validateRoutes(pages, [{path: '/old/', target}]), /destination/);
  }
  assert.throws(() => validateRoutes(pages, [
    {path: '/old/', target: '/service/'}, {path: '/another/', target: '/old/'},
  ]), /destination/);
});

// node --test isolates this file in its own process. Every case gets a fresh project.
async function fixture(exercise) {
  const prior = process.cwd();
  const temp = await mkdtemp(join(await realpath(tmpdir()), 'ab-build-'));
  try {
    process.chdir(temp);
    await mkdir('dist');
    await writeFile('dist/index.html', 'previous');
    await mkdir('public');
    await writeFile('public/logo.svg', '<svg/>');
    await exercise(temp);
    assert.deepEqual(await readdir('work'), []);
  } finally {
    process.chdir(prior);
    await rm(temp, {recursive: true, force: true});
  }
}

test('only a complete build replaces the previous output', () => fixture(async () => {
  await assert.rejects(publishTree(async output => {
    await output.assets(new Set());
    await output.write('index.html', 'partial');
    throw Error('encoder stopped');
  }), /encoder stopped/);
  assert.deepEqual(await readdir('dist'), ['index.html']);
  assert.equal(await readFile('dist/index.html', 'utf8'), 'previous');
  const result = await publishTree(async output => {
    await output.assets(new Set());
    await output.write('index.html', 'next');
    await output.write('api/options.json', '[]');
    return 'ready';
  });
  assert.equal(result, 'ready');
  assert.equal(await readFile('dist/index.html', 'utf8'), 'next');
  assert.equal(await readFile('dist/logo.svg', 'utf8'), '<svg/>');
  assert.equal(await readFile('dist/api/options.json', 'utf8'), '[]');
}));

test('cannot overwrite a public file, generate twice or leave the output tree', () => fixture(async () => {
  for (const path of ['../test', '/absolute', 'x/../../file', 'dir\\wrong', 'x/./file']) {
    await assert.rejects(publishTree(({write}) => write(path, 'x')), /Invalid output/);
  }
  await assert.rejects(publishTree(async ({write}) => {
    await write('a.txt', 'x');
    await write('a.txt', 'y');
  }), /Already generated/);
  await assert.rejects(publishTree(async ({assets, write}) => {
    await assets(new Set());
    await write('logo.svg', 'overwrite');
  }), {code: 'EEXIST'});
  assert.equal(await readFile('dist/index.html', 'utf8'), 'previous');
}));

test('a linked asset directory cannot become a build destination', () => fixture(async temp => {
  await symlink(join(temp, 'dist'), 'public/link', process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(publishTree(({assets}) => assets(new Set())), /Linked asset/);
  assert.equal(await readFile('dist/index.html', 'utf8'), 'previous');
}));
