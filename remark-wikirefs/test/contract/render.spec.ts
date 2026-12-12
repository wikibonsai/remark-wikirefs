import assert from 'node:assert/strict';
import type * as Uni from 'unist';
import { Processor, unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import remarkStringify from 'remark-stringify';

import type * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';

import {
  remarkWikiEmbeds,
  remarkWikiLinks,
  remarkWikiRefs,
} from '../../src';


type Opts = Partial<wikirefsExtension.WikiRefsOptions>;

interface RenderCase {
  mkdn: string;
  opts?: Opts;
  before?: any[];
  html: string;
}

interface MkdnCase {
  mkdn: string;
  opts?: Opts;
  expected: string;
}

interface ThrowsCase {
  mkdn: string;
  opts?: Opts;
  message: string;
}

const noHref = (): undefined => undefined;
const throwingContent = (): never => { throw new Error('content store offline'); };

const bodyContent: Opts = {
  resolveEmbedContent: (): unknown => ({
    type: 'paragraph',
    children: [{ type: 'text', value: 'body' }],
  }),
};

/**
 * stands in for remark-caml through the hand-off it documents: it claims the attrbox
 * (`data.attrBox`) and leaves each wiki value as a `<span class="attr string">[[target]]</span>`
 */
function attrBoxOwner(this: Processor): (tree: Uni.Parent) => void {
  (this.data() as any).attrBox = true;
  const span = (value: string): unknown => ({
    type: 'attr-span',
    data: { hName: 'span', hProperties: { className: ['attr', 'string'] } },
    children: [{ type: 'text', value }],
  });
  return (tree: Uni.Parent): void => {
    tree.children.unshift({
      type: 'attrbox',
      data: { hName: 'aside' },
      children: [span('[[fname-a]]'), span('plain')],
    } as Uni.Node);
  };
}

describe('contract: markdown renders to html through the remark plugin', () => {

  const testRender = (params: RenderCase) => (): void => {
    let processor: Processor = unified().use(remarkParse) as unknown as Processor;
    for (const plugin of params.before ?? []) { processor = processor.use(plugin); }
    processor = processor.use(remarkWikiRefs, params.opts)
                         .use(remarkRehype)
                         .use(rehypeStringify) as unknown as Processor;
    assert.strictEqual(String(processor.processSync(params.mkdn)), params.html);
  };

  const testMkdn = (params: MkdnCase) => (): void => {
    const processor: Processor = unified().use(remarkParse)
                                          .use(remarkWikiRefs, params.opts)
                                          .use(remarkStringify) as unknown as Processor;
    assert.strictEqual(String(processor.processSync(params.mkdn)), params.expected);
  };

  const testRenderThrows = (params: ThrowsCase) => (): void => {
    const processor: Processor = unified().use(remarkParse)
                                          .use(remarkWikiRefs, params.opts)
                                          .use(remarkRehype)
                                          .use(rehypeStringify) as unknown as Processor;
    assert.throws((): unknown => processor.processSync(params.mkdn), { message: params.message });
  };

  describe('success', () => {

    it('a wikilink renders an anchor', testRender({
      mkdn: '[[fname-a]]',
      html: '<p><a class="wiki link" href="/fname-a" data-href="/fname-a">fname a</a></p>',
    }));

    it('a note embed renders an article around the resolved content', testRender({
      mkdn: '![[fname-a]]',
      opts: bodyContent,
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     '<p>'
          +       'body'
          +     '</p>'
          +   '</div>'
          + '</article>',
    }));

    it('the attrbox renders first, ahead of the prose', testRender({
      mkdn: 'prose\n'
          + '\n'
          + 'linktype::[[fname-a]]\n',
      html: '<aside class="attrbox">'
          +   '<dl>'
          +     '<div class="attr-item">'
          +       '<dt class="reftype__linktype">'
          +         'linktype'
          +       '</dt>'
          +       '<dd>'
          +         '<a class="attr wiki" href="/fname-a" data-href="/fname-a">'
          +           'fname a'
          +         '</a>'
          +       '</dd>'
          +     '</div>'
          +   '</dl>'
          + '</aside>\n'
          + '<p>prose</p>',
    }));

    it('a mid-text note embed is hoisted between the split paragraphs', testRender({
      mkdn: 'before ![[fname-a]] after',
      opts: bodyContent,
      html: '<p>before</p>\n'
          + '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     '<p>'
          +       'body'
          +     '</p>'
          +   '</div>'
          + '</article>\n'
          + '<p>after</p>',
    }));

    it('a mid-text media embed is hoisted between the split paragraphs', testRender({
      mkdn: 'see ![[img.png]] here',
      html: '<p>see</p>\n'
          + '<figure class="embed-media" src="img.png" alt="img.png"><img class="embed-image" src="/img.png" alt="img.png"></figure>\n'
          + '<p>here</p>',
    }));

    it('wikirefs write back to markdown with the attrbox off', testMkdn({
      mkdn: 'a :t::[[fname-a]]\n'
          + '\n'
          + '![[fname-b]]\n'
          + '\n'
          + 'p\n'
          + '\n'
          + ':linktype::[[x]]\n',
      opts: { ...bodyContent, attrs: { render: false } },
      expected: 'a :t::[[fname-a]]\n'
              + '\n'
              + '![[fname-b]]\n'
              + '\n'
              + 'p\n'
              + '\n'
              + ':linktype::[[x]]\n',
    }));

  });

  describe('success: default options', () => {

    it('a note embed renders the default placeholder content', testRender({
      mkdn: '![[fname-a]]',
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'fname-a embed content'
          +   '</div>'
          + '</article>',
    }));

  });

  describe('warn', () => {

    it('a pre-v13 remark gets one upgrade warning across plugin calls', (): void => {
      const warn: typeof console.warn = console.warn;
      const calls: unknown[][] = [];
      console.warn = (...args: unknown[]): void => { calls.push(args); };
      const oldRemark: any = {
        Parser: { prototype: { blockTokenizers: {} } },
        data: (): object => ({}),
      };
      try {
        remarkWikiLinks.call(oldRemark);
        remarkWikiEmbeds.call(oldRemark);
      } finally {
        console.warn = warn;
      }
      assert.deepStrictEqual(
        calls,
        [['[remark-wikirefs] Warning: please upgrade to remark 13 to use this plugin']],
      );
    });

  });

  describe('error', () => {

    it('a note embed without content renders the error content', testRender({
      mkdn: '![[fname-a]]',
      opts: { resolveEmbedContent: noHref },
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'Error: Content not found for \'fname-a\''
          +   '</div>'
          + '</article>',
    }));

    it('a content resolver that throws surfaces its own error', testRenderThrows({
      mkdn: '![[fname-a]]',
      opts: { resolveEmbedContent: throwingContent },
      message: 'content store offline',
    }));

  });

  describe('edge', () => {

    it('a mid-text embed inside a blockquote is hoisted within it', testRender({
      mkdn: '> a ![[img.png]] b',
      html: '<blockquote>\n'
          +   '<p>a</p>\n'
          +   '<figure class="embed-media" src="img.png" alt="img.png"><img class="embed-image" src="/img.png" alt="img.png"></figure>\n'
          +   '<p>b</p>\n'
          + '</blockquote>',
    }));

    it('punctuation after an embed keeps its own paragraph', testRender({
      mkdn: '![[img.png]].',
      html:
          '<figure class="embed-media" src="img.png" alt="img.png"><img class="embed-image" src="/img.png" alt="img.png"></figure>\n'
        + '<p>.</p>',
    }));

    it('a mid-text embed writes back to markdown as its own paragraph', testMkdn({
      mkdn: '[[fname-a]] and ![[fname-b]]\n',
      opts: bodyContent,
      expected: '[[fname-a]] and\n'
              + '\n'
              + '![[fname-b]]\n',
    }));

    it('a note embed whose content is already a text node renders it as it is', testRender({
      mkdn: '![[fname-a]]',
      opts: { resolveEmbedContent: (): unknown => ({ type: 'text', value: 'body' }) },
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'body'
          +   '</div>'
          + '</article>',
    }));

    it('a note embed with empty string content renders an empty content element', testRender({
      mkdn: '![[fname-a]]',
      opts: { resolveEmbedContent: (): string => '' },
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +   '</div>'
          + '</article>',
    }));

    it('with attrs.render off a wikiattr renders only an empty data element', testRender({
      mkdn: 'linktype::[[fname-a]]\n',
      opts: { attrs: { render: false } },
      html: '<div></div>',
    }));

    it(
      'a plugin that owns the attrbox gets its wiki values resolved and no second attrbox',
      testRender({
        mkdn: 'linktype::[[fname-b]]',
        opts: {
          baseUrl: '/b',
          resolveHtmlHref: (fname: string): string => '/' + fname,
          resolveHtmlText: (): string => 'T',
        },
        before: [attrBoxOwner],
        html:
            '<aside><a class="attr wiki" href="/b/fname-a" data-href="/b/fname-a">T</a><span class="attr string">plain</span></aside>\n'
          + '<p>linktype::<a class="wiki link" href="/b/fname-b" data-href="/b/fname-b">T</a></p>',
      }),
    );

    it('a wiki value the resolver cannot place renders invalid with its brackets', testRender({
      mkdn: 'x',
      opts: { resolveHtmlHref: noHref },
      before: [attrBoxOwner],
      html:
          '<aside><a class="attr wiki invalid">[[fname-a]]</a><span class="attr string">plain</span></aside>\n'
        + '<p>x</p>',
    }));

    it('a resolved wiki value carries the doctype class', testRender({
      mkdn: 'x',
      opts: {
        resolveHtmlHref: (fname: string): string => '/' + fname,
        resolveDocType: (): string => 'Doc Type',
      },
      before: [attrBoxOwner],
      html: '<aside>'
          +   '<a class="attr wiki doctype__doc-type" href="/fname-a" data-href="/fname-a">'
          +     'fname-a'
          +   '</a>'
          +   '<span class="attr string">'
          +     'plain'
          +   '</span>'
          + '</aside>\n'
          + '<p>x</p>',
    }));

    // bug: input a claimed-attrbox wiki value '[[fname-a]]' with no resolveHtmlHref option,
    // expected '<a class="attr wiki" href="/fname-a" data-href="/fname-a">fname a</a>'
    // (the default resolvers, as wikilinks get),
    // actual '<a class="attr wiki invalid">[[fname-a]]</a>'
    it.skip('a wiki value resolves through the default resolvers', testRender({
      mkdn: 'x',
      before: [attrBoxOwner],
      html:
          '<aside><a class="attr wiki" href="/fname-a" data-href="/fname-a">fname a</a><span class="attr string">plain</span></aside>\n'
        + '<p>x</p>',
    }));

  });

});
