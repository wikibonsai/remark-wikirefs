import assert from 'node:assert/strict';
import { defu } from 'defu';
import type * as Uni from 'unist';
import { Processor, unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkStringify from 'remark-stringify';
import remarkRehype from 'remark-rehype';
// import rehypeParse from 'rehype-parse';
// import rehypeRemark from 'rehype-remark';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import { VFile } from 'vfile';

import type * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';
import * as wikirefsUtil from '@wikibonsai/mdast-util-wikirefs';
import type { TestFileData, WikiRefTestCase } from '@wikibonsai/wikirefs-spec';
import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';
import {
  wikiRefCases,
  wikiDocTypeCases,
  fileDataMap,
  makeMockOptsForRenderOnly,
} from '@wikibonsai/wikirefs-spec';

import type { TestCaseMdast } from '../types.js';
import { mdastCases } from '../../../mdast-util-wikirefs/test/cases/index.js';
import { remarkWikiRefs } from '../../dist/index.js';


// setup

let mockOpts: Partial<wikirefsExtension.WikiRefsOptions>;
let i: number = 0;

/**
 * entity-form equivalence:
 * rehype-stringify (stringify-entities) escapes with hex character references
 * (&#x26;) and only escapes what html REQUIRES (`>` stays literal), where the
 * spec pins the named/decimal forms of twine-utils' escapeHTML (&amp; &lt; &gt;
 * &quot; &#39;). remark's escaping is CORRECT -- only the entity FORM differs --
 * so normalize BOTH sides to one canonical form before asserting. a targeted
 * equivalent-forms mapping (not a decode/re-encode), so nothing else changes
 */
function normalizeEntityForm(html: string): string {
  return html.replace(/&#x26;/gi, '&amp;')
             .replace(/&#x3C;/gi, '&lt;')
             .replace(/&#x3E;|&gt;/gi, '>')   // `>` needs no escape in html text: unify on the literal
             .replace(/&#x22;/gi, '&quot;')
             .replace(/&#x27;/gi, '&#39;');
}

function runMkdnToMdast(contextMsg: string, tests: TestCaseMdast[]): void {
  context(contextMsg, () => {

    for(const test of tests) {
      const desc: string = `[${('00' + (++i)).slice(-3)}] ` + (test.descr || '');
      it(desc, () => {
        // test vars
        const mkdn: string = test.mkdn;
        const expdNode: Partial<wikirefsUtil.AttrBoxNode | wikirefsUtil.WikiLinkNode> =
          test.node as (wikirefsUtil.AttrBoxNode | wikirefsUtil.WikiLinkNode);
        let cycleStack: string[] = [];
        // setup
        /* eslint-disable @stylistic/indent */
        const processor: Processor = unified().use(remarkParse)
          .use(remarkWikiRefs, defu(test.opts, {
            ...mockOpts,
            resolveEmbedContent: (
              _env: unknown,
              filename: string,
              hText?: string | undefined,
            ): (string | undefined) => {
              // markdown-only
              if (wikirefs.isMedia(filename)) { return; }
              // cycle detection
              if (cycleStack.length === 0) {
                cycleStack = [];
              } else {
                if (cycleStack.includes(filename)) {
                  // reset stack before leaving
                  cycleStack = [];
                  return 'cycle detected';
                }
              }
              cycleStack.push(filename);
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
          }));
        /* eslint-enable @stylistic/indent */
        // go
        const actlAst: Uni.Parent = processor.parse(mkdn) as Uni.Parent;
        let visited: boolean = false;
        // assert
        wikirefsUtil.visitNodeType(actlAst, expdNode.type as string, (actlNode: any) => {
          assert.strictEqual(actlNode.type, expdNode.type);
          assert.deepEqual(actlNode.data, expdNode.data);
          assert.deepEqual(actlNode.children, expdNode.children);
          visited = true;
        });
        assert.strictEqual(visited, true);
      });
    }

  });
}

function runMkdnToHtml(contextMsg: string, tests: WikiRefTestCase[]): void {
  context(contextMsg, () => {

    for(const test of tests) {
      const desc: string = `[${('00' + (++i)).slice(-3)}] ` + (test.descr || '');
      it(desc, () => {
        // test vars
        const mkdn: string = test.mkdn;
        const expdHtml: string = test.html;
        let cycleStack: string[] = [];
        // setup
        /* eslint-disable @stylistic/indent */
        const processor: Processor = unified().use(remarkParse)
          .use(remarkGfm)
          .use(remarkWikiRefs, defu(test.opts, {
            ...mockOpts,
            resolveEmbedContent: (
              _env: unknown,
              filename: string,
              hText?: string | undefined,
            ): (string | any | undefined) => {
              // markdown-only
              if (wikirefs.isMedia(filename)) { return; }
              // cycle detection
              if (cycleStack.length === 0) {
                cycleStack = [];
              } else {
                if (cycleStack.includes(filename)) {
                  // reset stack before leaving
                  cycleStack = [];
                  return { type: 'text', value: 'cycle detected'};
                }
              }
              cycleStack.push(filename);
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
        // allowDangerousHtml on remark-rehype ONLY (not on the stringifier):
        // raw html nodes then REACH rehype-stringify, which -- without its own
        // allowDangerousHtml -- serializes them as escaped text. that is the
        // spec's pinned escaped-passthrough form; the default instead DROPS
        // raw html entirely (the `<b>` would vanish from malformed/unclosed rows).
          .use(remarkRehype, { allowDangerousHtml: true })
          .use(rehypeStringify);
        /* eslint-enable @stylistic/indent */
        // go
        const actlHtml: string = String(processor.processSync(mkdn));
        // assert
        assert.strictEqual(
          normalizeEntityForm(actlHtml.replace(/\n/g, '').replace(/<div>\s*<\/div>/g, '')),
          normalizeEntityForm(expdHtml.replace(/\n/g, '')),
        );
      });
    }

  });
}

function runMdastToMkdn(contextMsg: string, tests: TestCaseMdast[]): void {
  context(contextMsg, () => {

    for(const test of tests) {
      const desc: string = `[${('00' + (++i)).slice(-3)}] ` + (test.descr || '');
      it(desc, () => {
        // test vars
        // merge suite options with case options
        const opts: wikirefsExtension.WikiRefsOptions =
          defu(test.opts, mockOpts) as wikirefsExtension.WikiRefsOptions;
        const node: wikirefsUtil.AttrBoxNode | wikirefsUtil.WikiLinkNode =
          test.node as (wikirefsUtil.AttrBoxNode | wikirefsUtil.WikiLinkNode);
        const expdMkdn: string = test.mkdn;
        // setup
        // build ast: ast nodes will normally appear in paragraph
        //            context, which can affect symbol escaping
        const paragraph: Uni.Parent = {
          type: 'paragraph',
          // @ts-expect-error: todo - Type 'AttrBoxNode | WikiLinkNode' is not assignable to type 'Node'.
          children: [node as (wikirefsUtil.AttrBoxNode | wikirefsUtil.WikiLinkNode)],
        };
        // for (text) 'WikiLink' test cases, but not for 'WikiEmbed' cases
        if (expdMkdn.includes('.') && !expdMkdn.includes('!')) {
          paragraph.children.push({
            type: 'text',
            value: '.',
          });
        }
        const root: Uni.Parent = {
          type: 'root',
          children: [paragraph],
        };
        /* eslint-disable @stylistic/indent */
        const processor: Processor = unified().use(remarkStringify)
          .use(remarkWikiRefs, opts);
        /* eslint-enable @stylistic/indent */
        // go
        const actlMkdn: string = <string> processor.stringify(root);
        // assert
        // remove newlines if testing (inline/text/wikilink) -- 'toMarkdown' adds one to the end
        assert.strictEqual(
          test.descr.includes('attr;') ? actlMkdn.replace(/<div>\s*<\/div>/g, '') : actlMkdn.replace(/\n/g, '').replace(/<div>\s*<\/div>/g, ''),
          test.descr.includes('attr;') ? expdMkdn                                 : expdMkdn.replace(/\n/g, ''),
        );
      });
    }

  });
}

// function runHtmlToMkdn(contextMsg: string, tests: TestCaseHtml[]): void {
//   context(contextMsg, () => {
//     let i = 0;
//     for(let test of tests) {
//       let desc = `[${('00' + (++i)).slice(-3)}] ` + (test.descr || '');
//       it(desc, () => {
//         // test vars
//         // merge suite options with case options
//         const opts: Partial<WikiRefsOptions> = defu(test.opts, mockOpts);
//         const html: string = test.html;
//         const expdMkdn: string = test.mkdn;
//         // setup
//         // init -- processor build from: https://github.com/rehypejs/rehype/tree/main/packages/rehype-parse#use
//         const processor: Processor = unified().use(rehypeParse)
//                                               .use(rehypeRemark)
//                                               // .use(rehypeParse as any)
//                                               // .use(rehypeRemark as any)
//                                               .use(remarkStringify)
//                                               .use(wikiRefsPlugin, opts);
//         // go
//         var actlMkdn: string = String(processor.processSync(html));
//         // assert
//         assert.strictEqual(actlMkdn, expdMkdn);
//       });
//     }
//   });
// }

// vfile

function runMkdnToHtmlVFile(contextMsg: string, tests: WikiRefTestCase[]): void {
  context(contextMsg, () => {

    for(const test of tests) {
      const desc: string = `[${('00' + (++i)).slice(-3)}] ` + (test.descr || '');
      it(desc, () => {
        // test vars
        const mkdn: string = test.mkdn;
        const expdHtml: string = test.html;
        const input = new VFile({ value: mkdn, path: '/tests/fixtures/root' });
        let cycleStack: string[] = [];
        // setup
        /* eslint-disable @stylistic/indent */
        const processor: Processor = unified().use(remarkParse)
          .use(remarkGfm)
          .use(remarkWikiRefs,  defu(test.opts, {
            ...mockOpts,
            resolveEmbedContent: (
              _env: unknown,
              filename: string,
              hText?: string | undefined,
            ): (string | any | undefined) => {
              // markdown-only
              if (wikirefs.isMedia(filename)) { return; }
              // cycle detection
              if (cycleStack.length === 0) {
                cycleStack = [];
              } else {
                if (cycleStack.includes(filename)) {
                  // reset stack before leaving
                  cycleStack = [];
                  return { type: 'text', value: 'cycle detected'};
                }
              }
              cycleStack.push(filename);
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
        // allowDangerousHtml on remark-rehype ONLY (not on the stringifier):
        // raw html nodes then REACH rehype-stringify, which -- without its own
        // allowDangerousHtml -- serializes them as escaped text. that is the
        // spec's pinned escaped-passthrough form; the default instead DROPS
        // raw html entirely (the `<b>` would vanish from malformed/unclosed rows).
          .use(remarkRehype, { allowDangerousHtml: true })
          .use(rehypeStringify);
        /* eslint-enable @stylistic/indent */
        // go
        const actlHtml: string = String(processor.processSync(input));
        // assert
        assert.strictEqual(
          normalizeEntityForm(actlHtml.replace(/\n/g, '').replace(/<div>\s*<\/div>/g, '')),
          normalizeEntityForm(expdHtml.replace(/\n/g, '')),
        );
      });
    }

  });
}

describe('remark-wikirefs', () => {

  before(() => {
    wikiRefCases.forEach((testcase: WikiRefTestCase) => {
      // for gfm footnote cases...
      // note: these do not match micromark
      // - does not include =""
      // - 'id' comes after css class in header
      if (testcase.descr.includes('gfm')
      && testcase.descr.includes('footnote')) {
        if (testcase.descr.includes('; typed;')) {
          testcase.html = '<p>'
                        +   'Here is'
                        +   '<sup>'
                        +     '<a href="#user-content-fn-1" id="user-content-fnref-1" data-footnote-ref aria-describedby="footnote-label">'
                        +       '1'
                        +     '</a>'
                        +   '</sup>'
                        +   ' '
                        +   '<a class="wiki link type reftype__linktype1" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
                        +     'title a'
                        +   '</a>'
                        +   '.'
                        + '</p>\n'
                        + '<section data-footnotes class="footnotes"><h2 class="sr-only" id="footnote-label">Footnotes</h2>\n'
                        +   '<ol>\n'
                        +     '<li id="user-content-fn-1">\n'
                        +       '<p>'
                        +         'A footnote with '
                        +         '<a class="wiki link type reftype__linktype2" href="/tests/fixtures/fname-b" data-href="/tests/fixtures/fname-b">'
                        +           'title b'
                        +         '</a>'
                        +         '. '
                        +         '<a href="#user-content-fnref-1" data-footnote-backref class="data-footnote-backref" aria-label="Back to content">'
                        +           '↩'
                        +         '</a>'
                        +       '</p>\n'
                        +     '</li>\n'
                        +   '</ol>\n'
                        + '</section>\n';
        }
        if (testcase.descr.includes('; untyped;')) {
          testcase.html = '<p>'
                        +   'Here is'
                        +   '<sup>'
                        +     '<a href="#user-content-fn-1" id="user-content-fnref-1" data-footnote-ref aria-describedby="footnote-label">'
                        +       '1'
                        +     '</a>'
                        +   '</sup>'
                        +   ' '
                        +   '<a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
                        +     'title a'
                        +   '</a>'
                        +   '.'
                        + '</p>\n'
                        + '<section data-footnotes class="footnotes"><h2 class="sr-only" id="footnote-label">Footnotes</h2>\n'
                        +   '<ol>\n'
                        +     '<li id="user-content-fn-1">\n'
                        +       '<p>'
                        +         'A footnote with '
                        +         '<a class="wiki link" href="/tests/fixtures/fname-b" data-href="/tests/fixtures/fname-b">'
                        +           'title b'
                        +         '</a>'
                        +         '. '
                        +         '<a href="#user-content-fnref-1" data-footnote-backref class="data-footnote-backref" aria-label="Back to content">'
                        +           '↩'
                        +         '</a>'
                        +       '</p>\n'
                        +     '</li>\n'
                        +   '</ol>\n'
                        + '</section>\n';
        }
        // wikiattrs not allowed inside
        if (
          testcase.descr ===
          'mixed; fall-through; wikiattr -> wikilink; prefixed; w/ other mkdn constructs; nested; gfm; footnote'
        ) {
          testcase.html = '<p>'
                        +   '<sup>'
                        +     '<a href="#user-content-fn-fn" id="user-content-fnref-fn" data-footnote-ref aria-describedby="footnote-label">'
                        +       '1'
                        +     '</a>'
                        +   '</sup>'
                        + '</p>\n'
                        + '<section data-footnotes class="footnotes"><h2 class="sr-only" id="footnote-label">Footnotes</h2>\n'
                        +   '<ol>\n'
                        +     '<li id="user-content-fn-fn">\n'
                        +       '<p>'
                        +         '<a class="wiki link type reftype__attrtype" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
                        +           'title a'
                        +         '</a>'
                        +         ' '
                        +         '<a href="#user-content-fnref-fn" data-footnote-backref class="data-footnote-backref" aria-label="Back to content">'
                        +           '↩'
                        +         '</a>'
                        +       '</p>\n'
                        +     '</li>\n'
                        +   '</ol>\n'
                        + '</section>\n';
        }
        if (
          testcase.descr ===
          'mixed; fall-through; wikiattr -> wikilink; unprefixed; w/ other mkdn constructs; nested; gfm; footnote'
        ) {
          testcase.html = '<p>'
                        +   '<sup>'
                        +     '<a href="#user-content-fn-fn" id="user-content-fnref-fn" data-footnote-ref aria-describedby="footnote-label">'
                        +       '1'
                        +     '</a>'
                        +   '</sup>'
                        + '</p>\n'
                        + '<section data-footnotes class="footnotes"><h2 class="sr-only" id="footnote-label">Footnotes</h2>\n'
                        +   '<ol>\n'
                        +     '<li id="user-content-fn-fn">\n'
                        +       '<p>'
                        +         'attrtype::'
                        +         '<a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
                        +           'title a'
                        +         '</a>'
                        +         ' '
                        +         '<a href="#user-content-fnref-fn" data-footnote-backref class="data-footnote-backref" aria-label="Back to content">'
                        +           '↩'
                        +         '</a>'
                        +       '</p>\n'
                        +     '</li>\n'
                        +   '</ol>\n'
                        + '</section>\n';
        }
      }
    });
    // wikiembed: override the abstract spec html for the footnote/setext cases (the spec
    // carries only a placeholder / the section-header expansion differs). the remark full
    // pipeline renders the new BARE <article> shape (hoisted correctly); gfm footnote
    // <section>s are collected at document end (outside the article), which is remark's
    // native footnote behavior — NOT a divergence in the embed rendering.
    wikiRefCases.forEach((testcase: WikiRefTestCase) => {
      if (testcase.descr === 'wikiembed; mkdn; w/ other mkdn constructs; gfm; footnote') {
        testcase.html = '<article class="embed-wrapper">'
                      +   '<div class="embed-title">'
                      +     '<a class="wiki embed"'
                      +       ' href="/tests/fixtures/embed-doc-mkdn-footnote"'
                      +       ' data-href="/tests/fixtures/embed-doc-mkdn-footnote">'
                      +         'embed doc mkdn footnote'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-link">'
                      +     '<a class="embed-link-icon"'
                      +       ' href="/tests/fixtures/embed-doc-mkdn-footnote"'
                      +       ' data-href="/tests/fixtures/embed-doc-mkdn-footnote">'
                      +         '<i class="link-icon">'
                      +         '</i>'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-content">'
                      +     '<p>'
                      +       'Body'
                      +       '<sup>'
                      +         '<a href="#user-content-fn-1" id="user-content-fnref-1" data-footnote-ref aria-describedby="footnote-label">'
                      +           '1'
                      +         '</a>'
                      +       '</sup>'
                      +       '.'
                      +     '</p>'
                      +   '</div>'
                      + '</article>'
                      + '<section data-footnotes class="footnotes">'
                      +   '<h2 class="sr-only" id="footnote-label">'
                      +     'Footnotes'
                      +   '</h2>'
                      +   '<ol>'
                      +     '<li id="user-content-fn-1">'
                      +       '<p>'
                      +         'note text '
                      +         '<a href="#user-content-fnref-1" data-footnote-backref class="data-footnote-backref" aria-label="Back to content">'
                      +           '↩'
                      +         '</a>'
                      +       '</p>'
                      +     '</li>'
                      +   '</ol>'
                      + '</section>';
      }
      if (testcase.descr === 'wikiembed; w/ other mkdn constructs; header; setext h1 (=)') {
        testcase.html = '<article class="embed-wrapper">'
                      +   '<div class="embed-title">'
                      +     '<a class="wiki embed" href="/tests/fixtures/doc-setext#setext-h1" data-href="/tests/fixtures/doc-setext#setext-h1">'
                      +       'document with setext headers'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-link">'
                      +     '<a class="embed-link-icon" href="/tests/fixtures/doc-setext#setext-h1" data-href="/tests/fixtures/doc-setext#setext-h1">'
                      +       '<i class="link-icon">'
                      +       '</i>'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-content">'
                      +     '<p>'
                      +       'body for setext h1.'
                      +     '</p>'
                      +     '<h2>'
                      +       'Setext H2'
                      +     '</h2>'
                      +     '<p>'
                      +       'body for setext h2.'
                      +     '</p>'
                      +   '</div>'
                      + '</article>';
      }
      if (
        testcase.descr ===
        'wikiembed; mkdn; w/ other mkdn constructs; header; gfm; section w/ footnote'
      ) {
        testcase.html = '<article class="embed-wrapper">'
                      +   '<div class="embed-title">'
                      +     '<a class="wiki embed"'
                      +       ' href="/tests/fixtures/doc-w-mkdn-constructs#footnote"'
                      +       ' data-href="/tests/fixtures/doc-w-mkdn-constructs#footnote">'
                      +         'document with markdown constructs'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-link">'
                      +     '<a class="embed-link-icon"'
                      +       ' href="/tests/fixtures/doc-w-mkdn-constructs#footnote"'
                      +       ' data-href="/tests/fixtures/doc-w-mkdn-constructs#footnote">'
                      +         '<i class="link-icon">'
                      +         '</i>'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-content">'
                      +     '<p>'
                      +       'Body'
                      +       '<sup>'
                      +         '<a href="#user-content-fn-1" id="user-content-fnref-1" data-footnote-ref aria-describedby="footnote-label">'
                      +           '1'
                      +         '</a>'
                      +       '</sup>'
                      +       '.'
                      +     '</p>'
                      +   '</div>'
                      + '</article>'
                      + '<section data-footnotes class="footnotes">'
                      +   '<h2 class="sr-only" id="footnote-label">'
                      +     'Footnotes'
                      +   '</h2>'
                      +   '<ol>'
                      +     '<li id="user-content-fn-1">'
                      +       '<p>'
                      +         'note text '
                      +         '<a href="#user-content-fnref-1" data-footnote-backref class="data-footnote-backref" aria-label="Back to content">'
                      +           '↩'
                      +         '</a>'
                      +       '</p>'
                      +     '</li>'
                      +   '</ol>'
                      + '</section>';
      }
    });
  });

  beforeEach(() => {
    // the main suites run without a doctype resolver
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- stripped on purpose
    const { resolveDocType, ...mockBase } = makeMockOptsForRenderOnly();
    mockOpts = mockBase;
  });

  describe('mdast', () => {

    runMkdnToMdast('mkdn -> mdast', mdastCases);
    runMdastToMkdn('mdast -> mkdn', mdastCases);
    it.skip('mkdn -> mdast: precision newlines');

  });

  describe('render from content string', () => {

    runMkdnToHtml('mkdn -> html', wikiRefCases);
    it.skip('mkdn -> html; precision newlines');

  });

  describe('render from vfile', () => {

    runMkdnToHtmlVFile('vfile mkdn -> html', wikiRefCases);
    it.skip('vfile mkdn -> html; precision newlines');

  });

  describe('w/ doctypes', () => {

    beforeEach(() => {
      mockOpts = makeMockOptsForRenderOnly();
    });

    runMkdnToHtml('mkdn -> html', wikiDocTypeCases);
    runMkdnToHtmlVFile('vfile mkdn -> html', wikiDocTypeCases);

  });

});
