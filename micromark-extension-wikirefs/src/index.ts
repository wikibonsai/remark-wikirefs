/** micromark syntax and html extensions for wikirefs, their option defaults, and their types */
// syntax

export { syntaxWikiAttrs } from './lib/syntax-wikiattr';
export { syntaxWikiLinks } from './lib/syntax-wikilink';
export { syntaxWikiEmbeds } from './lib/syntax-wikiembed';
export { syntaxWikiRefs } from './lib/syntax-wikiref';

// html

export { htmlWikiAttrs } from './lib/html-wikiattr';
export { htmlWikiLinks } from './lib/html-wikilink';
export { htmlWikiEmbeds } from './lib/html-wikiembed';
export { htmlWikiRefs } from './lib/html-wikiref';

// option defaults

export {
  defaultsWikiAttrs,
  defaultsWikiEmbeds,
  defaultsWikiLinks,
  defaultsWikiRefs,
  resolveEmbedContent,
  resolveHtmlHref,
  resolveHtmlText,
} from './util/defaults';
export type {
  DefaultsWikiAttrs,
  DefaultsWikiEmbeds,
  DefaultsWikiLinks,
  DefaultsWikiRefs,
  FullDefaultsWikiAttrs,
  FullDefaultsWikiEmbeds,
  FullDefaultsWikiLinks,
} from './util/defaults';
export { WikiRefToken } from './util/const';

/**********************************************/
/*** !!! types need to be exported last !!! ***/
/**********************************************/
// ...because 'type' will be applied to other exports otherwise
// (not sure why...)

export type {
  AttrData,
  AttrDataItem,
  OptAttr,
  OptAttrOverrides,
  OptAttrToMkdn,
  OptAttrToMkdnOverrides,
  OptCssNameOverrides,
  OptCssNames,
  OptEmbed,
  OptEmbedOverrides,
  OptLink,
  OptLinkOverrides,
  OptToMarkdown,
  OptToMarkdownOverrides,
  WikiAttrData,
  WikiEmbedData,
  WikiLinkData,
  WikiRefsOptionOverrides,
  WikiRefsOptions,
} from './util/types';
