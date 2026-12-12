import { defu } from 'defu';
import { combineHtmlExtensions } from 'micromark-util-combine-extensions';
import type { HtmlExtension } from 'micromark-util-types';

import type { WikiRefsOptionOverrides } from '../util/types';
import type { DefaultsWikiRefs }  from '../util/defaults';
import { defaultsWikiRefs } from '../util/defaults';
import { htmlWikiAttrs } from './html-wikiattr';
import { htmlWikiLinks } from './html-wikilink';
import { htmlWikiEmbeds } from './html-wikiembed';


/** the combined micromark html extension: each construct included when its `enable` is on */
export function htmlWikiRefs(opts: WikiRefsOptionOverrides = {}): HtmlExtension {
  const fullOpts: DefaultsWikiRefs = defu(opts, defaultsWikiRefs()) as DefaultsWikiRefs;

  const wikiRefsPlugins: HtmlExtension[] = [] as HtmlExtension[];
  if (fullOpts.attrs && fullOpts.attrs.enable) {
    wikiRefsPlugins.push(htmlWikiAttrs(fullOpts as WikiRefsOptionOverrides));
  }
  if (fullOpts.links && fullOpts.links.enable) {
    wikiRefsPlugins.push(htmlWikiLinks(fullOpts as WikiRefsOptionOverrides));
  }
  if (fullOpts.embeds && fullOpts.embeds.enable) {
    wikiRefsPlugins.push(htmlWikiEmbeds(fullOpts as WikiRefsOptionOverrides));
  }
  return combineHtmlExtensions(wikiRefsPlugins);
}
