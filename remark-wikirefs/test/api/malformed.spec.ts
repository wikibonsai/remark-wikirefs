import assert from 'node:assert/strict';
import { defu } from 'defu';
import { Plugin, Processor, unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';

import type * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';
import { makeMockOptsForRenderOnly } from '@wikibonsai/wikirefs-spec';

import {
  remarkWikiAttrs,
  remarkWikiLinks,
} from '../../dist/index.js';


// malformed-input (failure-tier) cases: prove the parser DEGRADES GRACEFULLY on
// junk input — never throws, never hangs, always returns a string. where an
// established no-match / passthrough behavior exists (verified against the built
// dist), we additionally assert the recognizable core of the malformed source
// survives into the output. escaping of html-significant chars is NOT asserted
// here (that fix is pending); we only assert the render path does not crash.
//
// mocha's default timeout is the hang guard for the absurdly-long-input case; do
// NOT raise it.

/** a local malformed case (not a spec case — carries no parse-side `data`) */
interface MalformedCase {
  plugin: Plugin;
  mkdn: string;
  /** recognizable substrings expected in the output where passthrough is established */
  passthrough: string[];
}

let mockOpts: Partial<wikirefsExtension.WikiRefsOptions>;

const testMalformed = (params: MalformedCase) => (): void => {
  // test vars
  const plugin: Plugin = params.plugin;
  const mkdn: string = params.mkdn;
  // setup
  /* eslint-disable @stylistic/indent */
  const processor: Processor = unified().use(remarkParse)
    .use(remarkGfm)
    .use(plugin, defu({}, mockOpts))
    .use(remarkRehype)
    .use(rehypeStringify);
  /* eslint-enable @stylistic/indent */
  // go -- (a) processing does not throw
  let actlHtml: string = '';
  assert.doesNotThrow(() => { actlHtml = String(processor.processSync(mkdn)); });
  // (b) output stringifies to a string
  assert.strictEqual(typeof actlHtml, 'string');
  // (c) where passthrough is established, the malformed source's core survives
  for(const frag of params.passthrough) {
    assert.ok(
      actlHtml.includes(frag),
      `expected passthrough fragment ${JSON.stringify(frag)} in output, got:\n${actlHtml}`,
    );
  }
};

describe('remark-wikirefs: malformed', () => {

  beforeEach(() => {
    mockOpts = makeMockOptsForRenderOnly();
  });

  context('degrades gracefully on malformed input', () => {

    // 1
    it('wikilink; unclosed; no crash; passthrough', testMalformed({
      plugin: remarkWikiLinks,
      mkdn: 'left open [[wikilink\n',
      passthrough: ['left open [[wikilink'],
    }));

    // 2
    it('wikilink; empty; no crash', testMalformed({
      plugin: remarkWikiLinks,
      mkdn: 'an empty [[]] link\n',
      passthrough: ['an empty [[]] link'],
    }));

    // 3
    it('wikilink; nested; no crash', testMalformed({
      plugin: remarkWikiLinks,
      mkdn: 'nested [[a[[b]]]] link\n',
      // outer brackets + surrounding prose survive; exact inner wrapping not asserted.
      passthrough: ['nested', 'link'],
    }));

    // 4
    it('wikilink; absurdly long target; no crash; completes', testMalformed({
      plugin: remarkWikiLinks,
      // mild ReDoS smoke -- must complete within mocha's default timeout.
      mkdn: '[[' + 'a'.repeat(10000) + ']]\n',
      passthrough: [],
    }));

    // 5
    it('wikiattr; type no value; no crash', testMalformed({
      plugin: remarkWikiAttrs as unknown as Plugin,
      mkdn: ':attrtype::\n',
      passthrough: [':attrtype::'],
    }));

    // 6
    it('wikiattr; unclosed list; no crash', testMalformed({
      plugin: remarkWikiAttrs as unknown as Plugin,
      mkdn: ':attrtype::[[\n',
      passthrough: [':attrtype::[['],
    }));

    // 7
    it('target; html-significant chars; no crash', testMalformed({
      plugin: remarkWikiLinks,
      // escaping deliberately NOT asserted -- only that the render path survives.
      mkdn: '[[<script>alert(1)</script>]]\n',
      passthrough: [],
    }));

    // 8
    it('label; html-significant chars; no crash', testMalformed({
      plugin: remarkWikiLinks,
      mkdn: '[[fname|"quoted"<label>]]\n',
      passthrough: [],
    }));

    // 9
    it('mixed; interrupted syntax mid-document; no crash', testMalformed({
      plugin: remarkWikiLinks,
      mkdn: 'valid [[fname-a]] here\n'
          + 'left open [[\n'
          + ':bad::\n'
          + 'trailing prose\n',
      // valid link resolves; the malformed remainder passes through untouched.
      passthrough: ['title a', 'left open [[', ':bad::', 'trailing prose'],
    }));

  });

});
