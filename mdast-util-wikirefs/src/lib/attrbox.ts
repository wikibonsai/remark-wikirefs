import type {
  AttrData,
  DefaultsWikiRefs,
  DefaultsWikiAttrs,
  WikiAttrData,
  WikiRefsOptions,
} from 'micromark-extension-wikirefs';
import type {
  AttrBoxNode,
  AttrBoxDataNode,
  AttrBoxTitleNode,
  AttrBoxListNode,
  AttrKeyNode,
  AttrValNode,
  WikiAttrNode,
} from '../util/types';

import { merge } from 'lodash-es';
import * as wikirefs from 'wikirefs';
import * as Uni from 'unist';
import { selectAll } from 'unist-util-select';
import { defaultsWikiRefs, defaultsWikiAttrs } from 'micromark-extension-wikirefs';


export function initWikiAttrBox(tree: Uni.Node, opts?: Partial<WikiRefsOptions>): AttrBoxNode | undefined {
  // options
  const fullOpts: DefaultsWikiRefs & DefaultsWikiAttrs = merge(defaultsWikiRefs(), defaultsWikiAttrs(), opts);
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
          ? fullOpts.resolveDocType(fname)
          : '';
        // find the attrtype from the nearest preceding attr-key sibling
        const parent: any = valNode;
        const groupNode: any = attrVals.length > 0 ? parent : undefined;
        // get attrtype from css class (key slug is the last class)
        const classes: string[] = child.data?.hProperties?.className || [];
        const keySlug: string = classes[classes.length - 1] || '';
        // swap the span node for a wikiattr link node
        const wikiNode: any = {
          type: 'wikiattr',
          children: [{
            type: 'text',
            value: htmlText || fname,
          }],
          data: {
            hName: 'a',
            hProperties: htmlHref
              ? {
                className: (doctype && doctype.length > 0)
                  ? [
                    fullOpts.cssNames.attr,
                    fullOpts.cssNames.wiki,
                    fullOpts.cssNames.reftype + keySlug,
                    fullOpts.cssNames.doctype + doctype.trim().toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''),
                  ]
                  : [
                    fullOpts.cssNames.attr,
                    fullOpts.cssNames.wiki,
                    fullOpts.cssNames.reftype + keySlug,
                  ],
                href: (fullOpts.baseUrl || '') + htmlHref,
                dataHref: (fullOpts.baseUrl || '') + htmlHref,
              }
              : {
                className: [
                  fullOpts.cssNames.attr,
                  fullOpts.cssNames.wiki,
                  fullOpts.cssNames.invalid,
                ],
              },
          },
        };
        // if invalid, wrap filename in [[ ]]
        if (!htmlHref) {
          wikiNode.children[0].value = wikirefs.CONST.MARKER.OPEN + fname + wikirefs.CONST.MARKER.CLOSE;
        }
        valNode.children[0] = wikiNode;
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
//  <span class="attrbox-title">Attributes</span>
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
  fullOpts: DefaultsWikiRefs & DefaultsWikiAttrs,
): AttrBoxNode | undefined {
  // init
  const attrbox: AttrBoxNode = {
    type: 'attrbox',
    children: [] as (AttrBoxTitleNode | AttrBoxListNode)[],
    data: {
      items: {} as AttrData,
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
        data: { hName: 'div', hProperties: { className: ['attr-item'] } },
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
  fullOpts: DefaultsWikiRefs & DefaultsWikiAttrs,
): void {
  const attrType: string | undefined = attrtype ? attrtype : undefined;
  const keyNode: AttrKeyNode = {
    type: 'attr-key',
    children: [{
      type: 'text',
      value: attrType ? attrType : 'attrtype error',
    }],
    data: { hName: 'dt', },
  };
  // add to parent (attr-group div or attrbox-list)
  parent.children.push(keyNode);
}

export function addWikiAttrVal(
  parent: AttrBoxNode | any,
  attrtype: string | undefined,
  wikiVal: WikiAttrData,
  fullOpts: DefaultsWikiRefs & DefaultsWikiAttrs,
): void {
  let wikiNode: WikiAttrNode;
  const valNode: AttrValNode = {
    type: 'attr-val',
    children: [],
    data: { hName: 'dd' },
  };
  // invalid
  if (!wikiVal.htmlHref) {
    wikiNode = {
      type: 'wikiattr',
      children: [{
        type: 'text',
        value: wikirefs.CONST.MARKER.OPEN + wikiVal.filename + wikirefs.CONST.MARKER.CLOSE,
      }],
      data: {
        hName: 'a',
        hProperties: {
          className: [
            fullOpts.cssNames.attr,
            fullOpts.cssNames.wiki,
            fullOpts.cssNames.invalid,
          ],
        },
      },
    };
  // valid
  } else {
    wikiNode = {
      type: 'wikiattr',
      children: [{
        type: 'text',
        value: wikiVal.htmlText ? wikiVal.htmlText : wikiVal.filename,
      }],
      data: {
        hName: 'a',
        hProperties: {
          className: (wikiVal.doctype.length > 0)
          // with doctype
            ? [
              fullOpts.cssNames.attr,
              fullOpts.cssNames.wiki,
              attrtype
                ? fullOpts.cssNames.reftype + attrtype.trim().toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '')
                : fullOpts.cssNames.reftype + 'attrtype-error',
              fullOpts.cssNames.doctype + wikiVal.doctype.trim().toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''),
            ]
            // without doctype
            : [
              fullOpts.cssNames.attr,
              fullOpts.cssNames.wiki,
              attrtype
                ? fullOpts.cssNames.reftype + attrtype.trim().toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '')
                : fullOpts.cssNames.reftype + 'attrtype-error',
            ],
          href: wikiVal.baseUrl + wikiVal.htmlHref,
          dataHref: wikiVal.baseUrl + wikiVal.htmlHref,
        },
      },
    };
  }
  // add wikiattr to attr-val
  valNode.children.push(wikiNode);
  // add to parent (attr-group div or attrbox-list)
  parent.children.push(valNode);
}