// Re-export mdast test types so remark has a local types entry point.
// Case node data.item keys follow WikiLinkData / WikiEmbedData order
// (see micromark-extension-wikirefs src/util/types.ts).

export type { TestCaseMdast, TestCaseMdastBuilder } from '../../mdast-util-wikirefs/test/types.js';
