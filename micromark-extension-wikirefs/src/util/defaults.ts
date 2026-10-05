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


// default resolvers

export function resolveHtmlText(fname: string) {
  return fname.replace(/-/g, ' ');
}

export function resolveHtmlHref(fname: string) {
  const extname: string = wikirefs.isMedia(fname) ? path.extname(fname) : '';
  fname = fname.replace(extname, '');
  return '/' + twine.slugify(fname) + extname;
}

export function resolveEmbedContent(_env?: unknown, fname?: string, _hText?: string | undefined) {
  return (fname ?? '') + ' embed content';
}

// default option types and objects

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
      }
    },
  };
}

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

export interface DefaultsWikiEmbeds {
  resolveEmbedContent: (env?: unknown, fname?: string, hText?: string | undefined) => string | undefined;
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
