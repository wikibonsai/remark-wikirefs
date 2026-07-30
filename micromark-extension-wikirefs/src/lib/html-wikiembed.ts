import { defu } from 'defu';
import { ok as assert } from 'uvu/assert';
import * as wikirefs from 'wikirefs';
import type { CompileContext, HtmlExtension } from 'micromark-util-types';
import type { Token } from 'micromark/dev/lib/initialize/document';

import type { WikiEmbedData, WikiRefsOptions } from '../util/types';
import type { DefaultsWikiRefs, DefaultsWikiEmbeds }  from '../util/defaults';
import { defaultsWikiRefs, defaultsWikiEmbeds } from '../util/defaults';


// streaming (micromark -> html) renderer for wikiembeds.
//
// both outer tokens (`wikiEmbed` = standalone/block, `wikiEmbedText` = mid-text/inline)
// render the SAME self-contained block markup via wikirefs.buildHTML (the ONE place the
// css-class contract + note<article>/media<figure> shape live). the streaming compiler
// cannot hoist a mid-text embed (no tree) so it emits the block INLINE, inside the host
// paragraph's <p>...</p>. that specific divergence is expected of the streaming path and
// is overridden in this package's OWN test suite; the mdast/remark tree path hoists it
// correctly (see the remark tree-transformer + the design doc).
export function htmlWikiEmbeds(opts: Partial<WikiRefsOptions>): HtmlExtension {
  const fullOpts: DefaultsWikiRefs & DefaultsWikiEmbeds = defu(opts, defaultsWikiEmbeds(), defaultsWikiRefs()) as DefaultsWikiRefs & DefaultsWikiEmbeds;

  // note: enter/exit keys should match a token name
  return {
    enter: {
      wikiEmbed: enterWikiEmbed,
      wikiEmbedText: enterWikiEmbed,
    },
    exit: {
      wikiEmbedFileNameTxt: exitFileNameTxt,
      wikiEmbedHeaderTxt: exitHeaderTxt,
      wikiEmbedLabelTxt: exitLabelTxt,
      wikiEmbed: exitWikiEmbed,
      wikiEmbedText: exitWikiEmbed,
    }
  };

  function enterWikiEmbed (this: CompileContext): void {
    let stack: WikiEmbedData[] = this.getData('WikiEmbedStack') as unknown as WikiEmbedData[];
    if (!stack) this.setData('WikiEmbedStack', (stack = []));
    stack.push({} as WikiEmbedData);
  }

  function exitFileNameTxt (this: CompileContext, token: Token): void {
    const filename: string = this.sliceSerialize(token);
    const stack: WikiEmbedData[] = this.getData('WikiEmbedStack') as unknown as WikiEmbedData[];
    const current: WikiEmbedData = top(stack);
    current.filename = filename;
  }

  function exitHeaderTxt (this: CompileContext, token: Token): void {
    const header: string = this.sliceSerialize(token);
    const stack: WikiEmbedData[] = this.getData('WikiEmbedStack') as unknown as WikiEmbedData[];
    const current: WikiEmbedData = top(stack);
    current.header = header.length > 0 ? header : undefined;
  }

  function exitLabelTxt (this: CompileContext, token: Token): void {
    const label: string = this.sliceSerialize(token);
    const stack: WikiEmbedData[] = this.getData('WikiEmbedStack') as unknown as WikiEmbedData[];
    const current: WikiEmbedData = top(stack);
    (current as any).label = label.length > 0 ? label : undefined;
  }

  function exitWikiEmbed (this: CompileContext): void {
    const wikiEmbed: WikiEmbedData | undefined = (this.getData('WikiEmbedStack') as unknown as WikiEmbedData[]).pop();
    assert((wikiEmbed !== undefined), 'in exitWikiEmbed(): problem with \'WikiEmbedData\'');
    // init vars
    const filename: string | null = wikiEmbed.filename;
    assert((filename !== null), 'in exitWikiEmbed(): \'filename\' was null');
    const hText: string | undefined = wikiEmbed.header;
    const label: string | undefined = (wikiEmbed as any).label;
    // resolvers
    const htmlHref: string | undefined = fullOpts.resolveHtmlHref(filename);
    const htmlText: string             = (fullOpts.resolveHtmlText(filename) !== undefined) ? fullOpts.resolveHtmlText(filename) : filename;
    const doctype : string             = (fullOpts.resolveDocType && (fullOpts.resolveDocType(filename) !== undefined))          ? fullOpts.resolveDocType(filename)  : '';
    // finish populating data
    wikiEmbed.htmlHref = (htmlHref !== undefined && hText !== undefined && hText.length > 0)
      ? htmlHref + '#' + wikirefs.slugify(hText)
      : htmlHref;
    wikiEmbed.doctype = doctype;
    if (wikirefs.isMedia(filename)) {
      wikiEmbed.media = wikirefs.CONST.MEDIA.AUD; // set below more precisely; not otherwise consumed here
    } else {
      wikiEmbed.media = wikirefs.CONST.MEDIA.MD;
    }

    ////
    // render — one canonical builder (note -> <article>; media -> <figure>).

    // note (markdown) embed: resolve the transcluded body (already-rendered html string).
    let content: string | undefined;
    if (!wikirefs.isMedia(filename)) {
      const htmlContent: string | undefined = fullOpts.resolveEmbedContent?.(undefined, filename, hText);
      content = (htmlContent !== undefined && htmlContent !== null)
        ? htmlContent
        : (fullOpts.embeds.errorContent + '\'' + filename + '\'');
    }

    const built: string = wikirefs.buildHTML(filename, htmlHref, {
      kind: 'embed',
      title: htmlText,
      header: hText,
      doctype: (doctype && doctype.length > 0) ? doctype : undefined,
      caption: label,
      baseUrl: fullOpts.baseUrl,
      content: content,
      cssNames: fullOpts.cssNames as any,
    });
    // buildHTML returns a self-contained block ending in a single '\n'; emit as raw
    // (the css contract is fully owned by buildHTML — do not re-escape it here).
    this.raw(built);
  }

  // util

  function top<T>(stack: T[]): T {
    return stack[stack.length - 1];
  }
}
