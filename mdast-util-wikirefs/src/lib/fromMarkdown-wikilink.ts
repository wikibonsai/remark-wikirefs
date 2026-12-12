import { defu } from 'defu';
import type { CompileContext, Extension as FromMarkdownExtension } from 'mdast-util-from-markdown';
import type { Token } from 'micromark-util-types';
import { Node } from 'mdast-util-from-markdown/lib';

import * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';
import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';

import type { WikiLinkNode } from '../util/types';
import { WIKI } from '../util/const';


/**
 * the fromMarkdown extension for wikilinks: a `wikilink`
 * node (hName 'a') with the parts in `data.item`
 */
export function fromMarkdownWikiLinks(
  opts?: Partial<wikirefsExtension.WikiRefsOptions>,
): FromMarkdownExtension {
  const fullOpts: wikirefsExtension.DefaultsWikiRefs & wikirefsExtension.DefaultsWikiLinks = defu(
    opts, wikirefsExtension.defaultsWikiLinks(), wikirefsExtension.defaultsWikiRefs(),
  ) as wikirefsExtension.DefaultsWikiRefs & wikirefsExtension.DefaultsWikiLinks;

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
  } as FromMarkdownExtension;

  function exitHeaderTxt (this: CompileContext, token: Token): void {
    const header: string = this.sliceSerialize(token);
    const current: WikiLinkNode = top(this.stack as Node[] as unknown as WikiLinkNode[]);
    current.data.item.header = header;
  }

  function enterWikiLink (this: CompileContext, token: Token): void {
    const startWikiLinkNode: WikiLinkNode = {
      type: WIKI.LINK,
      children: [],
      data: {
        item: {
          doctype: '',
          filename: '',
          label: '',
          linktype: '',
          header: undefined,
          htmlHref: '',
          htmlText: '',
        } as wikirefsExtension.WikiLinkData,
        hName: 'a',
        hProperties: {
          className: [],
        },
      },
    };
    // is accessible via 'this.stack' (see below)
    this.enter(startWikiLinkNode as WikiLinkNode as unknown as Node, token);
  }

  function exitLinkTypeTxt (this: CompileContext, token: Token): void {
    const linktype: string = this.sliceSerialize(token);
    const current: WikiLinkNode = top(this.stack as Node[] as unknown as WikiLinkNode[]);
    current.data.item.linktype = linktype;
  }

  function exitFileNameTxt (this: CompileContext, token: Token): void {
    const filename: string = this.sliceSerialize(token);
    const current: WikiLinkNode = top(this.stack as Node[] as unknown as WikiLinkNode[]);
    current.data.item.filename = filename;
  }

  function exitLabelTxt (this: CompileContext, token: Token): void {
    const label: string = this.sliceSerialize(token);
    const current: WikiLinkNode = top(this.stack as Node[] as unknown as WikiLinkNode[]);
    current.data.item.label = label;
  }

  // hProperties are meant to build an element like this:
  //
  // typed
  //
  // <a class="wiki link type reftype__linktype doctype__doctype" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>
  //
  // untyped
  //
  // <a class="wiki link doctype__doctype" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>

  function exitWikiLink (this: CompileContext, token: Token): void {
    const wikiLink: WikiLinkNode = this.exit(token) as Node as unknown as WikiLinkNode;

    // html-text
    const labelText: string | undefined = wikiLink.data.item.label;
    const filename: string = wikiLink.data.item.filename;
    const header: string | undefined = wikiLink.data.item.header;
    // resolvers
    const baseHref: string = fullOpts.resolveHtmlHref(filename) || '';
    const htmlHref: string = (baseHref && header != null && header !== '')
                           ? baseHref + '#' + twine.slugify(header)
                           : baseHref;
    let htmlText: string | undefined = fullOpts.resolveHtmlText(filename) || filename;
    // invalid
    if (htmlHref.length === 0) {
      htmlText = '';
      if (wikiLink.data.item.linktype) {
        htmlText += (wikirefs.CONST.MARKER.PREFIX
                   + wikiLink.data.item.linktype
                   + wikirefs.CONST.MARKER.TYPE);
      }
      htmlText += (wikirefs.CONST.MARKER.OPEN + wikiLink.data.item.filename);
      if (wikiLink.data.item.label) {
        htmlText += (wikirefs.CONST.MARKER.LABEL + wikiLink.data.item.label);
      }
      htmlText += wikirefs.CONST.MARKER.CLOSE;
    // valid
    } else {            // html text, order of precedence
      for (const content of [labelText, htmlText, filename]) {
        if ((typeof content === 'string') && content.length > 0) {
          htmlText = content;
          break;
        }
      }
    }
    const doctype: string = (fullOpts.resolveDocType)
                          ? (fullOpts.resolveDocType(filename) ?? '')
                          : '';
    // finish populating data
    wikiLink.data.item.htmlHref = htmlHref;
    wikiLink.data.item.htmlText = htmlText;
    wikiLink.data.item.doctype = doctype;

    ////
    // render

    // css
    const cssClassArray: string[] = [];
    cssClassArray.push(fullOpts.cssNames.wiki);
    cssClassArray.push(fullOpts.cssNames.link);
    // invalid
    if (htmlHref.length === 0) {
      cssClassArray.push(fullOpts.cssNames.invalid);
    // valid
    } else {
      // linktype
      const linktype: string | undefined = wikiLink.data.item.linktype
                                         ? wikiLink.data.item.linktype
                                         : undefined;
      if (linktype !== undefined && linktype.length !== 0) {
        const type: string = fullOpts.cssNames.type;
        const linkTypeSlug: string = twine.slugify(linktype);
        cssClassArray.push(type);
        cssClassArray.push(fullOpts.cssNames.reftype + linkTypeSlug);
      }
      // doctype
      if (doctype.length > 0) {
        const docTypeSlug: string = twine.slugify(doctype);
        cssClassArray.push(fullOpts.cssNames.doctype + docTypeSlug);
      }
    }

    // populate final node properties

    // rehype properties:
    // https://github.com/rehypejs/rehype
    // https://github.com/syntax-tree/mdast-util-to-hast
    // valid file, invalid header: TWO anchors. this node becomes the
    // fragment-less valid file anchor (navigate); a SIBLING 'wikiHeaderInvalid'
    // anchor carries the full file#fragment href (the consumer's creation trigger)
    const invalidHeader: boolean = (htmlHref.length > 0)
                                && (header !== undefined) && (header.length > 0)
                                && (fullOpts.resolveMkdnHeader !== undefined)
                                && (fullOpts.resolveMkdnHeader(filename, header) === false);
    wikiLink.data.hProperties.className = cssClassArray;
    if ((htmlHref !== undefined) && (htmlHref.length > 0)) {
      const fileHref: string = invalidHeader ? baseHref : htmlHref;
      wikiLink.data.hProperties.href     = fullOpts.baseUrl + fileHref;
      wikiLink.data.hProperties.dataHref = fullOpts.baseUrl + fileHref;
    }
    wikiLink.children = [{
      type: 'text',
      value: htmlText,
    }];
    if (invalidHeader) {
      const parent: { children: unknown[] } =
        top(this.stack as unknown as { children: unknown[] }[]);
      parent.children.push({
        type: 'wikiHeaderInvalid',
        data: {
          hName: 'a',
          hProperties: {
            className: [
              fullOpts.cssNames.wiki,
              fullOpts.cssNames.header ?? 'header',
              fullOpts.cssNames.invalid,
            ],
            href: fullOpts.baseUrl + htmlHref,
            dataHref: fullOpts.baseUrl + htmlHref,
          },
        },
        children: [{
          type: 'text',
          value: '#' + header,
        }],
      });
    }
  }

  // util

  function top<T>(stack: T[]): T {
    return stack[stack.length - 1];
  }
}
