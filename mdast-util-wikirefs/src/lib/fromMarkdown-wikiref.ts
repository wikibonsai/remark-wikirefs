import { defu } from 'defu';
import type { Extension as FromMarkdownExtension } from 'mdast-util-from-markdown';

import * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';

import { fromMarkdownWikiAttrs } from './fromMarkdown-wikiattr';
import { fromMarkdownWikiLinks } from './fromMarkdown-wikilink';
import { fromMarkdownWikiEmbeds } from './fromMarkdown-wikiembed';


export function fromMarkdownWikiRefs(opts?: Partial<wikirefsExtension.WikiRefsOptions>): FromMarkdownExtension[] {
  const fullOpts: wikirefsExtension.DefaultsWikiRefs = defu(opts, wikirefsExtension.defaultsWikiRefs()) as wikirefsExtension.DefaultsWikiRefs;

  const wikiRefsPlugins: FromMarkdownExtension[] = [] as FromMarkdownExtension[];
  if (fullOpts.attrs && fullOpts.attrs.enable) {
    wikiRefsPlugins.push(fromMarkdownWikiAttrs(fullOpts as Partial<wikirefsExtension.WikiRefsOptions>));
  } 
  if (fullOpts.links && fullOpts.links.enable) {
    wikiRefsPlugins.push(fromMarkdownWikiLinks(fullOpts as Partial<wikirefsExtension.WikiRefsOptions>));
  }
  if (fullOpts.embeds && fullOpts.embeds.enable) {
    wikiRefsPlugins.push(fromMarkdownWikiEmbeds(fullOpts as Partial<wikirefsExtension.WikiRefsOptions>));
  }
  return wikiRefsPlugins;
}
