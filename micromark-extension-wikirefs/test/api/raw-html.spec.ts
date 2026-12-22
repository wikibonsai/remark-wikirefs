import assert from 'node:assert/strict';
import { micromark } from 'micromark';
import type { Extension } from 'micromark-util-types';

import { makeMockOptsForRenderOnly } from '@wikibonsai/wikirefs-spec';

import type { WikiRefsOptions } from '../../src';
import {
  htmlWikiRefs,
  syntaxWikiAttrs,
  syntaxWikiEmbeds,
  syntaxWikiLinks,
  syntaxWikiRefs,
} from '../../src';


// raw html is text: each syntax extension disables micromark's htmlFlow and htmlText
// constructs, so a tag never opens an html block or an inline html span and the wikiref
// beside or inside it parses (the wikirefs index escapes code and math only).

/** a raw html case: markdown with a tag beside or around a wikiref, and the html it renders */
interface RawHtmlCase {
  mkdn: string;
  html: string;
}

/** micromark's names for the constructs that parse raw html */
const HTML_CONSTRUCTS: string[] = ['htmlFlow', 'htmlText'];

let mockOpts: Partial<WikiRefsOptions>;

const testRender = (params: RawHtmlCase) => (): void => {
  const actlHtml: string = micromark(params.mkdn, {
    extensions: [syntaxWikiRefs()],
    htmlExtensions: [htmlWikiRefs(mockOpts)],
  });
  assert.strictEqual(
    actlHtml.replace(/\n/g, ''),
    params.html.replace(/\n/g, ''),
  );
};

const testDisables = (syntax: () => Extension) => (): void => {
  const disabled: string[] | undefined = syntax().disable?.null;
  for (const name of HTML_CONSTRUCTS) {
    assert.ok(
      (disabled !== undefined) && disabled.includes(name),
      `expected '${name}' in disable.null, got ${JSON.stringify(disabled)}`,
    );
  }
};

describe('micromark-wikirefs: raw html', () => {

  beforeEach(() => {
    mockOpts = makeMockOptsForRenderOnly();
  });

  context('a tag reads as text and the wikiref beside or inside it parses', () => {

    it('tag line, embed below; the tag escapes and the embed renders', testRender({
      mkdn: '<img-automatic-association>\n'
          + '![[image.png]]\n',
      html: '<p>&lt;img-automatic-association&gt;</p>\n'
          + '<figure class="embed-media" src="image.png" alt="image.png">\n'
          +   '<img class="embed-image" src="/tests/fixtures/image.png" alt="image.png">\n'
          + '</figure>\n',
    }));

    it('link between div lines; the div escapes and the link renders', testRender({
      mkdn: '<div>\n'
          + '[[fname-a]]\n'
          + '</div>\n',
      html: '<p>&lt;div&gt;\n'
          +   '<a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>\n'
          +   '&lt;/div&gt;</p>\n',
    }));

    it('link inside a tag attribute; the tag escapes and the link renders', testRender({
      mkdn: 'a <span title="[[fname-a]]">b</span> c\n',
      html: '<p>'
          +   'a &lt;span title=&quot;'
          +   '<a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
          +     'title a'
          +   '</a>'
          +   '&quot;&gt;b&lt;/span&gt; c'
          + '</p>\n',
    }));

    // wikiattrs render no html at the micromark level: the attr line is claimed, not echoed
    it('tag line, attr below; the tag escapes and the attr line is claimed', testRender({
      mkdn: '<tag>\n'
          + ':attrtype::[[fname-a]]\n',
      html: '<p>&lt;tag&gt;</p>\n',
    }));

  });

  context('each syntax extension disables the html constructs', () => {

    it('syntaxWikiRefs', testDisables(syntaxWikiRefs));

    it('syntaxWikiAttrs', testDisables(syntaxWikiAttrs));

    it('syntaxWikiLinks', testDisables(syntaxWikiLinks));

    it('syntaxWikiEmbeds', testDisables(syntaxWikiEmbeds));

  });

});
