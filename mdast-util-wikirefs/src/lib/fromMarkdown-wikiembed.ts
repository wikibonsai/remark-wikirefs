import path from 'path';
import { defu } from 'defu';
import type { CompileContext, Extension as FromMarkdownExtension } from 'mdast-util-from-markdown';
import { Node } from 'mdast-util-from-markdown/lib';
import type { Token } from 'micromark-util-types';

import * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';
import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';

import type {
  EmbedMediaAudioNode,
  EmbedMediaImageNode,
  EmbedMediaVideoNode,
  EmbedMkdnContentNode,
  EmbedMkdnLinkNode,
  EmbedMkdnTitleNode,
  WikiEmbedNode,
} from '../util/types';
import { WIKI, MEDIA } from '../util/const';


/** The fromMarkdown extension for wikiembeds: the `wikiembed` node is the block element itself. */
export function fromMarkdownWikiEmbeds(
  opts?: Partial<wikirefsExtension.WikiRefsOptions>,
): FromMarkdownExtension {
  const fullOpts: wikirefsExtension.DefaultsWikiRefs & wikirefsExtension.DefaultsWikiEmbeds = defu(
    opts, wikirefsExtension.defaultsWikiEmbeds(), wikirefsExtension.defaultsWikiRefs(),
  ) as wikirefsExtension.DefaultsWikiRefs & wikirefsExtension.DefaultsWikiEmbeds;

  // note: enter/exit keys should match a token name.
  //
  // TWO outer tokens are handled with the SAME builder:
  //  - `wikiEmbed`     : STANDALONE (whole-line) embed -> a BLOCK <article>/<figure>
  //                      node (the tree already places it as a flow sibling).
  //  - `wikiEmbedText` : MID-TEXT embed -> an inline node in the same shape; the
  //                      remark tree-transformer (in remark-wikirefs) then HOISTS it
  //                      out of its host paragraph to a block sibling and splits the
  //                      surrounding text into sibling paragraphs.
  return {
    enter: {
      wikiEmbed: enterWikiEmbed,
      wikiEmbedText: enterWikiEmbedText,
    },
    exit: {
      wikiEmbedFileNameTxt: exitFileNameTxt,
      wikiEmbedHeaderTxt: exitHeaderTxt,
      wikiEmbedLabelTxt: exitLabelTxt,
      wikiEmbed: exitWikiEmbed,
      wikiEmbedText: exitWikiEmbed,
    },
  } as FromMarkdownExtension;

  function exitHeaderTxt (this: CompileContext, token: Token): void {
    const header: string = this.sliceSerialize(token);
    const current: WikiEmbedNode = top(this.stack as Node[] as unknown as WikiEmbedNode[]);
    current.data.item.header = header;
  }

  function exitLabelTxt (this: CompileContext, token: Token): void {
    const label: string = this.sliceSerialize(token);
    const current: WikiEmbedNode = top(this.stack as Node[] as unknown as WikiEmbedNode[]);
    (current.data.item as any).label = label.length > 0 ? label : undefined;
  }

  function enterWikiEmbed (this: CompileContext, token: Token): void {
    enter.call(this, token, /* midText */ false);
  }

  function enterWikiEmbedText (this: CompileContext, token: Token): void {
    enter.call(this, token, /* midText */ true);
  }

  function enter (this: CompileContext, token: Token, midText: boolean): void {
    const startWikiEmbedNode: WikiEmbedNode = {
      type: WIKI.EMBED,
      children: [],
      data: {
        item: {
          doctype: '',
          filename: '',
          header: undefined,
        } as wikirefsExtension.WikiEmbedData,
        // mid-text embeds are marked so the remark transformer can find + hoist them.
        // the hName is set at exit (article for note, figure for media).
        midText: midText,
      } as any,
    };
    // is accessible via 'this.stack' (see below)
    this.enter(startWikiEmbedNode as WikiEmbedNode as unknown as Node, token);
  }

  function exitFileNameTxt (this: CompileContext, token: Token): void {
    const filename: string = this.sliceSerialize(token);
    const current: WikiEmbedNode = top(this.stack as Node[] as unknown as WikiEmbedNode[]);
    current.data.item.filename = filename;
  }

  // hProperties build the block element:
  //
  // note (markdown) embeds -> <article class="embed-wrapper">:
  //
  //   <article class="embed-wrapper">
  //     <div class="embed-title">
  //       <a class="wiki embed" href data-href>title</a>
  //     </div>
  //     <div class="embed-link">
  //       <a class="embed-link-icon" href data-href><i class="link-icon"></i></a>
  //     </div>
  //     <div class="embed-content"> ...transcluded content... </div>
  //   </article>
  //
  // media embeds -> <figure class="embed-media" src alt>:
  //
  //   <figure class="embed-media" src="image.png" alt="image.png">
  //     <img class="embed-image" src alt>
  //     <figcaption>caption</figcaption>?   (from |label)
  //   </figure>
  //
  // pdf -> <object class="embed-pdf" data type><a href>filename</a></object>

  function exitWikiEmbed (this: CompileContext, token: Token): void {
    const wikiEmbed: WikiEmbedNode = this.exit(token)  as Node as unknown as WikiEmbedNode;
    // the STANDALONE (document/container) construct may leave auto-nested flow content
    // as children of the container node: discard it, the embed structure is (re)built
    // from the resolved data below. (the inline construct leaves children empty already.)
    wikiEmbed.children = [];
    // init vars (guard: filename can be unset if token stream omits it)
    const filename: string = wikiEmbed.data.item.filename ?? '';
    const header: string | undefined = wikiEmbed.data.item.header;
    const label: string | undefined = (wikiEmbed.data.item as any).label;
    const filenameSlug: string = filename.trim().toLowerCase().replace(/ /g, '-');//.replace(/[^\w-]+/g, '');
    const mediaExt: string = path.extname(filename).toLowerCase();
    const mime: string = path.extname(filename).replace('.', '').toLowerCase();
    // resolvers
    const baseHref: string | undefined = fullOpts.resolveHtmlHref(filename);
    const htmlHref: string | undefined = (baseHref && header != null && header !== '')
                                       ? baseHref + '#' + twine.slugify(header)
                                       : baseHref;
    const htmlText: string | undefined = fullOpts.resolveHtmlText(filename) || filename;
    const doctype: string | undefined =
      fullOpts.resolveDocType ? (fullOpts.resolveDocType(filename) ?? '') : '';
    // finish populating data
    wikiEmbed.data.item.htmlHref = htmlHref;
    wikiEmbed.data.item.doctype = doctype;

    ////
    // render

    ////
    // media -> the wikiembed node IS the <figure class="embed-media">
    if (wikirefs.isMedia(filename)) {
      wikiEmbed.data.hName = 'figure';
      wikiEmbed.data.hProperties = {
        className: [ fullOpts.cssNames.embedMedia ],
        src: filenameSlug,
        alt: filenameSlug,
      };
      // pdf
      if (mediaExt === twine.PDF_EXT) {
        wikiEmbed.data.item.media = MEDIA.PDF;
        const pdfData: string = htmlHref ? fullOpts.baseUrl + htmlHref : '';
        wikiEmbed.children.push({
          type: 'embed-media-pdf',
          data: {
            hName: 'object',
            hProperties: {
              className: [ fullOpts.cssNames.embedPDF ?? 'embed-pdf' ],
              data: pdfData,
              type: 'application/pdf',
            },
          },
          children: [{
            type: 'a',
            data: {
              hName: 'a',
              hProperties: { href: pdfData },
            },
            children: [{ type: 'text', value: filenameSlug }],
          }],
        });
      // audio
      } else if (twine.AUDIO_EXTS.has(mediaExt)) {
        wikiEmbed.data.item.media = MEDIA.AUDIO;
        const audioNode: EmbedMediaAudioNode = {
          type: 'embed-media-audio',
          data: {
            hName: 'audio',
            hProperties: {
              className: [fullOpts.cssNames.embedAudio],
              controls: true,
              type: `audio/${mime}`,
              // src: if 'htmlHref' exists, add below...
            },
          },
        };
        wikiEmbed.children.push(audioNode);
      // image
      } else if (twine.IMAGE_EXTS.has(mediaExt)) {
        wikiEmbed.data.item.media = MEDIA.IMAGE;
        const imageNode: EmbedMediaImageNode = {
          type: 'embed-media-image',
          data: {
            hName: 'img',
            hProperties: {
              className: [fullOpts.cssNames.embedImage],
              // src (if 'htmlHref') then alt are added below, IN THAT ORDER (spec:
              // `<img class="embed-image" src="..." alt="...">`).
            },
          },
        };
        wikiEmbed.children.push(imageNode);
      // video
      } else if (twine.VIDEO_EXTS.has(mediaExt)) {
        wikiEmbed.data.item.media = MEDIA.VIDEO;
        const videoNode: EmbedMediaVideoNode = {
          type: 'embed-media-video',
          data: {
            hName: 'video',
            hProperties: {
              className: [fullOpts.cssNames.embedVideo],
              controls: true,
              type: `video/${mime}`,
              // src: if 'htmlHref' exists, add below...
            },
          },
        };
        wikiEmbed.children.push(videoNode);
      // invalid ()
      // note: this is probably not technically possible (due to 'wikirefs.isMedia()' check)
      } else {
        wikiEmbed.data.hProperties.className.push(fullOpts.cssNames.invalid);
        wikiEmbed.children.push({
          type: 'text',
          value: 'media error',
        });
      }
      // add media src (audio/img/video only; pdf carries its own `data`/href).
      // for <img>, src comes FIRST then alt (spec order); alt is always present.
      const mediaChild: any = wikiEmbed.children[0];
      if (mediaChild && mediaChild.type !== 'text' && mediaChild.type !== 'embed-media-pdf') {
        if (htmlHref) {
          mediaChild.data.hProperties.src = fullOpts.baseUrl + htmlHref;
        }
        if (mediaChild.type === 'embed-media-image') {
          mediaChild.data.hProperties.alt = filenameSlug;
        }
      }
      // caption (|label) -> <figcaption> before </figure>
      if (label !== undefined && label.length > 0) {
        wikiEmbed.children.push({
          type: 'embed-media-caption',
          data: { hName: 'figcaption' },
          children: [{ type: 'text', value: label }],
        });
      }
    ////
    // markdown -> the wikiembed node IS the <article class="embed-wrapper">
    } else {
      // note-embed: 'item.media' stays unset (markdown is not a media kind)
      wikiEmbed.data.hName = 'article';
      wikiEmbed.data.hProperties = {
        className: [ fullOpts.cssNames.embedWrapper ],
      };
      // title
      const titleNode: EmbedMkdnTitleNode = {
        type: 'embed-mkdn-title',
        children: [],
        data: {
          hName: 'div',
          hProperties: {
            className: [fullOpts.cssNames.embedTitle],
          },
        },
      };
      wikiEmbed.children.push(titleNode);
      titleNode.children.push({
        type: 'a',
        children: [{
          type: 'text',
          value: htmlText,
        }],
        data: {
          hName: 'a',
          hProperties: {
            className: [
              // add below based on 'htmlhref'...
            ],
            // href: if 'htmlHref' exists, add below...
            // dataHref: if 'htmlHref' exists, add below...
          },
        },
      });
      // build css string
      const cssClassArray: string[] = [];
      cssClassArray.push(fullOpts.cssNames.wiki);
      cssClassArray.push(fullOpts.cssNames.embed);
      if (!htmlHref) {
        cssClassArray.push(fullOpts.cssNames.invalid);
      } else {
        // '<doctype>'
        if ((doctype !== null) && (doctype !== undefined) && (doctype.length !== 0)) {
          const docTypeSlug: string = twine.slugify(doctype);
          cssClassArray.push(fullOpts.cssNames.doctype + docTypeSlug);
        }
        // handle href if it exists
        titleNode.children[0].data.hProperties.href     = fullOpts.baseUrl + htmlHref;
        titleNode.children[0].data.hProperties.dataHref = fullOpts.baseUrl + htmlHref;
      }
      titleNode.children[0].data.hProperties.className  = cssClassArray;
      // link
      const linkNode: EmbedMkdnLinkNode = {
        type: 'embed-mkdn-link',
        children: [],
        data: {
          hName: 'div',
          hProperties: {
            className: [fullOpts.cssNames.embedLink],
          },
        },
      };
      wikiEmbed.children.push(linkNode);
      linkNode.children.push({
        type: 'a',
        children: [{
          type: 'i',
          data: {
            hName: 'i',
            hProperties: {
              className: [fullOpts.cssNames.linkIcon],
            },
          },
        }],
        data: {
          hName: 'a',
          hProperties: {
            className: [fullOpts.cssNames.embedLinkIcon],
          },
        },
      });
      if (!htmlHref) {
        linkNode.children[0].data.hProperties.className.push(fullOpts.cssNames.invalid);
      } else {
        linkNode.children[0].data.hProperties.href      = fullOpts.baseUrl + htmlHref;
        linkNode.children[0].data.hProperties.dataHref  = fullOpts.baseUrl + htmlHref;
      }
      // content
      const contentNode: EmbedMkdnContentNode = {
        type: 'embed-mkdn-content',
        children: [],
        data: {
          hName: 'div',
          hProperties: {
            className: [fullOpts.cssNames.embedContent],
          },
        },
      };
      wikiEmbed.children.push(contentNode);
      // embed content: a string becomes a text node, a node is kept as it is,
      // and no content holds the error text
      if (fullOpts.resolveEmbedContent) {
        const hText: string | undefined = wikiEmbed.data.item.header;
        const content: string | Node | undefined =
          fullOpts.resolveEmbedContent(undefined, filename, hText);
        if (content === undefined) {
          contentNode.children = [{
            type: 'text',
            value: fullOpts.embeds.errorContent + '\'' + filename + '\'',
          }];
        } else if (typeof content === 'string') {
          contentNode.children = [{ type: 'text', value: content }];
        } else {
          contentNode.children = [content];
        }
      }
    }
  }

  // util

  function top<T>(stack: T[]): T {
    return stack[stack.length - 1];
  }
}
