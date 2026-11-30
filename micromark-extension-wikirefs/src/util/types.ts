// options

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

export interface OptAttr {
  enable: boolean;
  render: boolean;
  title: string;
}

export interface OptLink {
  enable: boolean;
  overrideEmbeds: boolean;
}

export interface OptEmbed {
  enable: boolean;
  title: string;
  errorContent: string;
}

// 'mdast-toMarkdown'
export interface OptAttrToMkdn extends OptAttr {
  toMarkdown: Partial<OptToMarkdown>;
}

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
  // header-level existence: false = valid file, invalid header (render the invalid
  // header span); true/undefined = render unchanged (no index truth — never guess).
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

export type AttrData = {
  [key: string]: WikiAttrData[];
};

// same in remark-caml
// todo: link
export interface AttrDataItem {
  type: string;
}

export interface WikiAttrData extends AttrDataItem {
  type: 'wiki';
  doctype: string;
  filename: string;
  htmlHref: string;
  htmlText: string;
  baseUrl: string; // this is so remark-caml plugins can rebuild baseUrl + href
}

export type WikiLinkData = {
  doctype: string;
  filename: string;
  header: string | undefined;
  linktype: string;
  label: string | undefined;
  htmlHref: string;
  htmlText: string;
};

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
