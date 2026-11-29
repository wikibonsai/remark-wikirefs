import * as Uni from 'unist';
import type {
  ConstructName,
  Context,
  Handle,
  Handlers,
  SafeOptions,
  Options as ToMarkdownExtension,
} from 'mdast-util-to-markdown';
import { safe } from 'mdast-util-to-markdown/lib/util/safe.js';

import type * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';
import * as wikirefs from '@wikibonsai/wikirefs';

import type { WikiEmbedNode } from '../util/types';
import { WIKI } from '../util/const';


/** The toMarkdown extension for wikiembeds: a `wikiembed` node back to `![[filename#header]]`. */
export function toMarkdownWikiEmbeds(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  opts?: Partial<wikirefsExtension.WikiRefsOptions>,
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
      [WIKI.EMBED]: handler as Handle,
    } as Partial<Handlers>,
  };

  function handler(
    node: WikiEmbedNode,
    _: Uni.Parent | null | undefined,
    context: Context,
  ): string {
    const exit: () => void = context.enter('embed-mkdn-wrapper' as ConstructName);
    // init vars
    const nodeFileName: string = safe(
      context,
      node.data.item.filename,
      { before: '[', after: ']' } as SafeOptions,
    );
    const hasHeader: boolean = node.data.item.header != null && node.data.item.header !== '';
    const nodeHeader: string | undefined = hasHeader
                                         ? safe(
                                           context,
                                           node.data.item.header,
                                           { before: '#', after: ']' } as SafeOptions,
                                         )
                                         : undefined;
    let value: string = wikirefs.CONST.MARKER.EMBED + wikirefs.CONST.MARKER.OPEN + nodeFileName;
    if (nodeHeader) {
      value += '#' + nodeHeader;
    }
    value += wikirefs.CONST.MARKER.CLOSE;
    exit();
    return value;
  }
}
