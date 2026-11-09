// import

import type { TestCaseMdast, TestCaseMdastBuilder } from '../types.js';

import { mdastWikiAttrUnprefixedCases } from './mdast-wikiattr-unprefixed.js';
import { mdastWikiAttrPrefixedCases } from './mdast-wikiattr-prefixed.js';
import { mdastWikiLinkTypedCases } from './mdast-wikilink-typed.js';
import { mdastWikiLinkUntypedCases } from './mdast-wikilink-untyped.js';
import { mdastWikiEmbedCases } from './mdast-wikiembed.js';

import { mdastAttrBoxCases } from './mdast-attrbox-builder.js';


/* eslint-disable @stylistic/indent */
const mdastWikiAttrCases : TestCaseMdast[] = ([] as TestCaseMdast[]).concat(mdastWikiAttrUnprefixedCases)
                                                                    .concat(mdastWikiAttrPrefixedCases);
const mdastWikiLinkCases : TestCaseMdast[] = ([] as TestCaseMdast[]).concat(mdastWikiLinkTypedCases)
                                                                    .concat(mdastWikiLinkUntypedCases);
const mdastCases         : TestCaseMdast[] = ([] as TestCaseMdast[]).concat(mdastWikiAttrCases)
                                                                    .concat(mdastWikiLinkCases)
                                                                    .concat(mdastWikiEmbedCases);
const mdastBuilderCases  : TestCaseMdastBuilder[] = ([] as TestCaseMdastBuilder[]).concat(mdastAttrBoxCases);
/* eslint-enable @stylistic/indent */

// export

export { mdastWikiAttrUnprefixedCases } from './mdast-wikiattr-unprefixed.js';
export { mdastWikiAttrPrefixedCases } from './mdast-wikiattr-prefixed.js';
export { mdastWikiLinkTypedCases } from './mdast-wikilink-typed.js';
export { mdastWikiLinkUntypedCases } from './mdast-wikilink-untyped.js';

export {
  // render cases
  mdastCases,
  mdastWikiAttrCases,
  mdastWikiLinkCases,
  mdastWikiEmbedCases,
  // builder cases
  mdastBuilderCases,
};
