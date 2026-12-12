import assert from 'node:assert/strict';

import * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';

import { fromMarkdownWikiRefs, toMarkdownWikiRefs } from '../../dist/index.js';

describe('cross-module', () => {

  describe('fromMarkdown', () => {

    it('enter keys must match token keys (unless handled in resolve)', () => {
      const fromMarkdownPlugin = fromMarkdownWikiRefs();
      const wikiattrs = fromMarkdownPlugin[0];
      const wikilinks = fromMarkdownPlugin[1];
      const wikiembeds = fromMarkdownPlugin[2];
      if (!wikiattrs.enter) { assert.fail(); }
      if (!wikilinks.enter) { assert.fail(); }
      if (!wikiembeds.enter) { assert.fail(); }
      // wikiattr
      assert.deepStrictEqual(Object.keys(wikiattrs.enter), [
        'wikiAttrBox',
      ]);
      // wikilink
      assert.deepStrictEqual(Object.keys(wikilinks.enter), [
        wikirefsExtension.WikiRefToken.wikiLink,
      ]);
      // wikiembed
      assert.deepStrictEqual(Object.keys(wikiembeds.enter), [
        wikirefsExtension.WikiRefToken.wikiEmbed,
        wikirefsExtension.WikiRefToken.wikiEmbedText,
      ]);
    });

    it('exit keys must match \'WikiRefToken\' keys (unless handled in resolve)', () => {
      const fromMarkdownPlugin = fromMarkdownWikiRefs();
      const wikiattrs = fromMarkdownPlugin[0];
      const wikilinks = fromMarkdownPlugin[1];
      const wikiembeds = fromMarkdownPlugin[2];
      if (!wikiattrs.exit) { assert.fail(); }
      if (!wikilinks.exit) { assert.fail(); }
      if (!wikiembeds.exit) { assert.fail(); }
      assert.deepStrictEqual(Object.keys(wikiattrs.exit), [
        // see 'resolveWikiAttrs()'
        'wikiAttrKey',
        'wikiAttrVal',
        'wikiAttrBox',
      ]);
      assert.deepStrictEqual(Object.keys(wikilinks.exit), [
        wikirefsExtension.WikiRefToken.wikiLinkTypeTxt,
        wikirefsExtension.WikiRefToken.wikiLinkFileNameTxt,
        wikirefsExtension.WikiRefToken.wikiLinkHeaderTxt,
        wikirefsExtension.WikiRefToken.wikiLinkLabelTxt,
        wikirefsExtension.WikiRefToken.wikiLink,
      ]);
      assert.deepStrictEqual(Object.keys(wikiembeds.exit), [
        wikirefsExtension.WikiRefToken.wikiEmbedFileNameTxt,
        wikirefsExtension.WikiRefToken.wikiEmbedHeaderTxt,
        wikirefsExtension.WikiRefToken.wikiEmbedLabelTxt,
        wikirefsExtension.WikiRefToken.wikiEmbed,
        wikirefsExtension.WikiRefToken.wikiEmbedText,
      ]);
    });

  });

  describe('toMarkdown', () => {

    it('handler keys must match mdast node keys', () => {
      const toMarkdownPlugin = toMarkdownWikiRefs();
      if (!toMarkdownPlugin.extensions) { assert.fail(); }
      const wikiattrs = toMarkdownPlugin.extensions[0];
      const wikilinks = toMarkdownPlugin.extensions[1];
      const wikiembeds = toMarkdownPlugin.extensions[2];
      if (!wikiattrs.handlers) { assert.fail(); }
      if (!wikilinks.handlers) { assert.fail(); }
      if (!wikiembeds.handlers) { assert.fail(); }
      if (!toMarkdownPlugin.extensions) { assert.fail(); }
      assert.deepStrictEqual(Object.keys(wikiattrs.handlers), [
        // see 'startAttrBoxDataNode.type'
        // note: redundant naming because 'case-conversion' <-> caseConversion
        // seems to not be working...
        'attrbox-data',
        'attrboxData',
      ]);
      assert.deepStrictEqual(Object.keys(wikilinks.handlers), [
        // see 'startWikiLinkNode.type'
        'wikilink',
        // render-only sibling anchor for a valid-file/invalid-header ref —
        // serializes to '' (the wikilink node carries the full raw text)
        'wikiHeaderInvalid',
      ]);
      assert.deepStrictEqual(Object.keys(wikiembeds.handlers), [
        // see 'startWikiEmbedNode.type'
        'wikiembed',
      ]);
    });

  });

});
