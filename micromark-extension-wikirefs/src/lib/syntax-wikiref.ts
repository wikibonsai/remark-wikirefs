import { defu } from 'defu';
import type { Extension } from 'micromark-util-types';
import { combineExtensions } from 'micromark-util-combine-extensions';

import type {
  OptAttrOverrides,
  OptEmbedOverrides,
  OptLinkOverrides,
  WikiRefsOptionOverrides,
} from '../util/types';
import type { DefaultsWikiRefs }  from '../util/defaults';
import { defaultsWikiRefs } from '../util/defaults';
import { syntaxWikiAttrs } from './syntax-wikiattr';
import { syntaxWikiLinks } from './syntax-wikilink';
import { syntaxWikiEmbeds } from './syntax-wikiembed';


export interface ReqSyntaxOpts {
  attrs: OptAttrOverrides;
  links: OptLinkOverrides;
  embeds: OptEmbedOverrides;
}

/** the combined micromark syntax extension: each construct included when its `enable` is on */
export function syntaxWikiRefs(opts?: WikiRefsOptionOverrides): Extension {
  const fullOpts: DefaultsWikiRefs = defu(opts, defaultsWikiRefs()) as DefaultsWikiRefs;

  const wikiRefsPlugins: Extension[] = [] as Extension[];
  if (fullOpts.attrs && fullOpts.attrs.enable) {
    wikiRefsPlugins.push(syntaxWikiAttrs(fullOpts as WikiRefsOptionOverrides));
  }
  if (fullOpts.links && fullOpts.links.enable) {
    wikiRefsPlugins.push(syntaxWikiLinks(fullOpts as WikiRefsOptionOverrides));
  }
  if (fullOpts.embeds && fullOpts.embeds.enable) {
    wikiRefsPlugins.push(syntaxWikiEmbeds(fullOpts as WikiRefsOptionOverrides));
  }
  return combineExtensions(wikiRefsPlugins);
}
