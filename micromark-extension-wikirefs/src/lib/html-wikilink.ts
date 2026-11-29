import { defu } from 'defu';
import { ok as assert } from 'uvu/assert';
import type { CompileContext, HtmlExtension } from 'micromark-util-types';
import type { Token } from 'micromark/dev/lib/initialize/document';

import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';

import type { WikiLinkData, WikiRefsOptions } from '../util/types';
import type { DefaultsWikiRefs, DefaultsWikiLinks }  from '../util/defaults';
import { defaultsWikiRefs, defaultsWikiLinks } from '../util/defaults';


/** The micromark html extension for wikilinks (shapes in the README under WikiLinks). */
export function htmlWikiLinks(opts: Partial<WikiRefsOptions>): HtmlExtension {
  const fullOpts: DefaultsWikiRefs & DefaultsWikiLinks = defu(
    opts, defaultsWikiLinks(), defaultsWikiRefs(),
  ) as DefaultsWikiRefs & DefaultsWikiLinks;

  // note: enter/exit keys should match a token name
  return {
    enter: {
      wikiLink: enterWikiLink,
    },
    exit: {
      wikiLinkTypeTxt: exitLinkTypeTxt,
      wikiLinkFileNameTxt: exitFileNameTxt,
      wikiLinkHeaderTxt: exitHeaderTxt,
      wikiLinkLabelTxt: exitLabelTxt,
      wikiLink: exitWikiLink,
    },
  };

  function enterWikiLink (this: CompileContext): void {
    let stack: WikiLinkData[] = this.getData('WikiLinkStack') as unknown as WikiLinkData[];
    if (!stack) this.setData('WikiLinkStack', (stack = []));
    stack.push({} as WikiLinkData);
  }

  function exitLinkTypeTxt (this: CompileContext, token: Token): void {
    const linktype: string = this.sliceSerialize(token);
    const stack: WikiLinkData[] = this.getData('WikiLinkStack') as unknown as WikiLinkData[];
    const current: WikiLinkData = top(stack);
    current.linktype = linktype;
  }

  function exitFileNameTxt (this: CompileContext, token: Token): void {
    const filename: string = this.sliceSerialize(token);
    const stack: WikiLinkData[] = this.getData('WikiLinkStack') as unknown as WikiLinkData[];
    const current: WikiLinkData = top(stack);
    current.filename = filename;
  }

  function exitHeaderTxt (this: CompileContext, token: Token): void {
    const header: string = this.sliceSerialize(token);
    const stack: WikiLinkData[] = this.getData('WikiLinkStack') as unknown as WikiLinkData[];
    const current: WikiLinkData = top(stack);
    current.header = header.length > 0 ? header : undefined;
  }

  function exitLabelTxt (this: CompileContext, token: Token): void {
    const label: string = this.sliceSerialize(token);
    const stack: WikiLinkData[] = this.getData('WikiLinkStack') as unknown as WikiLinkData[];
    const current: WikiLinkData = top(stack);
    current.label = label;
  }

  // an element like this should be built:
  //
  // typed
  //
  // <a class="wiki link reftype__linktype doctype__doctype" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>
  //
  // untyped
  //
  // <a class="wiki link doctype__doctype" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>

  function exitWikiLink (this: CompileContext): void {
    const stack: WikiLinkData[] = this.getData('WikiLinkStack') as unknown as WikiLinkData[];
    const wikiLink: WikiLinkData | undefined = stack.pop();
    assert((wikiLink !== undefined), 'in exitWikiLink(): problem with \'WikiLinkData\'');
    // init vars
    const filename: string             = wikiLink.filename;
    const header: string | undefined    = wikiLink.header;
    const label: string | undefined    = wikiLink.label;
    const linktype: string | undefined = wikiLink.linktype;
    // resolvers
    let htmlHref: string | undefined = fullOpts.resolveHtmlHref(filename);
    // valid file, invalid header: TWO anchors — the file anchor stays
    // fragment-less (navigate); the second anchor carries the full
    // file#fragment href (the consumer's creation trigger)
    const invalidHeader: boolean = (htmlHref !== undefined)
                                && (header !== undefined) && (header.length > 0)
                                && (fullOpts.resolveMkdnHeader !== undefined)
                                && (fullOpts.resolveMkdnHeader(filename, header) === false);
    let fullHref: string | undefined = htmlHref;
    if (htmlHref !== undefined && header !== undefined && header.length > 0) {
      fullHref = htmlHref + '#' + twine.slugify(header);
      if (!invalidHeader) {
        htmlHref = fullHref;
      }
    }
    let htmlText: string = fullOpts.resolveHtmlText(filename) ?? filename;
    const doctype: string = fullOpts.resolveDocType
                          ? (fullOpts.resolveDocType(filename) ?? '')
                          : '';
    // finish populating data
    wikiLink.htmlHref = htmlHref;
    wikiLink.htmlText = htmlText;
    wikiLink.doctype = doctype;

    ////
    // render

    // open
    let htmlOpen: string = '';
    if (htmlHref === undefined) {
      const css: string =
        `${fullOpts.cssNames.wiki} ${fullOpts.cssNames.link} ${fullOpts.cssNames.invalid}`;
      htmlOpen = `<a class="${css}">`;
    } else {
      // css
      const cssClassArray: string[] = [];
      // due to defaults, this should always be true...this if-check is mostly to make typescript happy
      if (fullOpts.cssNames) {
        // valid
        cssClassArray.push(fullOpts.cssNames.wiki);
        cssClassArray.push(fullOpts.cssNames.link);
        // linktype
        if (linktype) {
          // typed
          const typeCssClass: string = fullOpts.cssNames.type;
          if (typeCssClass !== undefined && typeCssClass.length !== 0) {
            cssClassArray.push(typeCssClass);
          }
          // linktype
          const linkTypeSlug: string = twine.slugify(linktype);
          cssClassArray.push(fullOpts.cssNames.reftype + linkTypeSlug);
        }
        // doctype
        if (doctype.length > 0) {
          const docTypeSlug: string | undefined = twine.slugify(doctype);
          cssClassArray.push(fullOpts.cssNames.doctype + docTypeSlug);
        }
      }
      const css: string | null = cssClassArray.join(' ');
      if (css === null) { console.warn('\'css\' is null'); }
      // note-derived href is escapeHTML()'d (canonical 5-char escape from twine-utils;
      // mirrors buildHTML's safeHref) — slug()'d class tokens are already safe
      const safeHref: string = twine.escapeHTML(fullOpts.baseUrl + htmlHref);
      htmlOpen = `<a class="${css}" href="${safeHref}" data-href="${safeHref}">`;
    }
    // invalid
    if (htmlHref === undefined) {
      htmlText = '';
      // linktype
      if ((linktype !== undefined) && (linktype !== '')) {
        htmlText = wikirefs.CONST.MARKER.PREFIX + linktype + wikirefs.CONST.MARKER.TYPE;
      }
      htmlText += wikirefs.CONST.MARKER.OPEN + filename;
      // header
      if (header !== undefined) {
        htmlText += wikirefs.CONST.MARKER.HEADER + header;
      }
      // labelled
      if (label) {
        htmlText += wikirefs.CONST.MARKER.LABEL + label;
      }
      htmlText += wikirefs.CONST.MARKER.CLOSE;
    // valid
    } else {                 // order of precedence
      for (const content of [label, htmlText, filename]) {
        if (typeof content === 'string') {
          htmlText = content;
          break;
        }
      }
    }
    // close
    const htmlClose: string = '</a>';

    this.tag(htmlOpen);
    // note-derived display text (label/title/filename — or the reconstructed raw
    // wikitext in the invalid branch) is escapeHTML()'d at this render boundary
    this.raw(twine.escapeHTML(htmlText));
    this.tag(htmlClose);
    if (invalidHeader) {
      const safeFullHref: string = twine.escapeHTML(fullOpts.baseUrl + fullHref);
      const headerCss: string =
        `${fullOpts.cssNames.wiki} ${fullOpts.cssNames.header ?? 'header'} ${fullOpts.cssNames.invalid}`;
      this.tag(`<a class="${headerCss}" href="${safeFullHref}" data-href="${safeFullHref}">`);
      this.raw(twine.escapeHTML('#' + header));
      this.tag('</a>');
    }
  }

  // util

  function top<T>(stack: T[]): T {
    return stack[stack.length - 1];
  }
}
