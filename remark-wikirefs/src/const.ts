// remark-wikirefs' OWN vocab consts (mdast node types, produced by mdast-util-wikirefs;
// the embed-hoist transformer dispatches on `node.type`). Kept local so this package needs
// no runtime dep on kernel-contract — test/kernel-conform (kernel-contract = devDep only)
// asserts these align with the kernel spec.

export const WIKI = {
  EMBED : 'wikiembed',
} as const;
