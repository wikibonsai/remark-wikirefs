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
  AttrKeyNode,
  AttrValNode,
  WikiAttrNode,
} from '../util/types';
import { WIKI } from '../util/const';


export function initWikiAttrBox(tree: Uni.Node, opts?: Partial<wikirefsExtension.WikiRefsOptions>): AttrBoxNode | undefined {
  // options
  const fullOpts: wikirefsExtension.DefaultsWikiRefs & wikirefsExtension.DefaultsWikiAttrs = defu(opts, wikirefsExtension.defaultsWikiAttrs(), wikirefsExtension.defaultsWikiRefs()) as wikirefsExtension.DefaultsWikiRefs & wikirefsExtension.DefaultsWikiAttrs;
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
        // attrtype: the key slug is the last css class on the existing wiki span
        const classes: string[] = child.data?.hProperties?.className || [];
        const keySlug: string = classes[classes.length - 1] || '';
        // swap the span node for a resolved wikiattr link node
        valNode.children[0] = buildWikiAttrNode(
          fname,
          keySlug,
          htmlHref,
          htmlText,
          doctype,
          (fullOpts.baseUrl || ''),
          fullOpts.cssNames,
        );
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

// rehype properties:
// https://github.com/rehypejs/rehype
// https://github.com/syntax-tree/mdast-util-to-hast

export function buildWikiAttrBox(
  attrData: any,
  fullOpts: wikirefsExtension.DefaultsWikiRefs & wikirefsExtension.DefaultsWikiAttrs,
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
      const groupNode: any = {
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

export function addWikiAttrKey(
  parent: AttrBoxNode | any,
  attrtype: string | undefined,
  fullOpts: wikirefsExtension.DefaultsWikiRefs & wikirefsExtension.DefaultsWikiAttrs,
): void {
  const attrType: string | undefined = attrtype ? attrtype : undefined;
  // the attrtype's class rides the dt (dt = relation color, dd > a = target
  // color, mirroring the graph) -- see wikirefs-spec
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

// Canonical wikiattr `<a>` mdast node builder — shared by wikirefs' own attrbox
// building, wikirefs' in-place enrichment of caml attrboxes (initWikiAttrBox),
// and (imported) by mdast-util-caml when the wikirefs plugin is installed. Given
// the resolved href/text/doctype, returns the `wikiattr` node (hName 'a'), or an
// invalid node (no href, brackets kept) when htmlHref is undefined.
export function buildWikiAttrNode(
  filename: string,
  attrtype: string | undefined,
  htmlHref: string | undefined,
  htmlText: string | undefined,
  doctype: string | undefined,
  baseUrl: string,
  cssNames: { attr: string; wiki: string; invalid: string; reftype: string; doctype: string },
): WikiAttrNode {
  const slug = (s: string): string => twine.slugify(s);
  // invalid — no href, keep the [[brackets]]
  if (!htmlHref) {
    return {
      type: WIKI.ATTR,
      children: [{
        type: 'text',
        value: wikirefs.CONST.MARKER.OPEN + filename + wikirefs.CONST.MARKER.CLOSE,
      }],
      data: {
        hName: 'a',
        hProperties: {
          className: [cssNames.attr, cssNames.wiki, cssNames.invalid],
        },
      },
    } as WikiAttrNode;
  }
  // valid — NO reftype__ on the anchor: the attrtype's class lives on the <dt>
  // (see addWikiAttrKey); attr anchors carry structure + doctype only
  const className: string[] = [
    cssNames.attr,
    cssNames.wiki,
  ];
  if (doctype && doctype.length > 0) {
    className.push(cssNames.doctype + slug(doctype));
  }
  return {
    type: WIKI.ATTR,
    children: [{
      type: 'text',
      value: htmlText ? htmlText : filename,
    }],
    data: {
      hName: 'a',
      hProperties: {
        className,
        href: baseUrl + htmlHref,
        dataHref: baseUrl + htmlHref,
      },
    },
  } as WikiAttrNode;
}

export function addWikiAttrVal(
  parent: AttrBoxNode | any,
  attrtype: string | undefined,
  wikiVal: wikirefsExtension.WikiAttrData,
  fullOpts: wikirefsExtension.DefaultsWikiRefs & wikirefsExtension.DefaultsWikiAttrs,
): void {
  const wikiNode: WikiAttrNode = buildWikiAttrNode(
    wikiVal.filename,
    attrtype,
    wikiVal.htmlHref,
    wikiVal.htmlText,
    wikiVal.doctype,
    wikiVal.baseUrl,
    fullOpts.cssNames,
  );
  const valNode: AttrValNode = {
    type: 'attr-val',
    children: [wikiNode],
    data: { hName: 'dd' },
  };
  // add to parent (attr-group div or attrbox-list)
  parent.children.push(valNode);
}
