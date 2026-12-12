import * as Uni from 'unist';
import type {
  ConstructName,
  Context,
  Handle,
  SafeOptions,
  Options as ToMarkdownExtension,
} from 'mdast-util-to-markdown';
import { safe } from 'mdast-util-to-markdown/lib/util/safe.js';

import type * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';
import * as wikirefs from '@wikibonsai/wikirefs';

import type { WikiLinkNode } from '../util/types';
import { WIKI } from '../util/const';


/**
 * the toMarkdown extension for wikilinks: a `wikilink`
 * node back to `:linktype::[[filename#header|label]]`
 */
export function toMarkdownWikiLinks(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  opts?: wikirefsExtension.WikiRefsOptionOverrides,
): ToMarkdownExtension {
  return {
    // TODO: I don't fully understand what this does, but I did my
    // best to fill it in based on what I saw in other mdast utils
    // (e.g. https://github.com/syntax-tree/mdast-util-math/blob/main/index.js#L135)
    unsafe: [{
      character: '[',
      inConstruct: ['phrasing', 'label', 'reference'],
    }, {
      character: ']',
      inConstruct: ['label', 'reference'],
    }],
    handlers: {
      // as of (2021-05-07), the typings for Handle do not reflect
      // that the handler will be passed nodes of a specific type

      // note: name should match 'Node.type'
      [WIKI.LINK]: handler as Handle,
      // the invalid-header sibling anchor is RENDER-only; the wikilink node
      // itself serializes the full [[file#header]] text
      wikiHeaderInvalid: ((): string => '') as unknown as Handle,
    } as ToMarkdownExtension['handlers'],
  };

  function handler(
    node: WikiLinkNode,
    _: Uni.Parent | null | undefined,
    context: Context,
  ): string {
    const exit: () => void = context.enter(WIKI.LINK as ConstructName);
    // init vars
    const nodeFileName: string = safe(
      context,
      node.data.item.filename,
      { before: '[', after: ']' } as SafeOptions,
    );
    const nodeLinkType: string = safe(
      context,
      node.data.item.linktype,
      { before: ':', after: ':' } as SafeOptions,
    );
    const nodeLabel: string | undefined = (node.data.item.label && node.data.item.label !== '')
                                        ? safe(
                                          context,
                                          node.data.item.label,
                                          { before: '|', after: ']' } as SafeOptions,
                                        )
                                        : undefined;
    const hasHeader: boolean = node.data.item.header != null && node.data.item.header !== '';
    const nodeHeader: string | undefined = hasHeader
                                         ? safe(
                                           context,
                                           node.data.item.header,
                                           { before: '#', after: ']' } as SafeOptions,
                                         )
                                         : undefined;
    // build string value
    let value: string = '';
    if (nodeLinkType) {
      value += (wikirefs.CONST.MARKER.PREFIX + nodeLinkType + wikirefs.CONST.MARKER.TYPE);
    }
    value += (wikirefs.CONST.MARKER.OPEN + nodeFileName);
    if (nodeHeader) {
      value += '#' + nodeHeader;
    }
    if (nodeLabel) {
      value += wikirefs.CONST.MARKER.LABEL + nodeLabel;
    }
    value += wikirefs.CONST.MARKER.CLOSE;
    exit();
    return value;
  }
}
