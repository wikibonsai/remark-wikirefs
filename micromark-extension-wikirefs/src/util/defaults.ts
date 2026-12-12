/** the default resolvers and one defaults object per construct */
/*
 * these are option defaults for the remark-wikirefs plugins.
 * they apply to html plugins and mdast plugins.
 *
 * syntax plugins retain their own local defaults since they
 * either have none or are so scant.
 */
import path from 'path';
import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';


/** the shape `defaultsWikiRefs()` returns */
export interface DefaultsWikiRefs {
  resolveHtmlText: (fname: string) => string;
  resolveHtmlHref: (fname: string) => string;
  resolveDocType?: (fname: string) => string;
  resolveMkdnHeader?: (fname: string, header: string) => boolean | undefined;
  baseUrl: string;
  cssNames: {
    // wiki
    wiki: string;
    invalid: string;
    header: string;
    // types
    doctype: string;
  };
  attrs: {
    enable: boolean;
    render: boolean;
  },
  links: {
    enable: boolean;
  },
  embeds: {
    enable: boolean;
  },
}

/** the shape `defaultsWikiAttrs()` returns */
export interface DefaultsWikiAttrs {
  cssNames: {
    // kinds
    attr: string;
    // types
    reftype: string;
    // attr
    attrbox: string;
    attrItem: string;
  };
  attrs: {
    enable: boolean;
    render: boolean;
    title: string;
    toMarkdown: {
      format: string;
      listKind: string;
      prefixed: boolean;
    }
  },
}

/** the shape `defaultsWikiLinks()` returns */
export interface DefaultsWikiLinks {
  cssNames: {
    // kinds
    link: string;
    // types
    type: string;
    reftype: string;
    // attr
    attrbox: string;
  };
  links: {
    enable: boolean;
    overrideEmbeds: boolean;
  };
}

/** the shape `defaultsWikiEmbeds()` returns */
export interface DefaultsWikiEmbeds {
  resolveEmbedContent: (
    env?: unknown,
    fname?: string,
    hText?: string | undefined,
  ) => string | undefined;
  cssNames: {
    // kinds
    embed: string;
    // embed
    embedWrapper: string;
    embedTitle: string;
    embedLink: string;
    embedContent: string;
    embedLinkIcon: string;
    linkIcon: string;
    embedMedia: string;
    embedAudio: string;
    embedImage: string;
    embedVideo: string;
    embedPDF: string;
  };
  embeds: {
    enable: boolean;
    title: string;
    errorContent: string;
  },
}

/** the shape `defaultsWikiAttrs()` layered over `defaultsWikiRefs()` makes */
export interface FullDefaultsWikiAttrs {
  resolveHtmlText: (fname: string) => string;
  resolveHtmlHref: (fname: string) => string;
  resolveDocType?: (fname: string) => string;
  resolveMkdnHeader?: (fname: string, header: string) => boolean | undefined;
  baseUrl: string;
  cssNames: {
    // wiki
    wiki: string;
    invalid: string;
    header: string;
    // kinds
    attr: string;
    // types
    doctype: string;
    reftype: string;
    // attr
    attrbox: string;
    attrItem: string;
  };
  attrs: {
    enable: boolean;
    render: boolean;
    title: string;
    toMarkdown: {
      format: string;
      listKind: string;
      prefixed: boolean;
    };
  };
  links: {
    enable: boolean;
  };
  embeds: {
    enable: boolean;
  };
}

/** the shape `defaultsWikiLinks()` layered over `defaultsWikiRefs()` makes */
export interface FullDefaultsWikiLinks {
  resolveHtmlText: (fname: string) => string;
  resolveHtmlHref: (fname: string) => string;
  resolveDocType?: (fname: string) => string;
  resolveMkdnHeader?: (fname: string, header: string) => boolean | undefined;
  baseUrl: string;
  cssNames: {
    // wiki
    wiki: string;
    invalid: string;
    header: string;
    // kinds
    link: string;
    // types
    doctype: string;
    type: string;
    reftype: string;
    // attr
    attrbox: string;
  };
  attrs: {
    enable: boolean;
    render: boolean;
  };
  links: {
    enable: boolean;
    overrideEmbeds: boolean;
  };
  embeds: {
    enable: boolean;
  };
}

/** the shape `defaultsWikiEmbeds()` layered over `defaultsWikiRefs()` makes */
export interface FullDefaultsWikiEmbeds {
  resolveHtmlText: (fname: string) => string;
  resolveHtmlHref: (fname: string) => string;
  resolveDocType?: (fname: string) => string;
  resolveMkdnHeader?: (fname: string, header: string) => boolean | undefined;
  resolveEmbedContent: (
    env?: unknown,
    fname?: string,
    hText?: string | undefined,
  ) => string | undefined;
  baseUrl: string;
  cssNames: {
    // wiki
    wiki: string;
    invalid: string;
    header: string;
    // kinds
    embed: string;
    // types
    doctype: string;
    // embed
    embedWrapper: string;
    embedTitle: string;
    embedLink: string;
    embedContent: string;
    embedLinkIcon: string;
    linkIcon: string;
    embedMedia: string;
    embedAudio: string;
    embedImage: string;
    embedVideo: string;
    embedPDF: string;
  };
  attrs: {
    enable: boolean;
    render: boolean;
  };
  links: {
    enable: boolean;
  };
  embeds: {
    enable: boolean;
    title: string;
    errorContent: string;
  };
}

// default resolvers

/** default display text for a target: its filename with hyphens as spaces */
export function resolveHtmlText(fname: string): string {
  return fname.replace(/-/g, ' ');
}

/** default href for a target: `/` plus the slugified filename, keeping a media extension */
export function resolveHtmlHref(fname: string): string {
  const extname: string = wikirefs.isMedia(fname) ? path.extname(fname) : '';
  fname = fname.replace(extname, '');
  return '/' + twine.slugify(fname) + extname;
}

/** default embed content: a placeholder string naming the embedded file */
export function resolveEmbedContent(_env?: unknown, fname?: string): string {
  return (fname ?? '') + ' embed content';
}

// default option types and objects

/** defaults shared by every construct: resolvers, `baseUrl`, css names, and the kind toggles */
export function defaultsWikiRefs(): DefaultsWikiRefs {
  return {
    resolveHtmlHref: resolveHtmlHref,
    resolveHtmlText: resolveHtmlText,
    baseUrl: '',
    cssNames: {
      // wiki
      wiki: 'wiki',
      invalid: 'invalid',
      header: 'header',
      // types
      doctype: 'doctype__',
    },
    attrs: {
      enable: true,
      render: true,
    },
    links: {
      enable: true,
    },
    embeds: {
      enable: true,
    },
  };
}

/** wikiattr defaults: attrbox css names and the `attrs` options */
export function defaultsWikiAttrs(): DefaultsWikiAttrs {
  return {
    cssNames: {
      // kinds
      attr: 'attr',
      // types
      reftype: 'reftype__',
      // attr
      attrbox: 'attrbox',
      attrItem: 'attr-item',
    },
    attrs: {
      enable: true,
      render: true,
      title: 'Attributes',
      toMarkdown: {
        format: 'none',
        listKind: 'mkdn',
        prefixed: true,
      },
    },
  };
}

/** wikilink defaults: link css names and the `links` options */
export function defaultsWikiLinks(): DefaultsWikiLinks {
  return {
    cssNames: {
      // kinds
      link: 'link',
      // types
      type: 'type',
      reftype: 'reftype__',
      // attr
      attrbox: 'attrbox',
    },
    links: {
      enable: true,
      overrideEmbeds: false,
    },
  };
}

/** wikiembed defaults: the embed content resolver, embed css names, and the `embeds` options */
export function defaultsWikiEmbeds(): DefaultsWikiEmbeds {
  return {
    resolveEmbedContent: resolveEmbedContent,
    cssNames: {
      // kinds
      embed: 'embed',
      // embed
      embedWrapper: 'embed-wrapper',
      embedTitle: 'embed-title',
      embedLink: 'embed-link',
      embedContent: 'embed-content',
      embedLinkIcon: 'embed-link-icon',
      linkIcon: 'link-icon',
      embedMedia: 'embed-media',
      embedAudio: 'embed-audio',
      embedImage: 'embed-image',
      embedVideo: 'embed-video',
      embedPDF: 'embed-pdf',
    },
    embeds: {
      enable: true,
      title: 'Embed Content',
      errorContent: 'Error: Content not found for ',
    },
  };
}
