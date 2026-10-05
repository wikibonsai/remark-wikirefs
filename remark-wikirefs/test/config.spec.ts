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
import type { TestFileData, WikiRefTestCase } from '@wikibonsai/wikirefs-spec';
import { fileDataMap } from '@wikibonsai/wikirefs-spec';

import { remarkWikiRefs } from '../dist/index.js';


// setup

let mockOpts: Partial<wikirefsExtension.WikiRefsOptions>;
let i: number = 0;

function runMkdnToHtml(contextMsg: string, tests: WikiRefTestCase[]): void {
  context(contextMsg, () => {
    for(const test of tests) {
      const desc: string = `[${('00' + (++i)).slice(-3)}] ` + (test.descr || '');
      it(desc, () => {
        // test vars
        const mkdn: string = test.mkdn;
        const expdHtml: string = test.html;
        let cycleStack: string[];
        // setup
        /* eslint-disable indent */
        const processor: Processor = unified().use(remarkParse)
                                              .use(remarkGfm)
                                              .use(remarkWikiRefs, defu(test.opts, {
                                                ...mockOpts,
                                                resolveEmbedContent: (_env: unknown, filename: string, hText?: string | undefined): (string | any | undefined) => {
                                                  // markdown-only
                                                  if (wikirefs.isMedia(filename)) { return; }
                                                  // cycle detection
                                                  if (!cycleStack) {
                                                    cycleStack = [];
                                                  } else {
                                                    if (cycleStack.includes(filename)) {
                                                      // reset stack before leaving
                                                      cycleStack = [];
                                                      return { type: 'text', value: 'cycle detected'};
                                                    }
                                                  }
                                                  // get content
                                                  const fakeFile: TestFileData | undefined = fileDataMap.find((fileData: TestFileData) => fileData.filename === filename);
                                                  const content: string | undefined = fakeFile ? fakeFile.content : undefined;
                                                  const toUse: string | undefined = (hText != null && hText !== '')
                                                    ? (content !== undefined ? twine.getHeaderSection(content, hText) : undefined)
                                                    : content;
                                                  let mdastContent: any;
                                                  cycleStack.push(filename);
                                                  if (toUse === undefined) {
                                                    mdastContent = undefined;
                                                  } else if (toUse.length === 0) {
                                                    mdastContent = '';
                                                  } else {
                                                    mdastContent = processor.parse(toUse);
                                                  }
                                                  // reset stack before leaving
                                                  cycleStack = [];
                                                  return mdastContent;
                                                },
                                              }))
                                              .use(remarkRehype)
                                              .use(rehypeStringify);
        /* eslint-enable indent */
        // go
        const actlHtml: string = String(processor.processSync(mkdn));
        // assert
        assert.strictEqual(
          actlHtml.replace(/\n/g, '').replace(/<div[^>]*>\s*<\/div>/g, ''),
          expdHtml.replace(/\n/g, ''),
        );
      });
    }
  });
}


describe('configs', () => {

  beforeEach(() => {
    mockOpts = { resolveDocType: () => 'doctype' };
  });

  describe('doctypes', () => {

    runMkdnToHtml('\'doctype feature\'; \'resolveDocTypeSync\' populates doctype css class', [
      {
        descr: 'wikiattr; unprefixed',
        opts: mockOpts,
        mkdn: 'attrtype::[[fname-a]]\n',
        html: '<aside class="attrbox">\n'
            + '<dl>\n'
            + '<div class="attr-item">\n'
            + '<dt class="reftype__attrtype">attrtype</dt>\n'
            + '<dd><a class="attr wiki doctype__doctype" href="/fname-a" data-href="/fname-a">fname a</a></dd>\n'
            + '</div>\n'
            + '</dl>\n'
            + '</aside>\n',
      },
      {
        descr: 'wikiattr; prefixed',
        opts: mockOpts,
        mkdn: ':attrtype::[[fname-a]]\n',
        html: '<aside class="attrbox">\n'
            + '<dl>\n'
            + '<div class="attr-item">\n'
            + '<dt class="reftype__attrtype">attrtype</dt>\n'
            + '<dd><a class="attr wiki doctype__doctype" href="/fname-a" data-href="/fname-a">fname a</a></dd>\n'
            + '</div>\n'
            + '</dl>\n'
            + '</aside>\n',
      },
      {
        descr: 'wikilink; typed',
        opts: mockOpts,
        mkdn: ':linktype::[[fname-a]].',
        html: '<p><a class="wiki link type reftype__linktype doctype__doctype" href="/fname-a" data-href="/fname-a">fname a</a>.</p>',
      },
      {
        descr: 'wikilink; untyped',
        opts: mockOpts,
        mkdn: '[[fname-a]].',
        html: '<p><a class="wiki link doctype__doctype" href="/fname-a" data-href="/fname-a">fname a</a>.</p>',
      },
      // `![[x]].` = a mid-text embed (trailing `.`); the remark tree-transformer hoists
      // the block <article>/<figure> out of the paragraph, leaving the trailing `.` in a
      // sibling <p>.
      {
        descr: 'wikiembed; mkdn',
        opts: mockOpts,
        mkdn: '![[fname-a]].',
        html: '<article class="embed-wrapper"><div class="embed-title"><a class="wiki embed doctype__doctype" href="/fname-a" data-href="/fname-a">fname a</a></div><div class="embed-link"><a class="embed-link-icon" href="/fname-a" data-href="/fname-a"><i class="link-icon"></i></a></div><div class="embed-content">Error: Content not found for \'fname-a\'</div></article><p>.</p>',
      },
      {
        descr: 'wikiembed; no doctype for media; audio',
        opts: mockOpts,
        mkdn: '![[audio.mp3]].',
        html: '<figure class="embed-media" src="audio.mp3" alt="audio.mp3"><audio class="embed-audio" controls type="audio/mp3" src="/audio.mp3"></audio></figure><p>.</p>',
      },
      {
        descr: 'wikiembed; no doctype for media; img',
        opts: mockOpts,
        mkdn: '![[img.png]].',
        html: '<figure class="embed-media" src="img.png" alt="img.png"><img class="embed-image" src="/img.png" alt="img.png"></figure><p>.</p>',
      },
      {
        descr: 'wikiembed; no doctype for media; video',
        opts: mockOpts,
        mkdn: '![[video.mp4]].',
        html: '<figure class="embed-media" src="video.mp4" alt="video.mp4"><video class="embed-video" controls type="video/mp4" src="/video.mp4"></video></figure><p>.</p>',
      },
    ] as WikiRefTestCase[]);

  });

});
