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
} from '../dist/index.js';


// malformed-input (failure-tier) cases: prove the parser DEGRADES GRACEFULLY on
// junk input — never throws, never hangs, always returns a string. where an
// established no-match / passthrough behavior exists (verified against the built
// dist), we additionally assert the recognizable core of the malformed source
// survives into the output. escaping of html-significant chars is NOT asserted
// here (that fix is pending); we only assert the render path does not crash.
//
// mocha's default timeout is the hang guard for the absurdly-long-input case; do
// NOT raise it.

// a local malformed case (not a spec case — carries no parse-side `data`).
interface MalformedTest {
  descr: string;
  plugin: Plugin;
  mkdn: string;
  // recognizable substrings expected in the output where passthrough is established.
  passthrough?: string[];
}

let mockOpts: Partial<wikirefsExtension.WikiRefsOptions>;
let i: number = 0;

function runMalformed(contextMsg: string, tests: MalformedTest[]): void {
  context(contextMsg, () => {
    for(const test of tests) {
      const desc: string = `[${('00' + (++i)).slice(-3)}] ` + (test.descr || '');
      it(desc, () => {
        // test vars
        const plugin: Plugin = test.plugin;
        const mkdn: string = test.mkdn;
        // setup
        /* eslint-disable indent */
        const processor: Processor = unified().use(remarkParse)
                                              .use(remarkGfm)
                                              .use(plugin, defu({}, mockOpts))
                                              .use(remarkRehype)
                                              .use(rehypeStringify);
        /* eslint-enable indent */
        // go -- (a) processing does not throw
        let actlHtml: string = '';
        assert.doesNotThrow(() => { actlHtml = String(processor.processSync(mkdn)); });
        // (b) output stringifies to a string
        assert.strictEqual(typeof actlHtml, 'string');
        // (c) where passthrough is established, the malformed source's core survives
        if (test.passthrough) {
          for(const frag of test.passthrough) {
            assert.ok(
              actlHtml.includes(frag),
              `expected passthrough fragment ${JSON.stringify(frag)} in output, got:\n${actlHtml}`,
            );
          }
        }
      });
    }
  });
}

describe('remark-wikirefs: malformed', () => {

  beforeEach(() => {
    mockOpts = makeMockOptsForRenderOnly();
  });

  runMalformed('degrades gracefully on malformed input', [
    // 1
    {
      descr: 'wikilink; unclosed; no crash; passthrough',
      plugin: remarkWikiLinks,
      mkdn: 'left open [[wikilink\n',
      passthrough: ['left open [[wikilink'],
    },
    // 2
    {
      descr: 'wikilink; empty; no crash',
      plugin: remarkWikiLinks,
      mkdn: 'an empty [[]] link\n',
      passthrough: ['an empty [[]] link'],
    },
    // 3
    {
      descr: 'wikilink; nested; no crash',
      plugin: remarkWikiLinks,
      mkdn: 'nested [[a[[b]]]] link\n',
      // outer brackets + surrounding prose survive; exact inner wrapping not asserted.
      passthrough: ['nested', 'link'],
    },
    // 4
    {
      descr: 'wikilink; absurdly long target; no crash; completes',
      plugin: remarkWikiLinks,
      // mild ReDoS smoke -- must complete within mocha's default timeout.
      mkdn: '[[' + 'a'.repeat(10000) + ']]\n',
    },
    // 5
    {
      descr: 'wikiattr; type no value; no crash',
      plugin: remarkWikiAttrs as unknown as Plugin,
      mkdn: ':attrtype::\n',
      passthrough: [':attrtype::'],
    },
    // 6
    {
      descr: 'wikiattr; unclosed list; no crash',
      plugin: remarkWikiAttrs as unknown as Plugin,
      mkdn: ':attrtype::[[\n',
      passthrough: [':attrtype::[['],
    },
    // 7
    {
      descr: 'target; html-significant chars; no crash; escaping not asserted',
      plugin: remarkWikiLinks,
      // escaping deliberately NOT asserted -- only that the render path survives.
      mkdn: '[[<script>alert(1)</script>]]\n',
    },
    // 8
    {
      descr: 'label; html-significant chars; no crash; escaping not asserted',
      plugin: remarkWikiLinks,
      mkdn: '[[fname|"quoted"<label>]]\n',
    },
    // 9
    {
      descr: 'mixed; interrupted syntax mid-document; no crash',
      plugin: remarkWikiLinks,
      mkdn: 'valid [[fname-a]] here\nleft open [[\n:bad::\ntrailing prose\n',
      // valid link resolves; the malformed remainder passes through untouched.
      passthrough: ['title a', 'left open [[', ':bad::', 'trailing prose'],
    },
  ]);

});
