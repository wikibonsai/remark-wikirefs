import path from 'path';
import { defu } from 'defu';
import { ok as assert } from 'uvu/assert';
import type { CompileContext, HtmlExtension } from 'micromark-util-types';
import type { Token } from 'micromark/dev/lib/initialize/document';

import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';

import type { WikiEmbedData, WikiRefsOptions } from '../util/types';
import type { DefaultsWikiRefs, DefaultsWikiEmbeds }  from '../util/defaults';
import { defaultsWikiRefs, defaultsWikiEmbeds } from '../util/defaults';
import { MEDIA } from '../util/const';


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
    },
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

  // an element like this should be built:

  // note (markdown) embed -> block <article class="embed-wrapper">:
  //
  // <article class="embed-wrapper">
  //   <div class="embed-title">
  //     <a class="wiki embed doctype__doctype" href="/tests/fixtures/embed-doc" data-href="/tests/fixtures/embed-doc">
  //       embedded document
  //     </a>
  //   </div>
  //   <div class="embed-link">
  //     <a class="embed-link-icon" href="/tests/fixtures/embed-doc" data-href="/tests/fixtures/embed-doc">
  //       <i class="link-icon"></i>
  //     </a>
  //   </div>
  //   <div class="embed-content">
  //     <p>Here is some content.</p>
  //   </div>
  // </article>

  // media embed (audio, image, video, pdf) -> block <figure class="embed-media">,
  // with an optional `|label` -> <figcaption>:
  //
  // audio:
  //   <figure class="embed-media" src="audio.mp3" alt="audio.mp3">
  //     <audio class="embed-audio" controls type="audio/mp3" src="/tests/fixtures/audio.mp3"></audio>
  //   </figure>
  //
  // image:
  //   <figure class="embed-media" src="image.png" alt="image.png">
  //     <img class="embed-image" src="/tests/fixtures/image.png" alt="image.png">
  //   </figure>
  //
  // video:
  //   <figure class="embed-media" src="video.mp4" alt="video.mp4">
  //     <video class="embed-video" controls type="video/mp4" src="/tests/fixtures/video.mp4"></video>
  //   </figure>
  //
  // pdf:
  //   <figure class="embed-media" src="doc.pdf" alt="doc.pdf">
  //     <object class="embed-pdf" data="/tests/fixtures/doc.pdf" type="application/pdf">
  //       <a href="/tests/fixtures/doc.pdf">doc.pdf</a>
  //     </object>
  //   </figure>

  function exitWikiEmbed (this: CompileContext): void {
    const wikiEmbed: WikiEmbedData | undefined = (this.getData('WikiEmbedStack') as unknown as WikiEmbedData[]).pop();
    assert((wikiEmbed !== undefined), 'in exitWikiEmbed(): problem with \'WikiEmbedData\'');
    // init vars
    const filename: string | null = wikiEmbed.filename;
    assert((filename !== null), 'in exitWikiEmbed(): \'filename\' was null');
    const hText: string | undefined = wikiEmbed.header;
    const label: string | undefined = (wikiEmbed as any).label;
    // escapeHTML()'d at derivation (canonical 5-char escape from twine-utils; mirrors
    // buildHTML's escaped mediaSlug): the slug keeps html-significant chars, and it
    // lands in both attribute (src/alt) and text (pdf fallback <a>) positions
    const filenameSlug: string = twine.escapeHTML(filename.trim().toLowerCase().replace(/ /g, '-'));
    const mediaExt: string = path.extname(filename).toLowerCase();
    const mime: string = path.extname(filename).replace('.', '').toLowerCase();
    // resolvers
    let htmlHref: string | undefined = fullOpts.resolveHtmlHref(filename);
    if (htmlHref !== undefined && hText !== undefined && hText.length > 0) {
      htmlHref = htmlHref + '#' + twine.slugify(hText);
    }
    const htmlText: string = (fullOpts.resolveHtmlText(filename) !== undefined) ? fullOpts.resolveHtmlText(filename) : filename;
    const doctype : string = (fullOpts.resolveDocType && (fullOpts.resolveDocType(filename) !== undefined))          ? fullOpts.resolveDocType(filename)  : '';
    // finish populating data
    wikiEmbed.htmlHref = htmlHref as string;
    wikiEmbed.doctype = doctype;

    ////
    // render

    ////
    // media -> block <figure class="embed-media">
    if (wikirefs.isMedia(filename)) {
      // note-derived href is escapeHTML()'d for attribute positions (src/data/href)
      const safeHref: string = htmlHref ? twine.escapeHTML(fullOpts.baseUrl + htmlHref) : '';
      const src: string = htmlHref ? ` src="${safeHref}"` : '';
      // open : figure
      this.tag(`<figure class="${fullOpts.cssNames.embedMedia}" src="${filenameSlug}" alt="${filenameSlug}">`);
      // inner : media element
      // pdf
      if (mediaExt === twine.PDF_EXT) {
        wikiEmbed.media = MEDIA.PDF;
        const data: string = safeHref;
        this.tag(`<object class="${fullOpts.cssNames.embedPDF}" data="${data}" type="application/pdf">`);
        this.tag(`<a href="${data}">`);
        this.raw(filenameSlug);
        this.tag('</a>');
        this.tag('</object>');
      // audio
      } else if (twine.AUDIO_EXTS.has(mediaExt)) {
        wikiEmbed.media = MEDIA.AUDIO;
        this.tag(`<audio class="${fullOpts.cssNames.embedAudio}" controls type="audio/${mime}"${src}></audio>`);
      // image
      } else if (twine.IMAGE_EXTS.has(mediaExt)) {
        wikiEmbed.media = MEDIA.IMAGE;
        this.tag(`<img class="${fullOpts.cssNames.embedImage}"${src} alt="${filenameSlug}">`);
      // video
      } else if (twine.VIDEO_EXTS.has(mediaExt)) {
        wikiEmbed.media = MEDIA.VIDEO;
        this.tag(`<video class="${fullOpts.cssNames.embedVideo}" controls type="video/${mime}"${src}></video>`);
      } else {
        // note: probably not reachable (guarded by 'wikirefs.isMedia()')
        this.raw('media error');
      }
      // inner : optional caption (from `|label`)
      if (label !== undefined && label.length > 0) {
        this.tag('<figcaption>');
        // note-derived caption text is escapeHTML()'d (mirrors buildHTML's caption)
        this.raw(twine.escapeHTML(label));
        this.tag('</figcaption>');
      }
      // close : figure
      this.tag('</figure>');
    ////
    // note (markdown) -> block <article class="embed-wrapper">
    } else {
      // note-embed: 'media' stays unset (markdown is not a media kind)
      // open : wrapper
      this.tag(`<article class="${fullOpts.cssNames.embedWrapper}">`);

      // open : title
      this.tag(`<div class="${fullOpts.cssNames.embedTitle}">`);
      if (!htmlHref) {
        this.tag(`<a class="${fullOpts.cssNames.wiki} ${fullOpts.cssNames.embed} ${fullOpts.cssNames.invalid}">`);
      } else {
        // build css string
        const cssClassArray: string[] = [];
        cssClassArray.push(fullOpts.cssNames.wiki);
        cssClassArray.push(fullOpts.cssNames.embed);
        // '<doctype>'
        if (doctype.length > 0) {
          const docTypeSlug: string = twine.slugify(doctype);
          cssClassArray.push(fullOpts.cssNames.doctype + docTypeSlug);
        }
        const css: string = cssClassArray.join(' ');
        // note-derived href is escapeHTML()'d (canonical 5-char escape from twine-utils)
        const safeHref: string = twine.escapeHTML(fullOpts.baseUrl + htmlHref);
        this.tag(`<a class="${css}" href="${safeHref}" data-href="${safeHref}">`);
      }
      // inner : title (note-derived display text, escapeHTML()'d)
      this.raw(twine.escapeHTML(htmlText));
      // close : title
      this.tag('</a>');
      this.tag('</div>');

      // open : embed link
      this.tag(`<div class="${fullOpts.cssNames.embedLink}">`);
      if (!htmlHref) {
        this.tag(`<a class="${fullOpts.cssNames.embedLinkIcon} ${fullOpts.cssNames.invalid}">`);
      } else {
        const safeHref: string = twine.escapeHTML(fullOpts.baseUrl + htmlHref);
        this.tag(`<a class="${fullOpts.cssNames.embedLinkIcon}" href="${safeHref}" data-href="${safeHref}">`);
      }
      // inner : embed link
      this.tag(`<i class="${fullOpts.cssNames.linkIcon}"></i>`);
      // close : embed link
      this.tag('</a>');
      this.tag('</div>');

      // open : embed content
      this.tag(`<div class="${fullOpts.cssNames.embedContent}">`);
      // inner : embed content (already-rendered html string, or an error placeholder)
      const htmlContent: string | undefined = fullOpts.resolveEmbedContent?.(undefined, filename, hText);
      if (!htmlContent) {
        // errorContent is consumer config (intentional); the note-derived filename is escaped
        this.raw(fullOpts.embeds.errorContent + '\'' + twine.escapeHTML(filename) + '\'');
      } else {
        // resolver-delegated content is intentional, already-rendered HTML — stays raw
        this.raw(htmlContent);
      }
      // close : embed content
      this.tag('</div>');

      // close : wrapper
      this.tag('</article>');
    }
  }

  // util

  function top<T>(stack: T[]): T {
    return stack[stack.length - 1];
  }
}
