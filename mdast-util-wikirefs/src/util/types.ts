/** the mdast node types for wikiattrs, wikilinks and wikiembeds */
// from: https://github.com/syntax-tree/mdast-util-to-hast#types
import * as Uni from 'unist';

import type * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';


// Add custom data tracked to turn markdown into a tree.
declare module 'mdast-util-from-markdown' {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface CompileData {
    /**
     * track the current attribute key
     */
    curKey?: string;
  }
}

// a note on duplicate node data:
//
// it might feel like some data properties commit data duplicatation
// (because they do), but this is intentional.
//
// the 'item' data property provides the end-user with a more direct means of
// inspecting the shape of the wikiref data, as opposed to sifting through
// html properties (hName, hProperties, hChildren...) to figure it out.

// attrs / wikiattr

// note: this node simply holds data from markdown caml-attributes,
//       which is used to build the html attrbox
export interface AttrBoxDataNode extends Uni.Data {
  type: 'attrbox-data';
  data: {
    items: wikirefsExtension.AttrData;
  }
}

/** the rendered attrbox: an `aside` holding the attrs' `dl`, with the attr data in `items` */
export interface AttrBoxNode extends Uni.Parent {
  type: 'attrbox';
  children: AttrBoxListNode[];
  data: {
    items: wikirefsExtension.AttrData;
    // rehype properties
    hName: 'aside';
    hProperties: any;
  };
}

/** a `div` grouping attr keys and values */
export interface AttrGroupNode extends Uni.Parent {
  type: 'attr-group';
  children: (AttrKeyNode | AttrValNode)[];
  data: {
    hName: 'div';
    hProperties?: {
      className?: string[];
    };
  };
}

/** the attrbox's `dl` of attr keys, values and groups */
export interface AttrBoxListNode extends Uni.Parent {
  type: 'attrbox-list';
  children: (AttrKeyNode | AttrValNode | AttrGroupNode)[];
  data: {
    hName: 'dl';
  };
}

/** an attr type, rendered as a `dt` */
export interface AttrKeyNode extends Uni.Parent {
  type: 'attr-key';
  children: any[]; // text node: https://github.com/syntax-tree/mdast#text
  data: {
    hName: 'dt';
    /** the attrtype's class (reftype__<slug>): the dt wears the type's color */
    hProperties?: { className: string[] };
  }
}

/** an attr value, rendered as a `dd` */
export interface AttrValNode extends Uni.Parent {
  type: 'attr-val';
  // ...or caml's 'AttrDataPrimitive' (using 'any' to avoid importing caml)
  children: (WikiAttrNode | any)[];
  data: {
    hName: 'dd';
  }
}

// wikiref nodes

/** a wiki attr value, rendered as an `a` */
export interface WikiAttrNode extends Uni.Parent {
  type: 'wikiattr';
  children: any[]; // text node: https://github.com/syntax-tree/mdast#text
  data: {
    // 'item' data stored in top-level 'AttrBoxNode'
    hName: 'a';
    hProperties: any | null;
  };
}

// wikilink

/** a wikilink, rendered as an `a`, with its resolved data in `item` */
export interface WikiLinkNode extends Uni.Parent {
  type: 'wikilink';
  children: any[]; // text node: https://github.com/syntax-tree/mdast#text
  data: {
    item: wikirefsExtension.WikiLinkData;
    hName: 'a';
    hProperties: any | null;
  };
}

// wikiembed

// markdown

// abstract node
//
// the wikiembed node IS the block element: <article class="embed-wrapper"> for a
// note (markdown) embed, or <figure class="embed-media"> for a media embed. its
// children are the inner divs (title / link / content) or the media element(s).
// `midText` marks an embed that appeared MID-TEXT (an inline `wikiEmbedText`); the
// remark tree-transformer uses it to HOIST the node out of its host paragraph.
export interface WikiEmbedNode extends Uni.Parent {
  type: 'wikiembed',
  children: any[];
  data: {
    item: wikirefsExtension.WikiEmbedData;
    midText?: boolean;
    /** set at exit: 'article' (note) | 'figure' (media) */
    hName?: 'article' | 'figure';
    hProperties?: any;
  }
}

/** a note embed's title `div` */
export interface EmbedMkdnTitleNode extends Uni.Parent {
  type: 'embed-mkdn-title',
  children: any[]; // <a>
  data: {
    hName: 'div',
    hProperties: any | null;
  }
}

/** a note embed's link `div` */
export interface EmbedMkdnLinkNode extends Uni.Parent {
  type: 'embed-mkdn-link';
  children: any[];  // <a>
  data: {
    hName: 'div',
    hProperties: any; // <a>
  };
}

/** a note embed's content `div` */
export interface EmbedMkdnContentNode extends Uni.Parent {
  type: 'embed-mkdn-content',
  children: any[], // embed content...
  data: {
    hName: 'div',
    hProperties: any | null;
  },
}

// media

/** a media embed's `audio` element */
export interface EmbedMediaAudioNode extends Uni.Node {
  type: 'embed-media-audio',
  data: {
    hName: 'audio',
    hProperties: any | null;
  }
}

/** a media embed's `img` element */
export interface EmbedMediaImageNode extends Uni.Node {
  type: 'embed-media-image',
  data: {
    hName: 'img',
    hProperties: any | null;
  }
}

/** a media embed's `video` element */
export interface EmbedMediaVideoNode extends Uni.Node {
  type: 'embed-media-video',
  data: {
    hName: 'video',
    hProperties: any | null;
  }
}
