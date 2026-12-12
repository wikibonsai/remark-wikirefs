/** mdast utilities for wikirefs: fromMarkdown, toMarkdown, attrbox builders and a node visitor */
// some useful references:
// mdast-util-to-hast: https://github.com/syntax-tree/mdast-util-to-hast
// mdast             : https://github.com/syntax-tree/mdast
// hast              : https://github.com/syntax-tree/hast

// buildMarkdown

export {
  addWikiAttrVal,     // for use in the caml plugin
  buildWikiAttrNode,  // shared wikiattr <a> node builder, consumed by mdast-util-caml
  initWikiAttrBox,
} from './lib/attrbox';

// fromMarkdown

export { fromMarkdownWikiAttrs } from './lib/fromMarkdown-wikiattr';
export { fromMarkdownWikiLinks } from './lib/fromMarkdown-wikilink';
export { fromMarkdownWikiEmbeds } from './lib/fromMarkdown-wikiembed';
export { fromMarkdownWikiRefs } from './lib/fromMarkdown-wikiref';

// toMarkdown

export { toMarkdownWikiAttrs } from './lib/toMarkdown-wikiattr';
export { toMarkdownWikiLinks } from './lib/toMarkdown-wikilink';
export { toMarkdownWikiEmbeds } from './lib/toMarkdown-wikiembed';
export { toMarkdownWikiRefs } from './lib/toMarkdown-wikiref';

// test

export { visitNodeType } from './util/visit';

/**********************************************/
/*** !!! types need to be exported last !!! ***/
/**********************************************/
// ...because 'type' will be applied to other exports otherwise
// (not sure why...)

export type { WikiAttrCssNames } from './lib/attrbox';
export type {
  AttrBoxDataNode,
  AttrBoxListNode,
  AttrBoxNode,
  AttrGroupNode,
  AttrKeyNode,
  AttrValNode,
  EmbedMediaAudioNode,
  EmbedMediaImageNode,
  EmbedMediaVideoNode,
  EmbedMkdnContentNode,
  EmbedMkdnLinkNode,
  EmbedMkdnTitleNode,
  WikiAttrNode,
  WikiEmbedNode,
  WikiLinkNode,
} from './util/types';
