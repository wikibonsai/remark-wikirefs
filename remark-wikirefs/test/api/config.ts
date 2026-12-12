import assert from 'node:assert/strict';
import { defu } from 'defu';
import { Processor, unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';

import type * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';
import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';
import type { TestFileData } from '@wikibonsai/wikirefs-spec';
import { fileDataMap } from '@wikibonsai/wikirefs-spec';

import { remarkWikiRefs } from '../../dist/index.js';


// shared config-suite harness (mirrors marked/markdown-it's config.* tests, adapted to the
// remark pipeline). the FULL html — including the attrbox — is produced at the remark/rehype
// level (micromark alone emits no attrbox), so config effects are asserted here at the top
// remark-wikirefs package. resolvers are FILENAME-first (unlike markdown-it's env-first), and
// remark has NO addAttr/addLink/addEmbed metadata hooks, so there is no config.metadata suite.

export interface ConfigCase {
  descr: string;
  reason?: string;                    // assert message — surfaced on mismatch
  opts: Partial<wikirefsExtension.WikiRefsOptions>;     // layered over the base resolver via defu
  mkdn: string;                       // markdown input
  html: string;                       // expected html (compared newline-insensitively)
}

/**
 * build a fresh unified pipeline with `opts` over a recursive embed-content resolver (which
 * transcludes fixture bodies from wikirefs-spec's fileDataMap, with cycle detection), render
 * `mkdn`, and return the html normalized the SAME way the existing config suite compares:
 * strip newlines + drop empty <div>s (rehype emits an empty content div for a body-less embed)
 */
export function render(opts: Partial<wikirefsExtension.WikiRefsOptions>): (mkdn: string) => string {
  let cycleStack: string[];
  let processor: Processor;
  // eslint-disable-next-line prefer-const -- forward-referenced by the embed resolver closure below
  processor = unified().use(remarkParse).use(remarkGfm)
    .use(remarkWikiRefs, defu(opts, {
      resolveEmbedContent: (_env: unknown, filename: string, hText?: string | undefined): any => {
        if (wikirefs.isMedia(filename)) { return; }
        if (!cycleStack) {
          cycleStack = [];
        } else if (cycleStack.includes(filename)) {
          cycleStack = [];
          return { type: 'text', value: 'cycle detected' };
        }
        const fakeFile: TestFileData | undefined = fileDataMap.find(
          (f: TestFileData) => f.filename === filename,
        );
        const content: string | undefined = fakeFile ? fakeFile.content : undefined;
        const toUse: string | undefined = (hText != null && hText !== '')
                                        ? (content !== undefined
                                          ? twine.getHeaderSection(hText, content)
                                          : undefined)
                                        : content;
        cycleStack.push(filename);
        let mdastContent: any;
        if (toUse === undefined) { mdastContent = undefined; }
        else if (toUse.length === 0) { mdastContent = ''; }
        else { mdastContent = processor.parse(toUse); }
        cycleStack = [];
        return mdastContent;
      },
    }))
    .use(remarkRehype).use(rehypeStringify);
  return (mkdn: string): string => String(processor.processSync(mkdn))
    .replace(/\n/g, '')
    .replace(/<div[^>]*>\s*<\/div>/g, '');
}

/**
 * table-driven exact-html runner: fresh pipeline per case, render, assert FULL html
 * (newline-insensitive). `reason` surfaces on mismatch
 */
export function run(contextMsg: string, tests: ConfigCase[]): void {
  context(contextMsg, () => {

    let i: number = 0;
    for (const test of tests) {
      const desc: string = `[${('00' + (++i)).slice(-3)}] ` + (test.descr || '');
      it(desc, () => {
        const actlHtml: string = render(test.opts)(test.mkdn);
        assert.strictEqual(actlHtml, test.html.replace(/\n/g, ''), test.reason);
      });
    }

  });
}
