// Babel ESM loader for mocha: transpiles each `.ts` file with @babel/preset-typescript
// wrapped in babel-plugin-istanbul, so nyc (instrument: false) only collects the counts.
// The `resolve` hook maps extensionless relative imports to `.ts` / `/index.ts` files.

import { readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve as pathResolve } from 'node:path';
import { transformAsync } from '@babel/core';

const TS_EXT = /\.ts$/;

// resolve

// Suffixes tried for an extensionless relative specifier, in node's order
// (mirrors node's `--experimental-specifier-resolution=node`): `.ts`/`.js`,
// then a directory index. The bare path is checked first in `resolve` (only
// when it is an existing file); a bare directory falls through to its index.
const candidatesFor = (base) => [
  `${base}.ts`,
  `${base}.js`,
  `${base}/index.ts`,
  `${base}/index.js`,
];

const isFile = (p) => existsSync(p) && statSync(p).isFile();

export async function resolve(specifier, context, nextResolve) {
  // only massage relative specifiers that lack a resolvable extension; bare
  // specifiers (node_modules, portals) go straight to the default resolver.
  if (specifier.startsWith('.') && !/\.(ts|js|mjs|cjs|json)$/.test(specifier)) {
    const parentPath = context.parentURL ? fileURLToPath(context.parentURL) : process.cwd();
    const absBase = pathResolve(dirname(parentPath), specifier);
    if (isFile(absBase)) {
      return { url: pathToFileURL(absBase).href, shortCircuit: true };
    }
    for (const candidate of candidatesFor(absBase)) {
      if (isFile(candidate)) {
        return { url: pathToFileURL(candidate).href, shortCircuit: true };
      }
    }
  }
  // Some specs import the package's own PUBLIC API through its built bundle
  // (`../dist/index.js`) rather than the source (`../src`). Babel only
  // instruments files it transpiles as `.ts`, so a dist import would leave the
  // library code uncounted (0 funcs). Redirect the self `dist/index.js` entry
  // to `src/index.ts` so istanbul measures the real source. (Guarded to the
  // package's own `dist/index.js` whose `src/index.ts` sibling exists; third
  // party `dist` paths are untouched.)
  if (specifier.startsWith('.') && /(^|\/)dist\/index\.js$/.test(specifier)) {
    const parentPath = context.parentURL ? fileURLToPath(context.parentURL) : process.cwd();
    const absDist = pathResolve(dirname(parentPath), specifier);
    const absSrc = absDist.replace(/dist\/index\.js$/, 'src/index.ts');
    if (isFile(absSrc)) {
      return { url: pathToFileURL(absSrc).href, shortCircuit: true };
    }
  }
  // NodeNext-style relative imports carry a `.js` extension that points at `.ts` source:
  // a real `.js` on disk (built `dist`) wins; otherwise fall back to the `.ts` sibling.
  if (specifier.startsWith('.') && specifier.endsWith('.js')) {
    const parentPath = context.parentURL ? fileURLToPath(context.parentURL) : process.cwd();
    const absJs = pathResolve(dirname(parentPath), specifier);
    if (!isFile(absJs)) {
      const absTs = absJs.replace(/\.js$/, '.ts');
      if (isFile(absTs)) {
        return { url: pathToFileURL(absTs).href, shortCircuit: true };
      }
    }
  }
  return nextResolve(specifier, context);
}

// load

export async function load(url, context, nextLoad) {
  if (TS_EXT.test(url)) {
    const filename = fileURLToPath(url);
    const rawSource = await readFile(filename, 'utf8');
    const result = await transformAsync(rawSource, {
      filename,
      sourceMaps: 'inline',
      babelrc: false,
      configFile: false,
      presets: ['@babel/preset-typescript'],
      plugins: ['babel-plugin-istanbul'],
    });
    return { format: 'module', source: result.code, shortCircuit: true };
  }
  return nextLoad(url, context);
}
