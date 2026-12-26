# `mdast-util-wikirefs`

[![A WikiBonsai Project](https://img.shields.io/badge/%F0%9F%8E%8B-A%20WikiBonsai%20Project-brightgreen)](https://github.com/wikibonsai/wikibonsai)
[![underhood: no magic](https://underhood-badge.netlify.app/badges/code-only.svg)](https://underhood-badge.netlify.app)
[![NPM package](https://img.shields.io/npm/v/@wikibonsai/mdast-util-wikirefs)](https://npmjs.org/package/@wikibonsai/mdast-util-wikirefs)

Extension for [`mdast-util-from-markdown`](https://github.com/syntax-tree/mdast-util-from-markdown) and [`mdast-util-to-markdown`](https://github.com/syntax-tree/mdast-util-to-markdown) to support [wikirefs](https://github.com/wikibonsai/wikirefs) (including `[[wikilinks]]`). Converts the token stream produced by [`micromark-extension-wikirefs`](https://github.com/wikibonsai/remark-wikirefs/tree/master/micromark-extension-wikirefs) into an abstract syntax tree.

Note that this plugin only parses the input -- it is up to you to assign appropriate linking information and/or index relationships between files.

Using [`remark`](https://github.com/remarkjs/remark)? You probably shouldn't use this package directly, but instead use [`remark-wikirefs`](https://github.com/wikibonsai/remark-wikirefs/tree/master/remark-wikirefs). See [`wikirefs-spec`](https://github.com/wikibonsai/wikirefs/blob/main/wikirefs/spec) for a full description of the supported syntax.

🕸 Weave a semantic web in your [🎋 WikiBonsai](https://github.com/wikibonsai/wikibonsai) digital garden.

## Install

This package is [ESM only](https://gist.github.com/sindresorhus/a39789f98801d908bbc7ff3ecc99d99c). Install [`mdast-util-wikirefs`](https://www.npmjs.com/package/@wikibonsai/mdast-util-wikirefs) on `npm`.

```
$ npm install @wikibonsai/mdast-util-wikirefs
```

## Use

### Markdown to AST

#### WikiRefs (MKDN -> AST)

To use all wiki constructs, use `wikirefs`:

```javascript
import fromMarkdown from 'mdast-util-from-markdown'
import { syntaxWikiRefs } from '@wikibonsai/micromark-extension-wikirefs'
import { fromMarkdownWikiRefs } from '@wikibonsai/mdast-util-wikirefs'

let ast = fromMarkdown('[[fname]]', {
  extensions: [syntaxWikiRefs()],
  mdastExtensions: [fromMarkdownWikiRefs()]
})
```

See specific abstract syntax tree node forms below...

#### WikiAttrs (MKDN -> AST)

The corresponding `wikiattr` node for...

```markdown
':attrtype::[[fname]]\n'
```

...is first converted to a data node which takes the form below:

```json
{
  "type": "attrbox-data",
  "data": {
    "items": {
      "attrtype": [
        {
          "type": "wiki",
          "doctype": "",
          "filename": "fname",
          "htmlHref": "/fname-url",
          "htmlText": "title",
          "baseUrl": "",
        }
      ],
    },
  }
}
```

Data nodes like this are then extracted after render, are merged, and a single attrbox node is generated and inserted at the top of the document in the abstract syntax tree (see `initWikiAttrBox` below). It has the form below, where:

* `data.items` contains the original markdown source parsed into the individual components of the wikiattr.
* each attrtype gets an `attr-group` (`<div class="attr-item">`) holding its `attr-key` (`<dt>`) and `attr-val` (`<dd>`) nodes; the attrtype's `reftype__` class rides the `<dt>`, the `wikiattr` anchor carries structure and doctype classes only.

```json
{
  "type": "attrbox",
  "data": {
    "items": {
      "attrtype": [
        {
          "type": "wiki",
          "doctype": "",
          "filename": "fname",
          "htmlHref": "/fname-url",
          "htmlText": "title",
          "baseUrl": "",
        }
      ],
    },
    "hName": "aside",
    "hProperties": {
      "className": ["attrbox"],
    },
  },
  "children": [{
    "type": "attrbox-list",
    "data": { "hName": "dl" },
    "children": [{
      "type": "attr-group",
      "data": {
        "hName": "div",
        "hProperties": { "className": ["attr-item"] },
      },
      "children": [
        {
          "type": "attr-key",
          "data": {
            "hName": "dt",
            "hProperties": { "className": ["reftype__attrtype"] },
          },
          "children": [{
            "type": "text",
            "value": "attrtype",
          }],
        }, {
          "type": "attr-val",
          "data": { "hName": "dd" },
          "children": [{
            "type": "wikiattr",
            "children": [{
              "type": "text",
              "value": "title",
            }],
            "data": {
              "hName": "a",
              "hProperties": {
                "className": ["attr", "wiki"],
                "href": "/fname-url",
                "dataHref": "/fname-url",
              },
            }
          }],
        },
      ],
    }],
  }],
}
```

To use only the wikiattr construct:

```javascript
import fromMarkdown from 'mdast-util-from-markdown';
import { syntaxWikiAttrs } from '@wikibonsai/micromark-extension-wikirefs';
import { fromMarkdownWikiAttrs } from '@wikibonsai/mdast-util-wikirefs';

let ast = fromMarkdown(':attrtype::[[fname]]\n', {
  extensions: [syntaxWikiAttrs()],
  mdastExtensions: [fromMarkdownWikiAttrs()]
});
```

#### WikiLinks (MKDN -> AST)

The corresponding `wikilink` node for...

```markdown
[[fname]]
```

...in the abstract syntax tree has the form below, where:

* `data.item` contains the original markdown source parsed into the individual components of the wikilink: `filename` and the optional `linktype`, `header`, and `label` as written, plus the resolved `htmlHref`, `htmlText`, and `doctype`.

```json
{
  "type": "wikilink",
  "children": [{
    "type": "text",
    "value": "title",
  }],
  "data": {
    "item": {
      "filename": "fname",
      "doctype": "",
      "label": "",
      "linktype": "",
      "htmlHref": "/fname-url",
      "htmlText": "title",
    },
    "hName": "a",
    "hProperties": {
      "className": ["wiki", "link"],
      "dataHref": "/fname-url",
      "href": "/fname-url",
    },
  }
}
```

Typed wikilinks fill in the `linktype` `data.item` value and add the `type` and `reftype__<linktype>` classes:

```markdown
:linktype::[[fname]]
```

```json
{
  "type": "wikilink",
  // ...
  "data": {
    "item": {
      // ...
      "linktype": "linktype",
    },
    "hName": "a",
    "hProperties": {
      "className": ["wiki", "link", "type", "reftype__linktype"],
      // ...
    },
  }
}
```

To use only the wikilink construct:

```javascript
import fromMarkdown from 'mdast-util-from-markdown';
import { syntaxWikiLinks } from '@wikibonsai/micromark-extension-wikirefs';
import { fromMarkdownWikiLinks } from '@wikibonsai/mdast-util-wikirefs';

let ast = fromMarkdown('[[fname]]', {
  extensions: [syntaxWikiLinks()],
  mdastExtensions: [fromMarkdownWikiLinks()]
});
```

#### WikiEmbeds (MKDN -> AST)

The corresponding `wikiembed` node for...

```markdown
![[fname]]
![[audio.mp3]]
![[image.png]]
![[video.mp4]]
```

...in the abstract syntax tree has the form below, where:

* `data.item` contains the original markdown source parsed into the individual components of the wikiembed, plus the resolved `htmlHref`, `doctype`, and (for media) `media` kind.
* the `wikiembed` node is the block element itself: an `<article class="embed-wrapper">` for a markdown (note) embed, or a `<figure class="embed-media">` for a media embed.
* `data.midText` is `true` for an embed that appeared mid-paragraph; `remark-wikirefs` hoists such nodes out of their paragraph.

```json
{
  "type": "wikiembed",
  "data": {
    "item": {
      "doctype": "",
      "filename": "embed-doc",
      "htmlHref": "/fname-url",
    },
    "midText": false,
    "hName": "article",
    "hProperties": {
      "className": ["embed-wrapper"],
    },
  },
  "children": [{
    "type": "embed-mkdn-title",
    "data": {
      "hName": "div",
      "hProperties": {
        "className": ["embed-title"]
      }
    },
    "children": [{
      "type": "a",
      "data": {
        "hName": "a",
        "hProperties": {
          "className": ["wiki", "embed"],
          "dataHref": "/tests/fixtures/embed-doc",
          "href": "/tests/fixtures/embed-doc",
        }
      },
      "children": [{
        "type": "text",
        "value": "embedded document",
      }]
    }],
  }, {
    "type": "embed-mkdn-link",
    "data": {
      "hName": "div",
      "hProperties": {
        "className": ["embed-link"]
      }
    },
    "children": [{
      "type": "a",
      "data": {
        "hName": "a",
        "hProperties": {
          "className": ["embed-link-icon"],
          "dataHref": "/tests/fixtures/embed-doc",
          "href": "/tests/fixtures/embed-doc",
        }
      },
      "children": [{
        "type": "i",
        "data": {
          "hName": "i",
          "hProperties": {
            "className": ["link-icon"],
          }
        }
      }],
    }],
  }, {
    "type": "embed-mkdn-content",
    "data": {
      "hName": "div",
      "hProperties": {
        "className": ["embed-content"]
      }
    },
    "children": [{
      "type": "root",
      "children": [{
        "type": "paragraph",
        "children": [{
          "type": "text",
          "value": "Here is some content.",
        }]
      }],
    }],
  }],
},
{
  "type": "wikiembed",
  "data": {
    "item": {
      "doctype": "",
      "filename": "audio.mp3",
      "media": "audio",
      "htmlHref": "/fname-url",
    },
    "midText": false,
    "hName": "figure",
    "hProperties": {
      "className": ["embed-media"],
      "src": "audio.mp3",
      "alt": "audio.mp3",
    },
  },
  "children": [{
    "type": "embed-media-audio",
    "data": {
      "hName": "audio",
      "hProperties": {
        "controls": true,
        "className": ["embed-audio"],
        "src": "/tests/fixtures/audio.mp3",
        "type": "audio/mp3",
      }
    }
  }],
},
{
  "type": "wikiembed",
  "data": {
    "item": {
      "doctype": "",
      "filename": "image.png",
      "media": "image",
      "htmlHref": "/fname-url",
    },
    "midText": false,
    "hName": "figure",
    "hProperties": {
      "className": ["embed-media"],
      "src": "image.png",
      "alt": "image.png",
    },
  },
  "children": [{
    "type": "embed-media-image",
    "data": {
      "hName": "img",
      "hProperties": {
        "className": ["embed-image"],
        "src": "/tests/fixtures/image.png",
        "alt": "image.png",
      }
    }
  }],
},
{
  "type": "wikiembed",
  "data": {
    "item": {
      "doctype": "",
      "filename": "video.mp4",
      "media": "video",
      "htmlHref": "/fname-url",
    },
    "midText": false,
    "hName": "figure",
    "hProperties": {
      "className": ["embed-media"],
      "src": "video.mp4",
      "alt": "video.mp4",
    },
  },
  "children": [{
    "type": "embed-media-video",
    "data": {
      "hName": "video",
      "hProperties": {
        "controls": true,
        "className": ["embed-video"],
        "src": "/tests/fixtures/video.mp4",
        "type": "video/mp4",
      }
    }
  }],
}
```

To use only the wikiembed construct:

```javascript
import fromMarkdown from 'mdast-util-from-markdown';
import { syntaxWikiEmbeds } from '@wikibonsai/micromark-extension-wikirefs';
import { fromMarkdownWikiEmbeds } from '@wikibonsai/mdast-util-wikirefs';

let ast = fromMarkdown('![[fname]]', {
  extensions: [syntaxWikiEmbeds()],
  mdastExtensions: [fromMarkdownWikiEmbeds()]
});
```

### AST to Markdown

Taking the `ast`s from the previous example...

#### WikiRefs (AST -> MKDN)

```javascript
import { toMarkdown } from 'mdast-util-to-markdown'
import { toMarkdownWikiRefs } from '@wikibonsai/mdast-util-wikirefs'

let markdownString = toMarkdown(ast, {
  extensions: [toMarkdownWikiRefs()]
}).trim();
```

#### WikiAttrs (AST -> MKDN)

...result will be:

```markdown
:attrtype::[[fname]]
```

To use only the wikiattr construct:

```javascript
import { toMarkdown } from 'mdast-util-to-markdown'
import { toMarkdownWikiAttrs } from '@wikibonsai/mdast-util-wikirefs'

let markdownString = toMarkdown(ast, {
  extensions: [toMarkdownWikiAttrs()]
}).trim();
```

#### WikiLinks (AST -> MKDN)

...result will be:

```markdown
[[fname]]
```

To use only the wikilink construct:

```javascript
import { toMarkdown } from 'mdast-util-to-markdown'
import { toMarkdownWikiLinks } from '@wikibonsai/mdast-util-wikirefs'

let markdownString = toMarkdown(ast, {
  extensions: [toMarkdownWikiLinks()]
}).trim();
```

#### WikiEmbeds (AST -> MKDN)

...result will be:

```markdown
![[fname]]
![[audio.mp3]]
![[image.png]]
![[video.mp4]]
```

To use only the wikiembed construct:

```javascript
import { toMarkdown } from 'mdast-util-to-markdown'
import { toMarkdownWikiEmbeds } from '@wikibonsai/mdast-util-wikirefs'

let markdownString = toMarkdown(ast, {
  extensions: [toMarkdownWikiEmbeds()]
}).trim();
```

## Syntax

For syntax specifications, see the [wikirefs-spec](https://github.com/wikibonsai/wikirefs/tree/main/spec) repo.

## System

Each construct is a pair of mdast extensions: a fromMarkdown extension that turns the token events of [micromark-extension-wikirefs](https://github.com/wikibonsai/remark-wikirefs/tree/main/micromark-extension-wikirefs) into mdast nodes, and a toMarkdown extension that serializes those nodes back to wikiref text. `initWikiAttrBox()` runs over a finished tree and folds its `attrbox-data` nodes into one `attrbox` node. Wikiref markers come from [wikirefs](https://github.com/wikibonsai/wikirefs), slugs from [twine-utils](https://github.com/wikibonsai/twine-utils).

```mermaid
%% wb:diagram system
%% wb:unbound consumers
%% wb:role amber = writes state
%% wb:role blue = stateless compute
flowchart TB
    nodes["<b>nodes</b><br/>node types and node type names<br/>owns: nothing<hr/><i>src/util/types.ts, src/util/const.ts</i>"]

    subgraph build[" "]
        fromMarkdown["<b>fromMarkdown</b><br/>turns token events into attrbox-data, wikilink and wikiembed nodes with resolved href, text and embed content<br/>owns: nothing<hr/><i>src/lib/fromMarkdown-wikiref.ts, src/lib/fromMarkdown-wikiattr.ts, src/lib/fromMarkdown-wikilink.ts, src/lib/fromMarkdown-wikiembed.ts</i>"]
        attrbox["<b>attrbox</b><br/>folds a tree's attrbox-data nodes into one attrbox node, or resolves the wiki values of an attrbox already in the tree<br/>owns: nothing<hr/><i>src/lib/attrbox.ts</i>"]
    end

    toMarkdown["<b>toMarkdown</b><br/>serializes attrbox-data, wikilink and wikiembed nodes back to wikiref text<br/>owns: nothing<hr/><i>src/lib/toMarkdown-wikiref.ts, src/lib/toMarkdown-wikiattr.ts, src/lib/toMarkdown-wikilink.ts, src/lib/toMarkdown-wikiembed.ts</i>"]

    consumers["<b>consumers</b><br/>own the mdast tree and the fromMarkdown and toMarkdown calls"]

    nodes -.->|"the node types, the type names"| build
    nodes -.->|"the node types, the type names"| toMarkdown
    fromMarkdown -.->|"token events and options in, mdast nodes out"| consumers
    attrbox -.->|"tree and options in, attrbox node out"| consumers
    toMarkdown -.->|"mdast nodes and options in, markdown out"| consumers

    style build stroke:#c99a2e,stroke-width:2px,fill:none
    style toMarkdown stroke:#5a8fd6,stroke-width:2px,fill:none
    style consumers stroke-dasharray:6 4,fill:none
```

## API

### fromMarkdown extensions

#### `fromMarkdownWikiRefs()`

```ts
fromMarkdownWikiRefs(opts?: WikiRefsOptionOverrides): FromMarkdownExtension[]
```

The fromMarkdown extensions for every enabled construct, in the order attrs, links, embeds. Pass them in `mdastExtensions`, beside micromark's `syntaxWikiRefs()`.

- `opts`: the resolvers, css names and toggles (see [Options](#options)).
- returns: one extension per enabled construct.

#### `fromMarkdownWikiAttrs()`

```ts
fromMarkdownWikiAttrs(opts?: WikiRefsOptionOverrides): FromMarkdownExtension
```

The fromMarkdown extension for wikiattrs: each attr block becomes an `attrbox-data` node.

#### `fromMarkdownWikiLinks()`

```ts
fromMarkdownWikiLinks(opts?: WikiRefsOptionOverrides): FromMarkdownExtension
```

The fromMarkdown extension for wikilinks: a `wikilink` node (hName `a`) with its parts in `data.item`.

#### `fromMarkdownWikiEmbeds()`

```ts
fromMarkdownWikiEmbeds(opts?: WikiRefsOptionOverrides): FromMarkdownExtension
```

The fromMarkdown extension for wikiembeds: the `wikiembed` node is the block element itself.

### toMarkdown extensions

#### `toMarkdownWikiRefs()`

```ts
toMarkdownWikiRefs(opts?: WikiRefsOptionOverrides): ToMarkdownExtension
```

One toMarkdown extension bundling the handlers of every enabled construct.

#### `toMarkdownWikiAttrs()`

```ts
toMarkdownWikiAttrs(opts?: WikiRefsOptionOverrides): ToMarkdownExtension
```

The toMarkdown extension for wikiattrs: `attrbox-data` nodes back to attr lines, formatted by `attrs.toMarkdown`.

#### `toMarkdownWikiLinks()`

```ts
toMarkdownWikiLinks(opts?: WikiRefsOptionOverrides): ToMarkdownExtension
```

The toMarkdown extension for wikilinks: a `wikilink` node back to `:linktype::[[filename#header|label]]`.

#### `toMarkdownWikiEmbeds()`

```ts
toMarkdownWikiEmbeds(opts?: WikiRefsOptionOverrides): ToMarkdownExtension
```

The toMarkdown extension for wikiembeds: a `wikiembed` node back to `![[filename#header]]`.

### Attrbox builders

#### `initWikiAttrBox()`

```ts
initWikiAttrBox(tree: Uni.Node, opts?: WikiRefsOptionOverrides): AttrBoxNode | undefined
```

Folds the tree's `attrbox-data` nodes into one attrbox node. When a caml attrbox is already in the tree, it resolves the wiki values in that one instead.

- returns: the new attrbox node, or `undefined` when it filled a caml attrbox or found no attr data.

#### `buildWikiAttrNode()`

```ts
buildWikiAttrNode(item: WikiAttrData, cssNames: WikiAttrCssNames): WikiAttrNode
```

Builds the `wikiattr` anchor node (hName `a`) for one resolved attr item. The caml utilities build their wiki values with it too.

#### `addWikiAttrVal()`

```ts
addWikiAttrVal(
  parent: AttrGroupNode | AttrBoxListNode,
  attrtype: string | undefined,
  wikiVal: WikiAttrData,
  fullOpts: WikiAttrsDefaults,
): void
```

Appends an `attr-val` node (hName `dd`) wrapping the item's wikiattr anchor to `parent`.

### Tree walk

#### `visitNodeType()`

```ts
visitNodeType(tree: Uni.Node, type: string, visitor: Visitor<N>): void
```

Walks `tree` and calls `visitor` on each node whose `type` matches.

## Options

### `mdast` Options

Works for both `fromMarkdown` and `toMarkdown`:

```js
// defaults
let mdastOpts = {
  attrs: {
    enable: true,
  },
  links: {
    enable: true,
  },
  embeds: {
    enable: true,
  },
};
```

### Options Descriptions

See [`remark-wikirefs` readme](https://github.com/wikibonsai/remark-wikirefs#options-descriptions) for option descriptions.
