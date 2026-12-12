// Re-export mdast cases for remark tests (includes header cases; node data.item
// key order matches WikiLinkData / WikiEmbedData in micromark-extension-wikirefs).

export {
  mdastCases,
  mdastWikiAttrCases,
  mdastWikiLinkCases,
  mdastWikiEmbedCases,
  mdastWikiAttrUnprefixedCases,
  mdastWikiAttrPrefixedCases,
  mdastWikiLinkTypedCases,
  mdastWikiLinkUntypedCases,
  mdastBuilderCases,
} from '../../../mdast-util-wikirefs/test/cases/index.js';
