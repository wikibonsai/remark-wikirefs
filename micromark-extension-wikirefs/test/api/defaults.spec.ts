import assert from 'node:assert/strict';

import {
  defaultsWikiAttrs,
  defaultsWikiEmbeds,
  defaultsWikiLinks,
  defaultsWikiRefs,
  resolveEmbedContent,
  resolveHtmlHref,
  resolveHtmlText,
} from '../../src';


interface ResolverCase {
  resolver: (fname: string) => string;
  fname: string;
  expected: string;
}

interface EmbedContentCase {
  fname?: string;
  expected: string;
}

interface DefaultsCase {
  defaults: () => unknown;
  expected: unknown;
}

describe('option defaults', () => {

  const testResolver = (params: ResolverCase) => (): void => {
    assert.strictEqual(params.resolver(params.fname), params.expected);
  };

  const testEmbedContent = (params: EmbedContentCase) => (): void => {
    assert.strictEqual(resolveEmbedContent(undefined, params.fname), params.expected);
  };

  const testDefaults = (params: DefaultsCase) => (): void => {
    assert.deepStrictEqual(params.defaults(), params.expected);
  };

  describe('resolveHtmlText', () => {

    it('hyphens become spaces', testResolver({
      resolver: resolveHtmlText,
      fname: 'fname-a-b',
      expected: 'fname a b',
    }));

    it('a filename without hyphens stays as is', testResolver({
      resolver: resolveHtmlText,
      fname: 'Fname A',
      expected: 'Fname A',
    }));

  });

  describe('resolveHtmlHref', () => {

    it('a note filename becomes a root slug', testResolver({
      resolver: resolveHtmlHref,
      fname: 'My File',
      expected: '/my-file',
    }));

    it('a media filename keeps its extension', testResolver({
      resolver: resolveHtmlHref,
      fname: 'img.png',
      expected: '/img.png',
    }));

    it('a media extension keeps its case while the name is slugified', testResolver({
      resolver: resolveHtmlHref,
      fname: 'My Pic.PNG',
      expected: '/my-pic.PNG',
    }));

  });

  describe('resolveEmbedContent', () => {

    it('names the embedded file', testEmbedContent({
      fname: 'fname-a',
      expected: 'fname-a embed content',
    }));

    it('without a filename the placeholder has no name', testEmbedContent({
      expected: ' embed content',
    }));

  });

  describe('default option objects', () => {

    it('defaultsWikiRefs', testDefaults({
      defaults: defaultsWikiRefs,
      expected: {
        resolveHtmlHref: resolveHtmlHref,
        resolveHtmlText: resolveHtmlText,
        baseUrl: '',
        cssNames: {
          wiki: 'wiki',
          invalid: 'invalid',
          header: 'header',
          doctype: 'doctype__',
        },
        attrs: { enable: true, render: true },
        links: { enable: true },
        embeds: { enable: true },
      },
    }));

    it('defaultsWikiAttrs', testDefaults({
      defaults: defaultsWikiAttrs,
      expected: {
        cssNames: {
          attr: 'attr',
          reftype: 'reftype__',
          attrbox: 'attrbox',
          attrItem: 'attr-item',
        },
        attrs: {
          enable: true,
          render: true,
          title: 'Attributes',
          toMarkdown: {
            format: 'none',
            listKind: 'mkdn',
            prefixed: true,
          },
        },
      },
    }));

    it('defaultsWikiLinks', testDefaults({
      defaults: defaultsWikiLinks,
      expected: {
        cssNames: {
          link: 'link',
          type: 'type',
          reftype: 'reftype__',
          attrbox: 'attrbox',
        },
        links: { enable: true, overrideEmbeds: false },
      },
    }));

    it('defaultsWikiEmbeds', testDefaults({
      defaults: defaultsWikiEmbeds,
      expected: {
        resolveEmbedContent: resolveEmbedContent,
        cssNames: {
          embed: 'embed',
          embedWrapper: 'embed-wrapper',
          embedTitle: 'embed-title',
          embedLink: 'embed-link',
          embedContent: 'embed-content',
          embedLinkIcon: 'embed-link-icon',
          linkIcon: 'link-icon',
          embedMedia: 'embed-media',
          embedAudio: 'embed-audio',
          embedImage: 'embed-image',
          embedVideo: 'embed-video',
          embedPDF: 'embed-pdf',
        },
        embeds: {
          enable: true,
          title: 'Embed Content',
          errorContent: 'Error: Content not found for ',
        },
      },
    }));

    it('each call returns a fresh object', (): void => {
      assert.notStrictEqual(defaultsWikiRefs(), defaultsWikiRefs());
    });

  });

});
