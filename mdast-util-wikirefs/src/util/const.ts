// mdast-util-wikirefs' OWN vocab consts (mdast node types + embed media kinds; toMarkdown
// dispatches handlers on `Node.type`, which must equal these). Kept local so this package
// needs no runtime dep on kernel-contract — test/kernel-conform (kernel-contract = devDep
// only) asserts these align with the kernel spec.
// NB: WIKI values are a cross-package AST contract (remark-wikirefs + downstream handlers).

export const WIKI = {
  ATTR  : 'wikiattr',
  LINK  : 'wikilink',
  EMBED : 'wikiembed',
} as const;

export const MEDIA = {
  PDF   : 'pdf',
  AUDIO : 'audio',
  IMAGE : 'image',
  VIDEO : 'video',
} as const;
