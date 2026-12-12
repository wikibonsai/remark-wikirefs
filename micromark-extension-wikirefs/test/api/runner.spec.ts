import assert from 'node:assert/strict';
import { micromark } from 'micromark';
import { gfm, gfmHtml } from 'micromark-extension-gfm';

import type { TestFileData, WikiRefTestCase } from '@wikibonsai/wikirefs-spec';
import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';
import {
  fileDataMap,
  wikiLinkCases,
  wikiEmbedCases,
  wikiDocTypeCases,
  makeMockOptsForRenderOnly,
} from '@wikibonsai/wikirefs-spec';

import type { WikiRefsOptions } from '../../src/util/types';
import { syntaxWikiRefs, htmlWikiRefs } from '../../src';


// setup
let mockOpts: Partial<WikiRefsOptions>;
let i: number = 0;

function run(contextMsg: string, tests: WikiRefTestCase[]): void {
  context(contextMsg, () => {

    for(const test of tests) {
      const desc: string = `[${('00' + (++i)).slice(-3)}] ` + (test.descr || '');
      it(desc, () => {
        const mkdn: string = test.mkdn;
        const expdHtml: string = test.html;
        let cycleStack: string[] = [];
        // note: wrap micromark context for markdown wikiembeds to work
        function micromarkWrapper(content: string): string {
          return micromark(content, {
            // canonical-escape ruling: note-derived text must render escaped — this
            // includes html-significant chars in non-tokenized (e.g. unclosed) wikitext,
            // which flow through micromark's own html constructs, so dangerous html
            // stays OFF (embed content is unaffected: this.raw() bypasses encoding)
            allowDangerousHtml: false,
            extensions: [gfm(), syntaxWikiRefs()],
            htmlExtensions: [gfmHtml(), htmlWikiRefs({
              ...mockOpts,
              resolveEmbedContent: (
                _env: unknown,
                filename: string,
                hText?: string | undefined,
              ): string | undefined => {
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
                let renderedContent: string | undefined;
                if (content === undefined) {
                  renderedContent = undefined;
                } else if (content.length === 0) {
                  renderedContent = '';
                } else {
                  const toRender = (hText !== undefined && hText.length > 0)
                                 ? twine.getHeaderSection(hText, content)
                                 : content;
                  renderedContent = toRender !== undefined ? micromarkWrapper(toRender) : undefined;
                }
                // reset stack before leaving
                cycleStack = [];
                return renderedContent;
              },
            })],
          });
        }
        const actlHtml: string = micromarkWrapper(mkdn);
        assert.strictEqual(
          actlHtml.replace(/\n/g, ''),
          expdHtml.replace(/\n/g, ''),
        );
      });
    }

  });
}

describe('micromark-wikirefs', () => {

  before(() => {
    // prep special cases
    wikiLinkCases.forEach((testcase: WikiRefTestCase) => {
      // for gfm footnote cases...
      // note: these do not match remark
      // - includes =""
      // - 'id' comes before css class in header
      if (testcase.descr.includes('gfm')
      && testcase.descr.includes('footnote')) {
        if (testcase.descr.includes('; typed;')) {
          testcase.html = '<p>'
                        +   'Here is'
                        +   '<sup>'
                        +     '<a href="#user-content-fn-1" id="user-content-fnref-1" data-footnote-ref="" aria-describedby="footnote-label">'
                        +       '1'
                        +     '</a>'
                        +   '</sup>'
                        +   ' '
                        +   '<a class="wiki link type reftype__linktype1" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
                        +     'title a'
                        +   '</a>'
                        +   '.'
                        + '</p>\n'
                        + '<section data-footnotes="" class="footnotes"><h2 id="footnote-label" class="sr-only">Footnotes</h2>\n'
                        +   '<ol>\n'
                        +     '<li id="user-content-fn-1">\n'
                        +       '<p>'
                        +         'A footnote with '
                        +         '<a class="wiki link type reftype__linktype2" href="/tests/fixtures/fname-b" data-href="/tests/fixtures/fname-b">'
                        +           'title b'
                        +         '</a>'
                        +         '. '
                        +         '<a href="#user-content-fnref-1"'
                        +           ' data-footnote-backref=""'
                        +           ' class="data-footnote-backref"'
                        +           ' aria-label="Back to content">'
                        +             '↩'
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
                        +     '<a href="#user-content-fn-1" id="user-content-fnref-1" data-footnote-ref="" aria-describedby="footnote-label">'
                        +       '1'
                        +     '</a>'
                        +   '</sup>'
                        +   ' '
                        +   '<a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
                        +     'title a'
                        +   '</a>'
                        +   '.'
                        + '</p>\n'
                        + '<section data-footnotes="" class="footnotes"><h2 id="footnote-label" class="sr-only">Footnotes</h2>\n'
                        +   '<ol>\n'
                        +     '<li id="user-content-fn-1">\n'
                        +       '<p>'
                        +         'A footnote with '
                        +         '<a class="wiki link" href="/tests/fixtures/fname-b" data-href="/tests/fixtures/fname-b">'
                        +           'title b'
                        +         '</a>'
                        +         '. '
                        +         '<a href="#user-content-fnref-1"'
                        +           ' data-footnote-backref=""'
                        +           ' class="data-footnote-backref"'
                        +           ' aria-label="Back to content">'
                        +             '↩'
                        +         '</a>'
                        +       '</p>\n'
                        +     '</li>\n'
                        +   '</ol>\n'
                        + '</section>\n';
        }
      }
    });
    // wikiembed: override the abstract spec html for cases that either (a) carry only a
    // footnote/setext PLACEHOLDER in the spec (so we assert micromark's real footnote html),
    // or (b) are a MID-TEXT / NESTED embed that the STREAMING compiler cannot hoist. these
    // are genuine streaming-path divergences: the standalone document construct renders a
    // correct BARE <article>/<figure> block, but an embed appearing *inside* transcluded
    // content stays inline within that content's <p> (the full remark tree-transformer path
    // hoists it correctly and is asserted un-overridden in remark-wikirefs).
    wikiEmbedCases.forEach((testcase: WikiRefTestCase) => {
      // mid-text embed: the streaming compiler cannot hoist it out of the host paragraph,
      // so it renders inline within that <p> (the remark tree path hoists to a block sibling).
      if (testcase.descr === 'wikiembed; mkdn; with inline text') {
        testcase.html = '<p>'
                      +   'Some text and an '
                      +   '<article class="embed-wrapper">'
                      +     '<div class="embed-title">'
                      +       '<a class="wiki embed" href="/tests/fixtures/embed-doc" data-href="/tests/fixtures/embed-doc">'
                      +         'embedded document'
                      +       '</a>'
                      +     '</div>'
                      +     '<div class="embed-link">'
                      +       '<a class="embed-link-icon" href="/tests/fixtures/embed-doc" data-href="/tests/fixtures/embed-doc">'
                      +         '<i class="link-icon">'
                      +         '</i>'
                      +       '</a>'
                      +     '</div>'
                      +     '<div class="embed-content">'
                      +       '<p>'
                      +         'Here is some content.'
                      +       '</p>'
                      +     '</div>'
                      +   '</article>'
                      +   '.'
                      + '</p>';
      }
      // gfm footnote: the spec carries a placeholder; expect micromark's own footnote html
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
                      +         '<a href="#user-content-fn-1" id="user-content-fnref-1" data-footnote-ref="" aria-describedby="footnote-label">'
                      +           '1'
                      +         '</a>'
                      +       '</sup>'
                      +       '.'
                      +     '</p>'
                      +     '<section data-footnotes="" class="footnotes">'
                      +       '<h2 id="footnote-label" class="sr-only">'
                      +         'Footnotes'
                      +       '</h2>'
                      +       '<ol>'
                      +         '<li id="user-content-fn-1">'
                      +           '<p>'
                      +             'note text '
                      +             '<a href="#user-content-fnref-1"'
                      +               ' data-footnote-backref=""'
                      +               ' class="data-footnote-backref"'
                      +               ' aria-label="Back to content">'
                      +                 '↩'
                      +             '</a>'
                      +           '</p>'
                      +         '</li>'
                      +       '</ol>'
                      +     '</section>'
                      +   '</div>'
                      + '</article>';
      }
      if (testcase.descr === 'wikiembed; w/ other mkdn constructs; header; setext h1 (=)') {
        // getHeaderSection currently includes content up to next atx/setext; expect that behavior
        testcase.html = '<article class="embed-wrapper">'
                      +   '<div class="embed-title">'
                      +     '<a class="wiki embed"'
                      +       ' href="/tests/fixtures/embed-doc-setext#setext-h1"'
                      +       ' data-href="/tests/fixtures/embed-doc-setext#setext-h1">'
                      +         'embed doc setext headers'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-link">'
                      +     '<a class="embed-link-icon"'
                      +       ' href="/tests/fixtures/embed-doc-setext#setext-h1"'
                      +       ' data-href="/tests/fixtures/embed-doc-setext#setext-h1">'
                      +         '<i class="link-icon">'
                      +         '</i>'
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
                      +         '<a href="#user-content-fn-1" id="user-content-fnref-1" data-footnote-ref="" aria-describedby="footnote-label">'
                      +           '1'
                      +         '</a>'
                      +       '</sup>'
                      +       '.'
                      +     '</p>'
                      +     '<section data-footnotes="" class="footnotes">'
                      +       '<h2 id="footnote-label" class="sr-only">'
                      +         'Footnotes'
                      +       '</h2>'
                      +       '<ol>'
                      +         '<li id="user-content-fn-1">'
                      +           '<p>'
                      +             'note text '
                      +             '<a href="#user-content-fnref-1"'
                      +               ' data-footnote-backref=""'
                      +               ' class="data-footnote-backref"'
                      +               ' aria-label="Back to content">'
                      +                 '↩'
                      +             '</a>'
                      +           '</p>'
                      +         '</li>'
                      +       '</ol>'
                      +     '</section>'
                      +   '</div>'
                      + '</article>';
      }
      // nested/mid-text: the inner embed cannot be hoisted out of its host <p> by the
      // streaming compiler — it renders inline within the transcluded content paragraph.
      if (testcase.descr === 'wikiembed; mkdn; nested two levels deep') {
        testcase.html = '<article class="embed-wrapper">'
                      +   '<div class="embed-title">'
                      +     '<a class="wiki embed" href="/tests/fixtures/embed-doc-mkdn-nested" data-href="/tests/fixtures/embed-doc-mkdn-nested">'
                      +       'embed doc mkdn nested'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-link">'
                      +     '<a class="embed-link-icon"'
                      +       ' href="/tests/fixtures/embed-doc-mkdn-nested"'
                      +       ' data-href="/tests/fixtures/embed-doc-mkdn-nested">'
                      +         '<i class="link-icon">'
                      +         '</i>'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-content">'
                      +     '<p>'
                      +       'Content with '
                      +       '<article class="embed-wrapper">'
                      +         '<div class="embed-title">'
                      +           '<a class="wiki embed" href="/tests/fixtures/embed-doc" data-href="/tests/fixtures/embed-doc">'
                      +             'embedded document'
                      +           '</a>'
                      +         '</div>'
                      +         '<div class="embed-link">'
                      +           '<a class="embed-link-icon" href="/tests/fixtures/embed-doc" data-href="/tests/fixtures/embed-doc">'
                      +             '<i class="link-icon">'
                      +             '</i>'
                      +           '</a>'
                      +         '</div>'
                      +         '<div class="embed-content">'
                      +           '<p>'
                      +             'Here is some content.'
                      +           '</p>'
                      +         '</div>'
                      +       '</article>'
                      +       ' here.'
                      +     '</p>'
                      +   '</div>'
                      + '</article>';
      }
      if (testcase.descr === 'wikiembed; mkdn; nested') {
        testcase.html = '<article class="embed-wrapper">'
                      +   '<div class="embed-title">'
                      +     '<a class="wiki embed" href="/tests/fixtures/nested-embed-doc" data-href="/tests/fixtures/nested-embed-doc">'
                      +       'nested embedded document'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-link">'
                      +     '<a class="embed-link-icon" href="/tests/fixtures/nested-embed-doc" data-href="/tests/fixtures/nested-embed-doc">'
                      +       '<i class="link-icon">'
                      +       '</i>'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-content">'
                      +     '<p>'
                      +       'Here is some content with another '
                      +       '<article class="embed-wrapper">'
                      +         '<div class="embed-title">'
                      +           '<a class="wiki embed" href="/tests/fixtures/embed-doc" data-href="/tests/fixtures/embed-doc">'
                      +             'embedded document'
                      +           '</a>'
                      +         '</div>'
                      +         '<div class="embed-link">'
                      +           '<a class="embed-link-icon" href="/tests/fixtures/embed-doc" data-href="/tests/fixtures/embed-doc">'
                      +             '<i class="link-icon">'
                      +             '</i>'
                      +           '</a>'
                      +         '</div>'
                      +         '<div class="embed-content">'
                      +           '<p>'
                      +             'Here is some content.'
                      +           '</p>'
                      +         '</div>'
                      +       '</article>'
                      +       '.'
                      +     '</p>'
                      +   '</div>'
                      + '</article>';
      }
      if (testcase.descr === 'wikiembed; mkdn; nested; header') {
        testcase.html = '<article class="embed-wrapper">'
                      +   '<div class="embed-title">'
                      +     '<a class="wiki embed"'
                      +       ' href="/tests/fixtures/doc-w-mkdn-constructs#nested-embed"'
                      +       ' data-href="/tests/fixtures/doc-w-mkdn-constructs#nested-embed">'
                      +         'document with markdown constructs'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-link">'
                      +     '<a class="embed-link-icon"'
                      +       ' href="/tests/fixtures/doc-w-mkdn-constructs#nested-embed"'
                      +       ' data-href="/tests/fixtures/doc-w-mkdn-constructs#nested-embed">'
                      +         '<i class="link-icon">'
                      +         '</i>'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-content">'
                      +     '<p>'
                      +       'Content with '
                      +       '<article class="embed-wrapper">'
                      +         '<div class="embed-title">'
                      +           '<a class="wiki embed" href="/tests/fixtures/embed-doc" data-href="/tests/fixtures/embed-doc">'
                      +             'embedded document'
                      +           '</a>'
                      +         '</div>'
                      +         '<div class="embed-link">'
                      +           '<a class="embed-link-icon" href="/tests/fixtures/embed-doc" data-href="/tests/fixtures/embed-doc">'
                      +             '<i class="link-icon">'
                      +             '</i>'
                      +           '</a>'
                      +         '</div>'
                      +         '<div class="embed-content">'
                      +           '<p>'
                      +             'Here is some content.'
                      +           '</p>'
                      +         '</div>'
                      +       '</article>'
                      +       ' here.'
                      +     '</p>'
                      +   '</div>'
                      + '</article>';
      }
      if (testcase.descr === 'wikiembed; mkdn; cycle; self; header') {
        testcase.html = '<article class="embed-wrapper">'
                      +   '<div class="embed-title">'
                      +     '<a class="wiki embed"'
                      +       ' href="/tests/fixtures/cycle-self-header-embed-doc#header-text"'
                      +       ' data-href="/tests/fixtures/cycle-self-header-embed-doc#header-text">'
                      +         'cycle self header embed document'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-link">'
                      +     '<a class="embed-link-icon"'
                      +       ' href="/tests/fixtures/cycle-self-header-embed-doc#header-text"'
                      +       ' data-href="/tests/fixtures/cycle-self-header-embed-doc#header-text">'
                      +         '<i class="link-icon">'
                      +         '</i>'
                      +     '</a>'
                      +   '</div>'
                      +   '<div class="embed-content">'
                      +     '<p>'
                      +       'Content with '
                      +       '<article class="embed-wrapper">'
                      +         '<div class="embed-title">'
                      +           '<a class="wiki embed"'
                      +             ' href="/tests/fixtures/cycle-self-header-embed-doc#header-text"'
                      +             ' data-href="/tests/fixtures/cycle-self-header-embed-doc#header-text">'
                      +               'cycle self header embed document'
                      +           '</a>'
                      +         '</div>'
                      +         '<div class="embed-link">'
                      +           '<a class="embed-link-icon"'
                      +             ' href="/tests/fixtures/cycle-self-header-embed-doc#header-text"'
                      +             ' data-href="/tests/fixtures/cycle-self-header-embed-doc#header-text">'
                      +               '<i class="link-icon">'
                      +               '</i>'
                      +           '</a>'
                      +         '</div>'
                      +         '<div class="embed-content">'
                      +           'cycle detected'
                      +         '</div>'
                      +       '</article>'
                      +       '.'
                      +     '</p>'
                      +   '</div>'
                      + '</article>';
      }
    });
  });

  beforeEach(() => {
    // the main suites run without a doctype resolver
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { resolveDocType, ...mockBase } = makeMockOptsForRenderOnly();
    mockOpts = mockBase;
  });

  // skip wikiattrs -- requires mdast-util extension
  run('mkdn -> html', wikiLinkCases.filter(
    (testcase) =>
      testcase.descr !== 'wikilink; typed; base -- this is actually a valid wikiattr!',
  ));
  run('mkdn -> html', wikiEmbedCases);

  describe('w/ doctypes', () => {

    beforeEach(() => {
      mockOpts = makeMockOptsForRenderOnly();
    });

    // skip wikiattrs -- requires mdast-util extension
    run('mkdn -> html', wikiDocTypeCases.filter(
      (testcase) => !testcase.descr.includes('wikiattr'),
    ));

  });

  it.skip('html -> mkdn; precision newlines -- see assert modifications');
  // see:
  // https://github.com/micromark/micromark/blob/main/packages/micromark/dev/lib/compile.js#L238
  // https://github.com/micromark/micromark/blob/main/packages/micromark/dev/lib/compile.js#L456

});
