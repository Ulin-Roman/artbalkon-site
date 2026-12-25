import {cp, lstat, mkdir, mkdtemp, realpath, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, resolve, sep} from 'node:path';

async function existingDirectory(folder) {
  try {
    const stat = await lstat(folder);
    if (!stat.isDirectory() || stat.isSymbolicLink() || await realpath(folder) !== folder) {
      throw Error('Expected physical output directory: ' + folder);
    }
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

// A build never writes over the last good release in place. All compiler
// operations use an isolated dist directory on the same filesystem.
export async function publishTree(compile) {
  const parent = resolve('work');
  const current = resolve('dist');
  await mkdir(parent, {recursive: true});
  await existingDirectory(parent);
  const job = await mkdtemp(resolve(parent, 'build-'));
  const root = resolve(job, 'dist');
  const previous = resolve(job, 'previous');
  const names = new Set();
  let retain = false;
  function target(name) {
    if (!/^[\w.-]+(?:\/[\w.-]+)*$/.test(name) ||
        name.split('/').some(part => part === '.' || part === '..')) throw Error('Invalid output name ' + name);
    const file = resolve(root, name);
    if (!file.startsWith(root + sep)) throw Error('Invalid output path ' + name);
    if (names.has(name)) throw Error('Already generated ' + name);
    names.add(name);
    return file;
  }
  async function write(name, data) {
    const file = target(name);
    await mkdir(dirname(file), {recursive: true});
    await writeFile(file, data, {flag: 'wx'});
  }
  async function assets(exclude) {
    const src = resolve('public');
    await cp(src, root, {
      recursive: true,
      force: false,
      errorOnExist: true,
      async filter(file) {
        if (exclude.has(file.slice(src.length + 1))) return false;
        if ((await lstat(file)).isSymbolicLink()) throw Error('Linked asset: ' + file);
        return true;
      },
    });
  }
  try {
    const result = await compile({root, write, assets});
    const old = await existingDirectory(current);
    if (old) await rename(current, previous);
    try {
      await rename(root, current);
    } catch (error) {
      if (old) {
        // If another process took the path, leave the prior release intact.
        retain = true;
        await rename(previous, current);
        retain = false;
      }
      throw error;
    }
    return result;
  } finally {
    if (!retain && dirname(job) === parent && await existingDirectory(job)) {
      await rm(job, {recursive: true, force: true});
    }
  }
}
