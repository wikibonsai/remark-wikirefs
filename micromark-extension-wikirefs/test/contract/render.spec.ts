import assert from 'node:assert/strict';
import { micromark } from 'micromark';
import type { Extension, HtmlExtension } from 'micromark-util-types';

import type { WikiRefsOptions } from '../../src';
import {
  htmlWikiAttrs,
  htmlWikiEmbeds,
  htmlWikiLinks,
  htmlWikiRefs,
  syntaxWikiAttrs,
  syntaxWikiEmbeds,
  syntaxWikiLinks,
  syntaxWikiRefs,
} from '../../src';


interface RenderCase {
  mkdn: string;
  opts?: Partial<WikiRefsOptions>;
  html: string;
}

interface ConstructCase {
  syntax: (opts?: Partial<WikiRefsOptions>) => Extension;
  html: (opts?: Partial<WikiRefsOptions>) => HtmlExtension;
  mkdn: string;
  expected: string;
}

const noHref = (): undefined => undefined;

describe('contract: markdown renders to html through the micromark extensions', () => {

  const testRender = (params: RenderCase) => (): void => {
    const actual: string = micromark(params.mkdn, {
      extensions: [syntaxWikiRefs(params.opts)],
      htmlExtensions: [htmlWikiRefs(params.opts)],
    });
    assert.strictEqual(actual, params.html);
  };

  const testConstruct = (params: ConstructCase) => (): void => {
    const actual: string = micromark(params.mkdn, {
      extensions: [params.syntax()],
      htmlExtensions: [params.html()],
    });
    assert.strictEqual(actual, params.expected);
  };

  describe('success', () => {

    it('an untyped wikilink renders an anchor', testRender({
      mkdn: '[[fname-a]]',
      html: '<p><a class="wiki link" href="/fname-a" data-href="/fname-a">fname a</a></p>',
    }));

    it('a typed wikilink in text carries the type and reftype classes', testRender({
      mkdn: 'see :linktype::[[fname-a]]',
      html:
        '<p>see <a class="wiki link type reftype__linktype" href="/fname-a" data-href="/fname-a">fname a</a></p>',
    }));

    it('a header slugs into the href fragment and a label becomes the text', testRender({
      mkdn: '[[fname-a#Some Header|a label]]',
      html:
        '<p><a class="wiki link" href="/fname-a#some-header" data-href="/fname-a#some-header">a label</a></p>',
    }));

    it('a note embed renders an article around the resolved content', testRender({
      mkdn: '![[fname-a]]',
      opts: {
        resolveEmbedContent: (_env: unknown, fname: string): string => `<p>${fname} body</p>`,
      },
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     '<p>'
          +       'fname-a body'
          +     '</p>'
          +   '</div>'
          + '</article>',
    }));

    it('a note embed header slugs into both hrefs', testRender({
      mkdn: '![[fname-a#Head]]',
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a#head" data-href="/fname-a#head">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a#head" data-href="/fname-a#head">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'fname-a embed content'
          +   '</div>'
          + '</article>',
    }));

    it('a pdf embed renders an object with a fallback link', testRender({
      mkdn: '![[doc.pdf]]',
      html: '<figure class="embed-media" src="doc.pdf" alt="doc.pdf">'
          +   '<object class="embed-pdf" data="/doc.pdf" type="application/pdf">'
          +     '<a href="/doc.pdf">'
          +       'doc.pdf'
          +     '</a>'
          +   '</object>'
          + '</figure>',
    }));

    it('an audio embed renders an audio element', testRender({
      mkdn: '![[audio.mp3]]',
      html: '<figure class="embed-media" src="audio.mp3" alt="audio.mp3">'
          +   '<audio class="embed-audio" controls type="audio/mp3" src="/audio.mp3">'
          +   '</audio>'
          + '</figure>',
    }));

    it('an image embed renders an img element', testRender({
      mkdn: '![[img.png]]',
      html:
        '<figure class="embed-media" src="img.png" alt="img.png"><img class="embed-image" src="/img.png" alt="img.png"></figure>',
    }));

    it('a video embed renders a video element', testRender({
      mkdn: '![[video.mp4]]',
      html: '<figure class="embed-media" src="video.mp4" alt="video.mp4">'
          +   '<video class="embed-video" controls type="video/mp4" src="/video.mp4">'
          +   '</video>'
          + '</figure>',
    }));

    it('a media embed label becomes a figcaption', testRender({
      mkdn: '![[img.png|a caption]]',
      html: '<figure class="embed-media" src="img.png" alt="img.png">'
          +   '<img class="embed-image" src="/img.png" alt="img.png">'
          +   '<figcaption>'
          +     'a caption'
          +   '</figcaption>'
          + '</figure>',
    }));

    it('a wikiattr block renders no html', testRender({
      mkdn: 'linktype::[[fname-a]]\n',
      html: '',
    }));

    it('a wikiattr list renders no html', testRender({
      mkdn: ':linktype::\n'
          + '- [[fname-a]]\n'
          + '- [[fname-b]]\n',
      html: '',
    }));

    it('text after a wikiattr block still renders', testRender({
      mkdn: 'linktype::[[fname-a]]\n'
          + '\n'
          + 'body',
      html: '<p>body</p>',
    }));

  });

  describe('success: options', () => {

    it('baseUrl prefixes the href', testRender({
      mkdn: '[[fname-a]]',
      opts: { baseUrl: '/base' },
      html:
        '<p><a class="wiki link" href="/base/fname-a" data-href="/base/fname-a">fname a</a></p>',
    }));

    it('cssNames replace the link classes', testRender({
      mkdn: '[[fname-a]]',
      opts: { cssNames: { wiki: 'w', link: 'l' } },
      html: '<p><a class="w l" href="/fname-a" data-href="/fname-a">fname a</a></p>',
    }));

    it('cssNames replace the embed wrapper class', testRender({
      mkdn: '![[fname-a]]',
      opts: { cssNames: { embedWrapper: 'ew' } },
      html: '<article class="ew">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'fname-a embed content'
          +   '</div>'
          + '</article>',
    }));

    it('resolveHtmlText sets the link text', testRender({
      mkdn: '[[fname-a]]',
      opts: { resolveHtmlText: (fname: string): string => 'T:' + fname },
      html: '<p><a class="wiki link" href="/fname-a" data-href="/fname-a">T:fname-a</a></p>',
    }));

    it('resolveDocType adds a slugified doctype class to a link', testRender({
      mkdn: '[[fname-a]]',
      opts: { resolveDocType: (): string => 'Doc Type' },
      html:
        '<p><a class="wiki link doctype__doc-type" href="/fname-a" data-href="/fname-a">fname a</a></p>',
    }));

    it('resolveDocType adds a slugified doctype class to a note embed', testRender({
      mkdn: '![[fname-a]]',
      opts: { resolveDocType: (): string => 'Doc Type' },
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed doctype__doc-type" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'fname-a embed content'
          +   '</div>'
          + '</article>',
    }));

    it('resolveMkdnHeader returning true keeps the header in one anchor', testRender({
      mkdn: '[[fname-a#h]]',
      opts: { resolveMkdnHeader: (): boolean => true },
      html: '<p><a class="wiki link" href="/fname-a#h" data-href="/fname-a#h">fname a</a></p>',
    }));

  });

  describe('success: one construct at a time', () => {

    it('the wikilink extensions leave an embed as text', testConstruct({
      syntax: syntaxWikiLinks,
      html: htmlWikiLinks,
      mkdn: '![[fname-a]] and [[fname-b]]',
      expected:
        '<p>![[fname-a]] and <a class="wiki link" href="/fname-b" data-href="/fname-b">fname b</a></p>',
    }));

    it('the wikiembed extensions leave a wikilink as text', testConstruct({
      syntax: syntaxWikiEmbeds,
      html: htmlWikiEmbeds,
      mkdn: '[[fname-a]]',
      expected: '<p>[[fname-a]]</p>',
    }));

    it('the wikiattr extensions consume the attr block', testConstruct({
      syntax: syntaxWikiAttrs,
      html: htmlWikiAttrs,
      mkdn: 'linktype::[[fname-a]]\n'
          + 'text',
      expected: '<p>text</p>',
    }));

  });

  describe('error', () => {

    it('a note embed without content renders the default error content', testRender({
      mkdn: '![[fname-a]]',
      opts: { resolveEmbedContent: noHref },
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'Error: Content not found for \'fname-a\''
          +   '</div>'
          + '</article>',
    }));

    it('embeds.errorContent replaces the error prefix for empty content', testRender({
      mkdn: '![[fname-a]]',
      opts: {
        resolveEmbedContent: (): string => '',
        embeds: { enable: true, title: 'Embed Content', errorContent: 'Missing: ' },
      },
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'Missing: \'fname-a\''
          +   '</div>'
          + '</article>',
    }));

    it('the error content escapes the filename', testRender({
      mkdn: '![[a<b]]',
      opts: { resolveEmbedContent: noHref },
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/ab" data-href="/ab">'
          +       'a&lt;b'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/ab" data-href="/ab">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'Error: Content not found for \'a&lt;b\''
          +   '</div>'
          + '</article>',
    }));

  });

  describe('edge', () => {

    it('a wikilink without an href renders invalid with its raw text', testRender({
      mkdn: '[[zombie]]',
      opts: { resolveHtmlHref: noHref },
      html: '<p><a class="wiki link invalid">[[zombie]]</a></p>',
    }));

    it('an invalid typed wikilink keeps its type, header, and label in the raw text', testRender({
      mkdn: ':t::[[zombie#h|lbl]]',
      opts: { resolveHtmlHref: noHref },
      html: '<p><a class="wiki link invalid">:t::[[zombie#h|lbl]]</a></p>',
    }));

    it('a header resolveMkdnHeader rejects renders a second invalid header anchor', testRender({
      mkdn: '[[fname-a#Missing]]',
      opts: { resolveMkdnHeader: (): boolean => false },
      html: '<p>'
          +   '<a class="wiki link" href="/fname-a" data-href="/fname-a">'
          +     'fname a'
          +   '</a>'
          +   '<a class="wiki header invalid" href="/fname-a#missing" data-href="/fname-a#missing">'
          +     '#Missing'
          +   '</a>'
          + '</p>',
    }));

    it('a note embed without an href renders invalid anchors', testRender({
      mkdn: '![[zombie]]',
      opts: { resolveHtmlHref: noHref },
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed invalid">'
          +       'zombie'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon invalid">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'zombie embed content'
          +   '</div>'
          + '</article>',
    }));

    it('a media embed without an href drops its src', testRender({
      mkdn: '![[img.png]]',
      opts: { resolveHtmlHref: noHref },
      html:
        '<figure class="embed-media" src="img.png" alt="img.png"><img class="embed-image" alt="img.png"></figure>',
    }));

    it('a resolveHtmlText that returns nothing falls back to the filename', testRender({
      mkdn: '[[fname-a]]',
      opts: { resolveHtmlText: noHref },
      html: '<p><a class="wiki link" href="/fname-a" data-href="/fname-a">fname-a</a></p>',
    }));

    it('an empty header adds no fragment', testRender({
      mkdn: '[[fname-a#]]',
      html: '<p><a class="wiki link" href="/fname-a" data-href="/fname-a">fname a</a></p>',
    }));

    it('a mid-text note embed renders inside its paragraph', testRender({
      mkdn: 'a ![[fname-a]] b',
      html: '<p>'
          +   'a '
          +   '<article class="embed-wrapper">'
          +     '<div class="embed-title">'
          +       '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +         'fname a'
          +       '</a>'
          +     '</div>'
          +     '<div class="embed-link">'
          +       '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +         '<i class="link-icon">'
          +         '</i>'
          +       '</a>'
          +     '</div>'
          +     '<div class="embed-content">'
          +       'fname-a embed content'
          +     '</div>'
          +   '</article>'
          +   ' b'
          + '</p>',
    }));

    it('html in a label is escaped', testRender({
      mkdn: '[[fname-a|label <b>]]',
      html: '<p><a class="wiki link" href="/fname-a" data-href="/fname-a">label &lt;b&gt;</a></p>',
    }));

    it('html in an invalid wikilink is escaped', testRender({
      mkdn: '[[a<b>]]',
      opts: { resolveHtmlHref: noHref },
      html: '<p><a class="wiki link invalid">[[a&lt;b&gt;]]</a></p>',
    }));

    it('a quote in a resolved href is escaped', testRender({
      mkdn: '[[a"b]]',
      opts: { resolveHtmlHref: (): string => '/a"b' },
      html: '<p><a class="wiki link" href="/a&quot;b" data-href="/a&quot;b">a&quot;b</a></p>',
    }));

    it('links.enable off leaves a wikilink as text', testRender({
      mkdn: '[[fname-a]]',
      opts: { links: { enable: false, overrideEmbeds: false } },
      html: '<p>[[fname-a]]</p>',
    }));

    it('embeds.enable off leaves an embed as text', testRender({
      mkdn: '![[fname-a]]',
      opts: {
        embeds: {
          enable: false,
          title: 'Embed Content',
          errorContent: 'Error: Content not found for ',
        },
      },
      html: '<p>![[fname-a]]</p>',
    }));

    it('attrs.enable off renders a wikiattr line as text and a link', testRender({
      mkdn: 'linktype::[[fname-a]]\n',
      opts: { attrs: { enable: false } },
      html:
        '<p>linktype::<a class="wiki link" href="/fname-a" data-href="/fname-a">fname a</a></p>\n',
    }));

    it('an empty wikilink stays text', testRender({
      mkdn: '[[]]',
      html: '<p>[[]]</p>',
    }));

    it('an unclosed wikilink stays text', testRender({
      mkdn: '[[a',
      html: '<p>[[a</p>',
    }));

  });

});
