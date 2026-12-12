import assert from 'node:assert/strict';
import { defu } from 'defu';
import { Plugin, Processor, unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';

import type * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';
import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';
import type { TestFileData } from '@wikibonsai/wikirefs-spec';
import { fileDataMap, makeMockOptsForRenderOnly } from '@wikibonsai/wikirefs-spec';

import {
  remarkWikiAttrs,
  remarkWikiLinks,
  remarkWikiEmbeds,
} from '../../dist/index.js';


// setup

/**
 * render-side fields only — these are local API cases, not spec cases, so the
 * spec's parse-side `data` (required on WikiRefTestCase) doesn't apply
 */
interface APICase {
  plugin: Plugin;
  opts: any;
  mkdn: string;
  html: string;
}

let mockOpts: Partial<wikirefsExtension.WikiRefsOptions>;

const testMkdnToHtml = (params: APICase) => (): void => {
  // test vars
  const plugin: Plugin = params.plugin;
  const mkdn: string = params.mkdn;
  const expdHtml: string = params.html;
  let cycleStack: string[];
  // setup
  /* eslint-disable @stylistic/indent */
  const processor: Processor = unified().use(remarkParse)
    .use(remarkGfm)
    .use(plugin, defu(params.opts, {
      ...mockOpts,
      resolveEmbedContent: (
        _env: unknown,
        filename: string,
        hText?: string | undefined,
      ): (string | any | undefined) => {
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
        const fakeFile: TestFileData | undefined = fileDataMap.find(
          (fileData: TestFileData) => fileData.filename === filename,
        );
        const content: string | undefined = fakeFile ? fakeFile.content : undefined;
        const toUse: string | undefined = (hText != null && hText !== '')
                                        ? (content !== undefined
                                          ? twine.getHeaderSection(hText, content)
                                          : undefined)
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
  /* eslint-enable @stylistic/indent */
  // go
  const actlHtml: string = String(processor.processSync(mkdn));
  // assert
  assert.strictEqual(
    actlHtml.replace(/\n/g, '').replace(/<div[^>]*>\s*<\/div>/g, ''),
    expdHtml.replace(/\n/g, ''),
  );
};

describe('wiki construct plugin api', () => {

  beforeEach(() => {
    mockOpts = makeMockOptsForRenderOnly();
  });

  context('wikiattrs', () => {

    it('wikiattr; prefixed', testMkdnToHtml({
      plugin: remarkWikiAttrs as unknown as Plugin,
      opts: mockOpts,
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<aside class="attrbox">\n'
          +   '<dl>\n'
          +     '<div class="attr-item">\n'
          +       '<dt class="reftype__attrtype">attrtype</dt>\n'
          +       '<dd><a class="attr wiki" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a></dd>\n'
          +     '</div>\n'
          +   '</dl>\n'
          + '</aside>\n',
    }));

    it('wikilink; typed', testMkdnToHtml({
      plugin: remarkWikiAttrs as unknown as Plugin,
      opts: mockOpts,
      mkdn: ':linktype::[[fname-a]].',
      html: '<p>:linktype::[[fname-a]].</p>',
    }));

    it('wikilink; untyped', testMkdnToHtml({
      plugin: remarkWikiAttrs as unknown as Plugin,
      opts: mockOpts,
      mkdn: '[[fname-a]].',
      html: '<p>[[fname-a]].</p>',
    }));

    it('wikiembed; mkdn', testMkdnToHtml({
      plugin: remarkWikiAttrs as unknown as Plugin,
      opts: mockOpts,
      mkdn: '![[fname-a]].',
      html: '<p>![[fname-a]].</p>',
    }));

  });

  context('wikilinks', () => {

    it('wikiattr; prefixed', testMkdnToHtml({
      plugin: remarkWikiLinks,
      opts: mockOpts,
      mkdn: ':attrtype::[[fname-a]]\n',
      html:
        '<p><a class="wiki link type reftype__attrtype" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a></p>',
    }));

    it('wikilink; typed', testMkdnToHtml({
      plugin: remarkWikiLinks,
      opts: mockOpts,
      mkdn: ':linktype::[[fname-a]].',
      html:
        '<p><a class="wiki link type reftype__linktype" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>.</p>',
    }));

    it('wikilink; untyped', testMkdnToHtml({
      plugin: remarkWikiLinks,
      opts: mockOpts,
      mkdn: '[[fname-a]].',
      html:
        '<p><a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>.</p>',
    }));

    it('wikiembed; mkdn', testMkdnToHtml({
      plugin: remarkWikiLinks,
      opts: defu({ links: { overrideEmbeds: true } }, mockOpts),
      mkdn: '![[fname-a]].',
      html:
        '<p><a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>.</p>',
      // todo:
      // html: '<p>!<a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>.</p>',
    }));

  });

  context('wikiembeds', () => {

    it('wikiattr; prefixed', testMkdnToHtml({
      plugin: remarkWikiEmbeds as unknown as Plugin,
      opts: mockOpts,
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<p>:attrtype::[[fname-a]]</p>',
    }));

    it('wikilink; typed', testMkdnToHtml({
      plugin: remarkWikiEmbeds as unknown as Plugin,
      opts: mockOpts,
      mkdn: ':linktype::[[fname-a]].',
      html: '<p>:linktype::[[fname-a]].</p>',
    }));

    it('wikilink; untyped', testMkdnToHtml({
      plugin: remarkWikiEmbeds as unknown as Plugin,
      opts: mockOpts,
      mkdn: '[[fname-a]].',
      html: '<p>[[fname-a]].</p>',
    }));

    it('wikiembed; mkdn', testMkdnToHtml({
      plugin: remarkWikiEmbeds as unknown as Plugin,
      opts: mockOpts,
      mkdn: '![[fname-a]].',
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
          +       'title a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'Error: Content not found for \'fname-a\''
          +   '</div>'
          + '</article>'
          + '<p>'
          +   '.'
          + '</p>',
    }));

  });

  it.skip('wikiembed; mkdn -- todo: support raw \'!\' passthrough', () => { return; });

});
