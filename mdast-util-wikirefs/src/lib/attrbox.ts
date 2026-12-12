/** attrbox builders: the attrbox node, its keys and values, and the hProperties that render it */
import { defu } from 'defu';
import * as Uni from 'unist';
import { selectAll } from 'unist-util-select';

import * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';
import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';

import type {
  AttrBoxNode,
  AttrBoxDataNode,
  AttrBoxListNode,
  AttrGroupNode,
  AttrKeyNode,
  AttrValNode,
  WikiAttrNode,
} from '../util/types';
import { WIKI } from '../util/const';


/** css class names a wikiattr anchor node carries */
export interface WikiAttrCssNames {
  attr: string;
  wiki: string;
  invalid: string;
  doctype: string;
}

/**
 * folds the tree's `attrbox-data` nodes into one attrbox; enriches a caml attrbox in place instead
 */
export function initWikiAttrBox(
  tree: Uni.Node,
  opts?: wikirefsExtension.WikiRefsOptionOverrides,
): AttrBoxNode | undefined {
  // options
  const fullOpts: wikirefsExtension.FullDefaultsWikiAttrs = defu(
    opts, wikirefsExtension.defaultsWikiAttrs(), wikirefsExtension.defaultsWikiRefs(),
  ) as wikirefsExtension.FullDefaultsWikiAttrs;
  // todo: should i be making node assertions...?
  //       https://github.com/syntax-tree/unist-util-is#isnode-test-index-parent-context
  // test for primitive caml attrs
  const existingAttrboxes: any[] = selectAll('attrbox', tree) as any[];
  const hasAttrbox: boolean = existingAttrboxes.length !== 0;
  if (hasAttrbox) {
    // enrich existing attrbox's wiki value nodes in place
    for (const attrbox of existingAttrboxes) {
      // walk attr-val nodes and swap unresolved wiki spans for resolved wiki links
      const attrVals: any[] = selectAll('attr-val', attrbox) as any[];
      for (const valNode of attrVals) {
        if (!valNode.children || valNode.children.length === 0) { continue; }
        const child: any = valNode.children[0];
        if (child.type !== 'wiki') { continue; }
        // extract filename from the text content (strip [[ ]])
        const textNode: any = child.children?.[0];
        const rawText: string = textNode?.value || '';
        const fname: string = rawText.replace(/^\[\[/, '').replace(/\]\]$/, '');
        if (!fname) { continue; }
        // resolve href/text using wikirefs options
        const htmlHref: string | undefined = fullOpts.resolveHtmlHref
                                           ? fullOpts.resolveHtmlHref(fname)
                                           : undefined;
        const htmlText: string | undefined = fullOpts.resolveHtmlText
                                           ? fullOpts.resolveHtmlText(fname)
                                           : undefined;
        const doctype: string | undefined = fullOpts.resolveDocType
                                          ? (fullOpts.resolveDocType(fname) ?? '')
                                          : '';
        // swap the span node for a resolved wikiattr link node
        const item: wikirefsExtension.WikiAttrData = {
          type: 'wiki',
          doctype: doctype ?? '',
          filename: fname,
          htmlHref: htmlHref ?? '',
          htmlText: htmlText ?? '',
          baseUrl: fullOpts.baseUrl || '',
        };
        valNode.children[0] = buildWikiAttrNode(item, fullOpts.cssNames);
      }
    }
    return undefined;
  } else {
    // extract attr data nodes
    const attrDataNodes: AttrBoxDataNode[] = selectAll('attrbox-data', tree) as AttrBoxDataNode[];
    // extract attr data
    const attrData: any = attrDataNodes.reduce((acc: any, node: AttrBoxDataNode) => {
      Object.entries(node.data.items).forEach(([key, value]) => {
        if (acc[key]) {
          acc[key] = acc[key].concat(value);
        } else {
          acc[key] = value;
        }
      });
      return acc;
    }, {});
    // build attrbox and return
    return (Object.keys(attrData).length > 0)
         ? buildWikiAttrBox(attrData, fullOpts)
         : undefined;
  }
}

// the example anchors read as one line each
/* eslint-disable hard/max-len, @stylistic/max-len */

// hProperties are meant to build an element like this:
//
// <aside class="attrbox">
//    <dl>
//      <dt>attrtype</dt>
//        <dd><a class="attr wiki reftype__attrtype doctype__doctype" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a></dd>
//        <dd><a class="attr wiki reftype__attrtype doctype__doctype" href="/tests/fixtures/fname-b" data-href="/tests/fixtures/fname-b">title b</a></dd>
//        <dd><a class="attr wiki reftype__attrtype doctype__doctype" href="/tests/fixtures/fname-c" data-href="/tests/fixtures/fname-c">title c</a></dd>
//        ...
//    </dl>
// </aside>
/* eslint-enable hard/max-len, @stylistic/max-len */

// rehype properties:
// https://github.com/rehypejs/rehype
// https://github.com/syntax-tree/mdast-util-to-hast

/** builds an `attrbox` node (hName 'aside') from merged attr data */
export function buildWikiAttrBox(
  attrData: any,
  fullOpts: wikirefsExtension.FullDefaultsWikiAttrs,
): AttrBoxNode | undefined {
  // init
  const attrbox: AttrBoxNode = {
    type: 'attrbox',
    children: [] as AttrBoxListNode[],
    data: {
      items: {} as wikirefsExtension.AttrData,
      hName: 'aside',
      hProperties: {
        className: [ fullOpts.cssNames.attrbox ],
      },
    },
  };
  const attrBoxListNode: AttrBoxListNode = {
    type: 'attrbox-list',
    children: [] as (AttrKeyNode | AttrValNode)[],
    data: { hName: 'dl' },
  };
  // construct
  attrbox.children.push(attrBoxListNode);
  // if we have attr items, process them
  if (Object.keys(attrData).length > 0) {
    // copy item data
    attrbox.data.items = { ...attrData };
    // build item hProperties from item data
    for (const [attrtype, items] of Object.entries(attrData)) {
      // create a group node (<div>) to wrap each key + its values
      const groupNode: AttrGroupNode = {
        type: 'attr-group',
        children: [] as (AttrKeyNode | AttrValNode)[],
        data: { hName: 'div', hProperties: { className: [ fullOpts.cssNames.attrItem ] } },
      };
      attrBoxListNode.children.push(groupNode);
      addWikiAttrKey(groupNode, attrtype, fullOpts);
      for (const item of items as unknown as any) {
        addWikiAttrVal(groupNode, attrtype, item, fullOpts);
      }
    }
  }

  return attrbox;
}

/** appends an `attr-key` node (hName 'dt') for `attrtype` to `parent` */
export function addWikiAttrKey(
  parent: AttrGroupNode | AttrBoxListNode,
  attrtype: string | undefined,
  fullOpts: wikirefsExtension.FullDefaultsWikiAttrs,
): void {
  const attrType: string | undefined = attrtype ? attrtype : undefined;
  // the attrtype's class rides the dt (dt = relation color, dd > a = target
  // color, mirroring the graph); see wikirefs-spec
  const keyNode: AttrKeyNode = {
    type: 'attr-key',
    children: [{
      type: 'text',
      value: attrType ? attrType : 'attrtype error',
    }],
    data: {
      hName: 'dt',
      hProperties: attrType
                 ? { className: [fullOpts.cssNames.reftype + twine.slugify(attrType)] }
                 : undefined,
    },
  };
  // add to parent (attr-group div or attrbox-list)
  parent.children.push(keyNode);
}

/**
 * builds the `wikiattr` anchor node (hName 'a') for
 * one resolved attr item; shared with mdast-util-caml
 */
export function buildWikiAttrNode(
  item: wikirefsExtension.WikiAttrData,
  cssNames: WikiAttrCssNames,
): WikiAttrNode {
  // invalid: no href, keep the [[brackets]]
  if (!item.htmlHref) {
    return {
      type: WIKI.ATTR,
      children: [{
        type: 'text',
        value: wikirefs.CONST.MARKER.OPEN + item.filename + wikirefs.CONST.MARKER.CLOSE,
      }],
      data: {
        hName: 'a',
        hProperties: {
          className: [cssNames.attr, cssNames.wiki, cssNames.invalid],
        },
      },
    } as WikiAttrNode;
  }
  // valid: NO reftype__ on the anchor, the attrtype's class lives on the <dt>
  // (see addWikiAttrKey); attr anchors carry structure + doctype only
  const className: string[] = [
    cssNames.attr,
    cssNames.wiki,
  ];
  if (item.doctype && item.doctype.length > 0) {
    className.push(cssNames.doctype + twine.slugify(item.doctype));
  }
  return {
    type: WIKI.ATTR,
    children: [{
      type: 'text',
      value: item.htmlText ? item.htmlText : item.filename,
    }],
    data: {
      hName: 'a',
      hProperties: {
        className,
        href: item.baseUrl + item.htmlHref,
        dataHref: item.baseUrl + item.htmlHref,
      },
    },
  } as WikiAttrNode;
}

/** appends an `attr-val` node (hName 'dd') wrapping the item's wikiattr anchor to `parent` */
export function addWikiAttrVal(
  parent: AttrGroupNode | AttrBoxListNode,
  attrtype: string | undefined,
  wikiVal: wikirefsExtension.WikiAttrData,
  fullOpts: wikirefsExtension.FullDefaultsWikiAttrs,
): void {
  const wikiNode: WikiAttrNode = buildWikiAttrNode(wikiVal, fullOpts.cssNames);
  const valNode: AttrValNode = {
    type: 'attr-val',
    children: [wikiNode],
    data: { hName: 'dd' },
  };
  // add to parent (attr-group div or attrbox-list)
  parent.children.push(valNode);
}
