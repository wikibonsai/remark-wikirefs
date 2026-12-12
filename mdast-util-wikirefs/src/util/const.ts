/**
 * local vocab consts (no runtime dep on kernel-contract); test/kernel-conform.spec.ts pins them.
 * WIKI values are mdast node types: toMarkdown and downstream handlers dispatch on them
 */

export const WIKI: {
  readonly ATTR: 'wikiattr';
  readonly LINK: 'wikilink';
  readonly EMBED: 'wikiembed';
} = {
  ATTR  : 'wikiattr',
  LINK  : 'wikilink',
  EMBED : 'wikiembed',
};

export const MEDIA: {
  readonly PDF: 'pdf';
  readonly AUDIO: 'audio';
  readonly IMAGE: 'image';
  readonly VIDEO: 'video';
} = {
  PDF   : 'pdf',
  AUDIO : 'audio',
  IMAGE : 'image',
  VIDEO : 'video',
};
