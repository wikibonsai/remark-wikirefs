import assert from 'node:assert/strict';
import { defu } from 'defu';
import type * as Uni from 'unist';
import { Plugin, Processor, unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';

import type * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';
import { makeMockOptsForRenderOnly } from '@wikibonsai/wikirefs-spec';

import {
  remarkWikiAttrs,
  remarkWikiEmbeds,
  remarkWikiLinks,
  remarkWikiRefs,
} from '../../dist/index.js';


// raw html is text: the syntax extension disables micromark's htmlFlow and htmlText
// constructs, so a tag beside or around a wikiref yields no `html` node and the wikiref
// parses to its own node, the same way the wikirefs index counts it.

/** a raw html case: the plugin, the markdown, the node the wikiref parses to, the html */
interface RawHtmlCase {
  plugin: Plugin;
  mkdn: string;
  /** the mdast node type the wikiref parses to */
  node: string;
  html: string;
}

let mockOpts: Partial<wikirefsExtension.WikiRefsOptions>;

/** every node type in the tree, in document order */
function nodeTypes(node: Uni.Node): string[] {
  const types: string[] = [node.type];
  if ('children' in node) {
    for (const child of (node as Uni.Parent).children) {
      types.push(...nodeTypes(child));
    }
  }
  return types;
}

const testRawHtml = (params: RawHtmlCase) => (): void => {
  // tree: the wikiref node is there, no html node is
  const remark: Processor = unified().use(remarkParse)
    .use(params.plugin, defu({}, mockOpts));
  const tree: Uni.Node = remark.runSync(remark.parse(params.mkdn));
  const types: string[] = nodeTypes(tree);
  assert.ok(
    types.includes(params.node),
    `expected a '${params.node}' node, got ${JSON.stringify(types)}`,
  );
  assert.ok(
    !types.includes('html'),
    `expected no 'html' node, got ${JSON.stringify(types)}`,
  );
  // html: the tag is escaped text, the wikiref renders
  const processor: Processor = unified().use(remarkParse)
    .use(params.plugin, defu({}, mockOpts))
    .use(remarkRehype)
    .use(rehypeStringify);
  const actlHtml: string = String(processor.processSync(params.mkdn));
  assert.strictEqual(
    actlHtml.replace(/\n/g, ''),
    params.html.replace(/\n/g, ''),
  );
};

describe('remark-wikirefs: raw html', () => {

  beforeEach(() => {
    mockOpts = makeMockOptsForRenderOnly();
  });

  context('a tag reads as text and the wikiref beside or inside it parses', () => {

    it('tag line, embed below; the tag escapes and the embed renders', testRawHtml({
      plugin: remarkWikiEmbeds as unknown as Plugin,
      mkdn: '<img-automatic-association>\n'
          + '![[image.png]]\n',
      node: 'wikiembed',
      html: '<p>&#x3C;img-automatic-association></p>\n'
          + '<figure class="embed-media" src="image.png" alt="image.png">'
          +   '<img class="embed-image" src="/tests/fixtures/image.png" alt="image.png">'
          + '</figure>',
    }));

    it('link between div lines; the div escapes and the link renders', testRawHtml({
      plugin: remarkWikiLinks,
      mkdn: '<div>\n'
          + '[[fname-a]]\n'
          + '</div>\n',
      node: 'wikilink',
      html: '<p>&#x3C;div>\n'
          +   '<a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>\n'
          +   '&#x3C;/div></p>',
    }));

    it('link inside a tag attribute; the tag escapes and the link renders', testRawHtml({
      plugin: remarkWikiRefs as unknown as Plugin,
      mkdn: 'a <span title="[[fname-a]]">b</span> c\n',
      node: 'wikilink',
      html: '<p>'
          +   'a &#x3C;span title="'
          +   '<a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
          +     'title a'
          +   '</a>'
          +   '">b&#x3C;/span> c'
          + '</p>',
    }));

    it('tag line, attr below; the tag escapes and the attrbox renders', testRawHtml({
      plugin: remarkWikiAttrs as unknown as Plugin,
      mkdn: '<tag>\n'
          + ':attrtype::[[fname-a]]\n',
      node: 'attrbox',
      html: '<aside class="attrbox">'
          +   '<dl>'
          +     '<div class="attr-item">'
          +       '<dt class="reftype__attrtype">'
          +         'attrtype'
          +       '</dt>'
          +       '<dd>'
          +         '<a class="attr wiki" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
          +           'title a'
          +         '</a>'
          +       '</dd>'
          +     '</div>'
          +   '</dl>'
          + '</aside>\n'
          + '<p>&#x3C;tag></p>',
    }));

  });

});
