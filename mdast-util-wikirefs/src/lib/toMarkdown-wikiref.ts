// from: https://github.com/syntax-tree/mdast-util-gfm-strikethrough/blob/main/index.js#L5
// import type { ToMarkdownExtension } from 'mdast-util-to-markdown';
import { defu } from 'defu';
import type { Options as ToMarkdownExtension } from 'mdast-util-to-markdown';

import * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';

import { toMarkdownWikiAttrs } from './toMarkdown-wikiattr';
import { toMarkdownWikiLinks } from './toMarkdown-wikilink';
import { toMarkdownWikiEmbeds } from './toMarkdown-wikiembed';


/** One toMarkdown extension bundling the handlers of every enabled construct. */
export function toMarkdownWikiRefs(
  opts?: Partial<wikirefsExtension.WikiRefsOptions>,
): ToMarkdownExtension {
  const fullOpts: wikirefsExtension.DefaultsWikiRefs =
    defu(opts, wikirefsExtension.defaultsWikiRefs()) as wikirefsExtension.DefaultsWikiRefs;
  const constructOpts: Partial<wikirefsExtension.WikiRefsOptions> =
    fullOpts as Partial<wikirefsExtension.WikiRefsOptions>;

  const wikiRefsPlugins: ToMarkdownExtension[] = [] as ToMarkdownExtension[];
  if (fullOpts.attrs && fullOpts.attrs.enable) {
    wikiRefsPlugins.push(toMarkdownWikiAttrs(constructOpts));
  }
  if (fullOpts.links && fullOpts.links.enable) {
    wikiRefsPlugins.push(toMarkdownWikiLinks(constructOpts));
  }
  if (fullOpts.embeds && fullOpts.embeds.enable) {
    wikiRefsPlugins.push(toMarkdownWikiEmbeds(constructOpts));
  }
  return { extensions: wikiRefsPlugins };
}
