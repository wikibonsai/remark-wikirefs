/** the option types and the construct data the html extensions collect */
// options

/** the css class names the html output uses */
export interface OptCssNames {
  // wiki
  wiki: string;
  invalid: string;
  // kinds
  attr: string;
  link: string;
  type: string;
  embed: string;
  header: string;
  // types
  reftype: string;
  doctype: string;
  // attr
  attrbox: string;
  attrItem: string;
  // embed
  embedWrapper: string;
  embedTitle: string;
  embedLink: string;
  linkIcon: string;
  embedContent: string;
  embedLinkIcon: string;
  // media kind
  embedMedia: string;
  embedAudio: string;
  embedImage: string;
  embedPDF: string;
  embedVideo: string;
}

/** wikiattr options; `enable: false` leaves the construct out */
export interface OptAttr {
  enable: boolean;
  render: boolean;
  title: string;
}

/**
 * wikilink options; `enable: false` leaves the construct out, `overrideEmbeds` also claims `![[x]]`
 */
export interface OptLink {
  enable: boolean;
  overrideEmbeds: boolean;
}

/** wikiembed options; `enable: false` leaves the construct out */
export interface OptEmbed {
  enable: boolean;
  title: string;
  errorContent: string;
}

// 'mdast-toMarkdown'
export interface OptAttrToMkdn extends OptAttr {
  toMarkdown: Partial<OptToMarkdown>;
}

/** the markdown format wikiattrs serialize to */
export interface OptToMarkdown {
  format:  'none' | 'pad';// | 'pretty';   // whitespace formatting type
  listKind:  'comma' | 'mkdn';
  prefixed: boolean;                       // colon ':' prefix before linktype text for attr wikilinks
}

// full options for all remark-wikirefs-related plugins
export interface WikiRefsOptions {
  resolveHtmlHref: (fname: string) => string | undefined;
  resolveHtmlText: (fname: string) => string | undefined;
  resolveDocType?: (fname: string) => string | undefined;
  /**
   * header-level existence: false = valid file, invalid header (render the invalid
   * header span); true/undefined = render unchanged (no index truth — never guess)
   */
  resolveMkdnHeader?: (fname: string, header: string) => boolean | undefined;
  // embed-only -- micromark returns html string; mdast + remark returns a string or mdast node
  resolveEmbedContent?: (
    env: any,
    fname: string,
    hText?: string | undefined,
  ) => string | any | undefined;
  baseUrl: string;
  cssNames: Partial<OptCssNames>;
  // wiki kind options
  attrs: Partial<OptAttr | OptAttrToMkdn>;
  links: OptLink;
  embeds: OptEmbed;
}

// construct data types
// (for html and ast)

/** each attr type's wiki values */
export type AttrData = {
  [key: string]: WikiAttrData[];
};

// same in remark-caml
// todo: link
export interface AttrDataItem {
  type: string;
}

/** one resolved wiki attr value */
export interface WikiAttrData extends AttrDataItem {
  type: 'wiki';
  doctype: string;
  filename: string;
  htmlHref: string;
  htmlText: string;
  baseUrl: string; // this is so remark-caml plugins can rebuild baseUrl + href
}

/** one resolved wikilink */
export type WikiLinkData = {
  doctype: string;
  filename: string;
  header: string | undefined;
  linktype: string;
  label: string | undefined;
  htmlHref: string;
  htmlText: string;
};

/** one resolved wikiembed */
export type WikiEmbedData = {
  doctype: string;
  filename: string;
  header: string | undefined;
  media?: string;   // absent = note-embed (markdown is not a media kind)
  htmlHref: string;
};

// micromark-util-types >=1.1 narrowed 'getData'/'setData' to 'keyof CompileData',
// so the compile-data keys this extension stashes must be declared via module
// augmentation (the standard micromark-extension pattern).
declare module 'micromark-util-types' {
  interface CompileData {
    attrStack?: AttrData[];
    curKey?: string;
    WikiLinkStack?: WikiLinkData[];
    WikiEmbedStack?: WikiEmbedData[];
  }
}
