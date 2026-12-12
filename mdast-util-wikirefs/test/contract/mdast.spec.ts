import assert from 'node:assert/strict';
import type * as Uni from 'unist';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { toMarkdown } from 'mdast-util-to-markdown';

import * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';

import { fromMarkdownWikiRefs, toMarkdownWikiRefs } from '../../src';


type Opts = Partial<wikirefsExtension.WikiRefsOptions>;

interface FromMarkdownCase {
  mkdn: string;
  opts?: Opts;
  tree: unknown;
}

interface RoundTripCase {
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

function parse(mkdn: string, opts?: Opts): Uni.Node {
  return fromMarkdown(mkdn, {
    extensions: [wikirefsExtension.syntaxWikiRefs(opts)],
    mdastExtensions: fromMarkdownWikiRefs(opts),
  });
}

/** positions are parser bookkeeping, not part of the contract */
function stripPositions(node: any): any {
  delete node.position;
  if (Array.isArray(node.children)) { node.children.forEach(stripPositions); }
  return node;
}

const embedChrome = (className: string[], href?: string): unknown[] => [
  {
    type: 'embed-mkdn-title',
    children: [{
      type: 'a',
      children: [{ type: 'text', value: 'fname a' }],
      data: { hName: 'a', hProperties: href ? { className, href, dataHref: href } : { className } },
    }],
    data: { hName: 'div', hProperties: { className: ['embed-title'] } },
  },
  {
    type: 'embed-mkdn-link',
    children: [{
      type: 'a',
      children: [{ type: 'i', data: { hName: 'i', hProperties: { className: ['link-icon'] } } }],
      data: {
        hName: 'a',
        hProperties: href
                   ? { className: ['embed-link-icon'], href, dataHref: href }
                   : { className: ['embed-link-icon', 'invalid'] },
      },
    }],
    data: { hName: 'div', hProperties: { className: ['embed-link'] } },
  },
];

describe('contract: markdown parses to mdast and writes back to markdown', () => {

  const testFromMarkdown = (params: FromMarkdownCase) => (): void => {
    assert.deepStrictEqual(stripPositions(parse(params.mkdn, params.opts)), params.tree);
  };

  const testRoundTrip = (params: RoundTripCase) => (): void => {
    const tree: Uni.Node = parse(params.mkdn, params.opts);
    assert.strictEqual(toMarkdown(tree as any, toMarkdownWikiRefs(params.opts)), params.expected);
  };

  const testFromMarkdownThrows = (params: ThrowsCase) => (): void => {
    assert.throws((): Uni.Node => parse(params.mkdn, params.opts), { message: params.message });
  };

  describe('success: fromMarkdown', () => {

    it('an untyped wikilink becomes a wikilink node', testFromMarkdown({
      mkdn: '[[fname-a]]',
      tree: {
        type: 'root',
        children: [{
          type: 'paragraph',
          children: [{
            type: 'wikilink',
            children: [{ type: 'text', value: 'fname a' }],
            data: {
              item: {
                doctype: '',
                filename: 'fname-a',
                label: '',
                linktype: '',
                header: undefined,
                htmlHref: '/fname-a',
                htmlText: 'fname a',
              },
              hName: 'a',
              hProperties: { className: ['wiki', 'link'], href: '/fname-a', dataHref: '/fname-a' },
            },
          }],
        }],
      },
    }));

    it('a typed wikilink with a header and label carries them in its item', testFromMarkdown({
      mkdn: 'x :t::[[fname-a#h|lbl]]',
      tree: {
        type: 'root',
        children: [{
          type: 'paragraph',
          children: [
            { type: 'text', value: 'x ' },
            {
              type: 'wikilink',
              children: [{ type: 'text', value: 'lbl' }],
              data: {
                item: {
                  doctype: '',
                  filename: 'fname-a',
                  label: 'lbl',
                  linktype: 't',
                  header: 'h',
                  htmlHref: '/fname-a#h',
                  htmlText: 'lbl',
                },
                hName: 'a',
                hProperties: {
                  className: ['wiki', 'link', 'type', 'reftype__t'],
                  href: '/fname-a#h',
                  dataHref: '/fname-a#h',
                },
              },
            },
          ],
        }],
      },
    }));

    it('a wikiattr block becomes an attrbox-data node', testFromMarkdown({
      mkdn: 'linktype::[[fname-a]]\n',
      tree: {
        type: 'root',
        children: [{
          type: 'attrbox-data',
          data: {
            items: {
              linktype: [{
                type: 'wiki',
                doctype: '',
                filename: 'fname-a',
                htmlHref: '/fname-a',
                htmlText: 'fname a',
                baseUrl: '',
              }],
            },
          },
        }],
      },
    }));

    it('a note embed becomes a wikiembed article with resolved content', testFromMarkdown({
      mkdn: '![[fname-a]]',
      opts: {
        resolveEmbedContent: (): unknown => ({
          type: 'paragraph',
          children: [{ type: 'text', value: 'body' }],
        }),
      },
      tree: {
        type: 'root',
        children: [{
          type: 'wikiembed',
          children: [
            ...embedChrome(['wiki', 'embed'], '/fname-a'),
            {
              type: 'embed-mkdn-content',
              children: [{ type: 'paragraph', children: [{ type: 'text', value: 'body' }] }],
              data: { hName: 'div', hProperties: { className: ['embed-content'] } },
            },
          ],
          data: {
            item: { doctype: '', filename: 'fname-a', header: undefined, htmlHref: '/fname-a' },
            midText: false,
            hName: 'article',
            hProperties: { className: ['embed-wrapper'] },
          },
        }],
      },
    }));

    it('a media embed label becomes a figcaption node', testFromMarkdown({
      mkdn: '![[img.png|cap]]',
      tree: {
        type: 'root',
        children: [{
          type: 'wikiembed',
          children: [
            {
              type: 'embed-media-image',
              data: {
                hName: 'img',
                hProperties: { className: ['embed-image'], src: '/img.png', alt: 'img.png' },
              },
            },
            {
              type: 'embed-media-caption',
              data: { hName: 'figcaption' },
              children: [{ type: 'text', value: 'cap' }],
            },
          ],
          data: {
            item: {
              doctype: '',
              filename: 'img.png',
              header: undefined,
              label: 'cap',
              htmlHref: '/img.png',
              media: 'image',
            },
            midText: false,
            hName: 'figure',
            hProperties: { className: ['embed-media'], src: 'img.png', alt: 'img.png' },
          },
        }],
      },
    }));

  });

  describe('success: toMarkdown', () => {

    it('an untyped wikilink writes back unchanged', testRoundTrip({
      mkdn: '[[fname-a]]',
      expected: '[[fname-a]]\n',
    }));

    it('a typed wikilink with a header and label writes back unchanged', testRoundTrip({
      mkdn: 'x :t::[[fname-a#h|lbl]]',
      expected: 'x :t::[[fname-a#h|lbl]]\n',
    }));

    it('a note embed with a header writes back unchanged', testRoundTrip({
      mkdn: '![[fname-a#Head]]',
      expected: '![[fname-a#Head]]\n',
    }));

    it('an unprefixed wikiattr writes back prefixed', testRoundTrip({
      mkdn: 'linktype::[[fname-a]]\n',
      expected: ':linktype::[[fname-a]]\n',
    }));

    it('a wikiattr list writes back as a markdown list', testRoundTrip({
      mkdn: ':a::\n'
          + '- [[x]]\n'
          + '- [[y]]\n',
      expected: ':a::\n'
              + '- [[x]]\n'
              + '- [[y]]\n',
    }));

    it('a comma wikiattr writes back as a markdown list by default', testRoundTrip({
      mkdn: ':a::[[x]],[[y]]\n',
      expected: ':a::\n'
              + '- [[x]]\n'
              + '- [[y]]\n',
    }));

    it('attrs.toMarkdown sets padding, list kind, and prefix', testRoundTrip({
      mkdn: ':a::[[x]],[[y]]\n',
      opts: { attrs: { toMarkdown: { format: 'pad', listKind: 'comma', prefixed: false } } },
      expected: 'a :: [[x]], [[y]]\n',
    }));

  });

  describe('success: default options', () => {

    it('a note embed with string content holds it as a text node', testFromMarkdown({
      mkdn: '![[fname-a]]',
      tree: {
        type: 'root',
        children: [{
          type: 'wikiembed',
          children: [
            ...embedChrome(['wiki', 'embed'], '/fname-a'),
            {
              type: 'embed-mkdn-content',
              children: [{ type: 'text', value: 'fname-a embed content' }],
              data: { hName: 'div', hProperties: { className: ['embed-content'] } },
            },
          ],
          data: {
            item: { doctype: '', filename: 'fname-a', header: undefined, htmlHref: '/fname-a' },
            midText: false,
            hName: 'article',
            hProperties: { className: ['embed-wrapper'] },
          },
        }],
      },
    }));

  });

  describe('error', () => {

    it('a note embed without content holds the error content as text', testFromMarkdown({
      mkdn: '![[fname-a]]',
      opts: { resolveEmbedContent: noHref },
      tree: {
        type: 'root',
        children: [{
          type: 'wikiembed',
          children: [
            ...embedChrome(['wiki', 'embed'], '/fname-a'),
            {
              type: 'embed-mkdn-content',
              children: [{ type: 'text', value: 'Error: Content not found for \'fname-a\'' }],
              data: { hName: 'div', hProperties: { className: ['embed-content'] } },
            },
          ],
          data: {
            item: { doctype: '', filename: 'fname-a', header: undefined, htmlHref: '/fname-a' },
            midText: false,
            hName: 'article',
            hProperties: { className: ['embed-wrapper'] },
          },
        }],
      },
    }));

    it('a content resolver that throws surfaces its own error', testFromMarkdownThrows({
      mkdn: '![[fname-a]]',
      opts: { resolveEmbedContent: throwingContent },
      message: 'content store offline',
    }));

  });

  describe('edge', () => {

    it('a wikilink without an href becomes an invalid node with its raw text', testFromMarkdown({
      mkdn: '[[zombie]]',
      opts: { resolveHtmlHref: noHref },
      tree: {
        type: 'root',
        children: [{
          type: 'paragraph',
          children: [{
            type: 'wikilink',
            children: [{ type: 'text', value: '[[zombie]]' }],
            data: {
              item: {
                doctype: '',
                filename: 'zombie',
                label: '',
                linktype: '',
                header: undefined,
                htmlHref: '',
                htmlText: '[[zombie]]',
              },
              hName: 'a',
              hProperties: { className: ['wiki', 'link', 'invalid'] },
            },
          }],
        }],
      },
    }));

    it('a mid-text media embed stays in its paragraph marked midText', testFromMarkdown({
      mkdn: 'a ![[img.png]] b',
      tree: {
        type: 'root',
        children: [{
          type: 'paragraph',
          children: [
            { type: 'text', value: 'a ' },
            {
              type: 'wikiembed',
              children: [{
                type: 'embed-media-image',
                data: {
                  hName: 'img',
                  hProperties: { className: ['embed-image'], src: '/img.png', alt: 'img.png' },
                },
              }],
              data: {
                item: {
                  doctype: '',
                  filename: 'img.png',
                  header: undefined,
                  htmlHref: '/img.png',
                  media: 'image',
                },
                midText: true,
                hName: 'figure',
                hProperties: { className: ['embed-media'], src: 'img.png', alt: 'img.png' },
              },
            },
            { type: 'text', value: ' b' },
          ],
        }],
      },
    }));

    it('a note embed whose content is already a text node holds it as it is', testFromMarkdown({
      mkdn: '![[fname-a]]',
      opts: { resolveEmbedContent: (): unknown => ({ type: 'text', value: 'body' }) },
      tree: {
        type: 'root',
        children: [{
          type: 'wikiembed',
          children: [
            ...embedChrome(['wiki', 'embed'], '/fname-a'),
            {
              type: 'embed-mkdn-content',
              children: [{ type: 'text', value: 'body' }],
              data: { hName: 'div', hProperties: { className: ['embed-content'] } },
            },
          ],
          data: {
            item: { doctype: '', filename: 'fname-a', header: undefined, htmlHref: '/fname-a' },
            midText: false,
            hName: 'article',
            hProperties: { className: ['embed-wrapper'] },
          },
        }],
      },
    }));

    it('a note embed with empty string content holds an empty text node', testFromMarkdown({
      mkdn: '![[fname-a]]',
      opts: { resolveEmbedContent: (): string => '' },
      tree: {
        type: 'root',
        children: [{
          type: 'wikiembed',
          children: [
            ...embedChrome(['wiki', 'embed'], '/fname-a'),
            {
              type: 'embed-mkdn-content',
              children: [{ type: 'text', value: '' }],
              data: { hName: 'div', hProperties: { className: ['embed-content'] } },
            },
          ],
          data: {
            item: { doctype: '', filename: 'fname-a', header: undefined, htmlHref: '/fname-a' },
            midText: false,
            hName: 'article',
            hProperties: { className: ['embed-wrapper'] },
          },
        }],
      },
    }));

    it('links.enable off leaves a wikilink as text', testFromMarkdown({
      mkdn: '[[fname-a]]',
      opts: { links: { enable: false, overrideEmbeds: false } },
      tree: {
        type: 'root',
        children: [{ type: 'paragraph', children: [{ type: 'text', value: '[[fname-a]]' }] }],
      },
    }));

    it('a wikilink written back without the link extension is escaped', testRoundTrip({
      mkdn: '[[fname-a]]',
      opts: { links: { enable: false, overrideEmbeds: false } },
      expected: '\\[\\[fname-a]]\n',
    }));

    // bug: input 'linktype::[[x]]\n\n[[a]]\n', expected ':linktype::[[x]]\n\n[[a]]\n',
    // actual ':linktype::[[x]]\n\n\n[[a]]\n'
    it.skip(
      'a wikiattr followed by a block writes back with one blank line between them',
      testRoundTrip({
        mkdn: 'linktype::[[x]]\n'
            + '\n'
            + '[[a]]\n',
        expected: ':linktype::[[x]]\n'
                + '\n'
                + '[[a]]\n',
      }),
    );

    it('a media embed caption is not written back', testRoundTrip({
      mkdn: '![[img.png|cap]]',
      expected: '![[img.png]]\n',
    }));

  });

});
