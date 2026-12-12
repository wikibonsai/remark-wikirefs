import assert from 'node:assert/strict';
import type * as Uni from 'unist';

import * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';

import type { AttrGroupNode, WikiAttrCssNames } from '../../src';
import {
  addWikiAttrVal,
  buildWikiAttrNode,
  initWikiAttrBox,
} from '../../src';


interface InitCase {
  tree: Uni.Node;
  opts?: Partial<wikirefsExtension.WikiRefsOptions>;
  expected: unknown;
}

interface EnrichCase {
  tree: Uni.Node;
  opts?: Partial<wikirefsExtension.WikiRefsOptions>;
  enriched: unknown;
}

interface BuildCase {
  item: wikirefsExtension.WikiAttrData;
  expected: unknown;
}

const CSS: WikiAttrCssNames = {
  attr: 'attr',
  wiki: 'wiki',
  invalid: 'invalid',
  doctype: 'doctype__',
};

const item = (
  filename: string,
  htmlHref: string,
  htmlText: string,
  doctype: string = '',
): wikirefsExtension.WikiAttrData => ({
  type: 'wiki',
  doctype,
  filename,
  htmlHref,
  htmlText,
  baseUrl: '',
});

const dataNode = (items: Record<string, wikirefsExtension.WikiAttrData[]>): Uni.Node => ({
  type: 'attrbox-data',
  data: { items },
} as Uni.Node);

const camlVal = (child: unknown): unknown => ({ type: 'attr-val', children: child ? [child] : [] });

describe('attrbox builders', () => {

  const testInit = (params: InitCase) => (): void => {
    assert.deepStrictEqual(initWikiAttrBox(params.tree, params.opts), params.expected);
  };

  const testEnrich = (params: EnrichCase) => (): void => {
    assert.strictEqual(initWikiAttrBox(params.tree, params.opts), undefined);
    assert.deepStrictEqual(params.tree, params.enriched);
  };

  const testBuild = (params: BuildCase) => (): void => {
    assert.deepStrictEqual(buildWikiAttrNode(params.item, CSS), params.expected);
  };

  describe('initWikiAttrBox', () => {

    it('a tree without attr data has no attrbox', testInit({
      tree: { type: 'root', children: [{ type: 'paragraph', children: [] }] } as Uni.Node,
      expected: undefined,
    }));

    it('attr data under one key from separate nodes merges into one group', testInit({
      tree: {
        type: 'root',
        children: [
          dataNode({ a: [item('x', '/x', 'x')] }),
          dataNode({ a: [item('y', '/y', 'y')] }),
        ],
      } as Uni.Node,
      expected: {
        type: 'attrbox',
        children: [{
          type: 'attrbox-list',
          children: [{
            type: 'attr-group',
            children: [
              {
                type: 'attr-key',
                children: [{ type: 'text', value: 'a' }],
                data: { hName: 'dt', hProperties: { className: ['reftype__a'] } },
              },
              {
                type: 'attr-val',
                children: [{
                  type: 'wikiattr',
                  children: [{ type: 'text', value: 'x' }],
                  data: {
                    hName: 'a',
                    hProperties: { className: ['attr', 'wiki'], href: '/x', dataHref: '/x' },
                  },
                }],
                data: { hName: 'dd' },
              },
              {
                type: 'attr-val',
                children: [{
                  type: 'wikiattr',
                  children: [{ type: 'text', value: 'y' }],
                  data: {
                    hName: 'a',
                    hProperties: { className: ['attr', 'wiki'], href: '/y', dataHref: '/y' },
                  },
                }],
                data: { hName: 'dd' },
              },
            ],
            data: { hName: 'div', hProperties: { className: ['attr-item'] } },
          }],
          data: { hName: 'dl' },
        }],
        data: {
          items: { a: [item('x', '/x', 'x'), item('y', '/y', 'y')] },
          hName: 'aside',
          hProperties: { className: ['attrbox'] },
        },
      },
    }));

    it('an existing attrbox has its wiki values resolved in place', testEnrich({
      tree: {
        type: 'root',
        children: [{
          type: 'attrbox',
          children: [camlVal({ type: 'wiki', children: [{ type: 'text', value: '[[fname-a]]' }] })],
        }],
      } as Uni.Node,
      opts: { resolveDocType: (): string => 'Doc Type' },
      enriched: {
        type: 'root',
        children: [{
          type: 'attrbox',
          children: [camlVal({
            type: 'wikiattr',
            children: [{ type: 'text', value: 'fname a' }],
            data: {
              hName: 'a',
              hProperties: {
                className: ['attr', 'wiki', 'doctype__doc-type'],
                href: '/fname-a',
                dataHref: '/fname-a',
              },
            },
          })],
        }],
      },
    }));

    it('an existing attrbox wiki value without an href resolves invalid', testEnrich({
      tree: {
        type: 'root',
        children: [{
          type: 'attrbox',
          children: [camlVal({ type: 'wiki', children: [{ type: 'text', value: '[[zombie]]' }] })],
        }],
      } as Uni.Node,
      opts: { resolveHtmlHref: (): undefined => undefined },
      enriched: {
        type: 'root',
        children: [{
          type: 'attrbox',
          children: [camlVal({
            type: 'wikiattr',
            children: [{ type: 'text', value: '[[zombie]]' }],
            data: { hName: 'a', hProperties: { className: ['attr', 'wiki', 'invalid'] } },
          })],
        }],
      },
    }));

    it('an existing attrbox leaves non-wiki and empty values alone', testEnrich({
      tree: {
        type: 'root',
        children: [{
          type: 'attrbox',
          children: [
            camlVal({ type: 'string', children: [{ type: 'text', value: 'x' }] }),
            camlVal(undefined),
            camlVal({ type: 'wiki', children: [{ type: 'text', value: '[[]]' }] }),
          ],
        }],
      } as Uni.Node,
      enriched: {
        type: 'root',
        children: [{
          type: 'attrbox',
          children: [
            camlVal({ type: 'string', children: [{ type: 'text', value: 'x' }] }),
            camlVal(undefined),
            camlVal({ type: 'wiki', children: [{ type: 'text', value: '[[]]' }] }),
          ],
        }],
      },
    }));

  });

  describe('buildWikiAttrNode', () => {

    it('a resolved item builds an anchor with its text and href', testBuild({
      item: item('fname-a', '/fname-a', 'title a'),
      expected: {
        type: 'wikiattr',
        children: [{ type: 'text', value: 'title a' }],
        data: {
          hName: 'a',
          hProperties: { className: ['attr', 'wiki'], href: '/fname-a', dataHref: '/fname-a' },
        },
      },
    }));

    it('a doctype adds a slugified doctype class', testBuild({
      item: item('fname-a', '/fname-a', 'title a', 'Doc Type'),
      expected: {
        type: 'wikiattr',
        children: [{ type: 'text', value: 'title a' }],
        data: {
          hName: 'a',
          hProperties: {
            className: ['attr', 'wiki', 'doctype__doc-type'],
            href: '/fname-a',
            dataHref: '/fname-a',
          },
        },
      },
    }));

    it('an item without text shows its filename', testBuild({
      item: item('fname-a', '/fname-a', ''),
      expected: {
        type: 'wikiattr',
        children: [{ type: 'text', value: 'fname-a' }],
        data: {
          hName: 'a',
          hProperties: { className: ['attr', 'wiki'], href: '/fname-a', dataHref: '/fname-a' },
        },
      },
    }));

    it('an item without an href builds an invalid node with brackets', testBuild({
      item: item('zombie', '', ''),
      expected: {
        type: 'wikiattr',
        children: [{ type: 'text', value: '[[zombie]]' }],
        data: { hName: 'a', hProperties: { className: ['attr', 'wiki', 'invalid'] } },
      },
    }));

  });

  describe('addWikiAttrVal', () => {

    it('appends a dd wrapping the item anchor', (): void => {
      const group: AttrGroupNode = {
        type: 'attr-group',
        children: [],
        data: { hName: 'div' },
      } as unknown as AttrGroupNode;
      const fullOpts: any = {
        ...wikirefsExtension.defaultsWikiRefs(),
        ...wikirefsExtension.defaultsWikiAttrs(),
        cssNames: {
          ...wikirefsExtension.defaultsWikiRefs().cssNames,
          ...wikirefsExtension.defaultsWikiAttrs().cssNames,
        },
      };
      addWikiAttrVal(group, 'a', item('x', '/x', 'x'), fullOpts);
      assert.deepStrictEqual(group, {
        type: 'attr-group',
        children: [{
          type: 'attr-val',
          children: [{
            type: 'wikiattr',
            children: [{ type: 'text', value: 'x' }],
            data: {
              hName: 'a',
              hProperties: { className: ['attr', 'wiki'], href: '/x', dataHref: '/x' },
            },
          }],
          data: { hName: 'dd' },
        }],
        data: { hName: 'div' },
      });
    });

  });

});
