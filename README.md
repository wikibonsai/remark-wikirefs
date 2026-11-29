# `remark-wikirefs`

[![A WikiBonsai Project](https://img.shields.io/badge/%F0%9F%8E%8B-A%20WikiBonsai%20Project-brightgreen)](https://github.com/wikibonsai/wikibonsai)
[![underhood: no magic](https://underhood-badge.netlify.app/badges/code-only.svg)](https://underhood-badge.netlify.app)

Following [convention](https://github.com/micromark/micromark/discussions/56), this repository contains **three separate `npm` packages** related to support [wikirefs](https://github.com/wikibonsai/wikirefs) (including [[wikilinks]]) for the `remark` Markdown parser.

* [`micromark-extension-wikirefs`](https://www.npmjs.com/package/micromark-extension-wikirefs) defines a new [syntax extension](https://github.com/micromark/micromark#syntaxextension) for `micromark`, which is responsible for converting markdown syntax to a token stream.
* [`mdast-util-wikirefs`](https://www.npmjs.com/package/mdast-util-wikirefs) describes how to convert tokens output by `micromark-extension-wikirefs` into either an HTML string or `mdast` syntax tree.
* [`remark-wikirefs`](https://www.npmjs.com/package/remark-wikirefs) encapsulates the above functionality into a `remark` plugin.

For more information, see the individual folders for each package.

🕸 Weave a semantic web in your [🎋 WikiBonsai](https://github.com/wikibonsai/wikibonsai) digital garden.

## System

Markdown flows through the three packages in order: the micromark syntax extension tokenizes wikirefs, the mdast utilities turn those tokens into nodes and nodes back into text, and the remark plugin wires both into a unified processor and finishes the tree. The micromark html extension is the shortcut for callers that want html without a tree. All three build on the [wikirefs](https://github.com/wikibonsai/wikirefs) grammar and [twine-utils](https://github.com/wikibonsai/twine-utils) slugs.

```mermaid
%% wb:diagram system
%% wb:unbound consumers
%% wb:pkg micromark = micromark-extension-wikirefs
%% wb:pkg mdast = mdast-util-wikirefs
%% wb:pkg remark = remark-wikirefs
%% wb:pkg wikirefs = wikirefs
%% wb:pkg twine = twine-utils
%% wb:role amber = writes state
%% wb:role purple = owns state
flowchart BT
    consumers["<b>consumers</b><br/>own the unified processor, or call micromark directly"]

    remark["<b>remark-wikirefs</b><br/>plugins that register the two packages below on the processor and transform the finished tree<br/>owns: the one-shot version warning flag"]

    micromark["<b>micromark-extension-wikirefs</b><br/>syntax extensions tokenize wikirefs; html extensions compile the tokens to html<br/>owns: the option defaults"]

    mdast["<b>mdast-util-wikirefs</b><br/>fromMarkdown turns tokens into nodes, toMarkdown turns nodes back into text, initWikiAttrBox folds attr data into one attrbox<br/>owns: nothing"]

    wikirefs["<b>wikirefs</b><br/>the wikiref grammar"]
    twine["<b>twine-utils</b><br/>slugs"]

    consumers -->|"options"| remark
    remark -->|"extensions"| consumers
    consumers -->|"markdown"| micromark
    micromark -->|"token events"| mdast
    micromark -->|"html"| consumers
    mdast -->|"mdast nodes"| consumers
    mdast -->|"markdown"| consumers
    consumers -->|"tree"| remark
    remark -->|"tree with attrbox"| consumers

    remark -.-> micromark
    remark -.-> mdast
    mdast -.-> micromark
    micromark -.-> wikirefs
    micromark -.-> twine
    mdast -.-> wikirefs
    mdast -.-> twine
    remark -.-> twine

    style remark stroke:#9b7fc7,stroke-width:2px,fill:none
    style micromark stroke:#c99a2e,stroke-width:2px,fill:none
    style mdast stroke:#c99a2e,stroke-width:2px,fill:none
    style consumers stroke-dasharray:6 4,fill:none
    style wikirefs stroke-dasharray:6 4,fill:none
    style twine stroke-dasharray:6 4,fill:none
```

## Contributing

Pull requests for bugfixes or new features / options are welcome.  Be aware that changes to the syntax extension `micromark-extension-wikirefs` may also have an impact on the other two packages, and you will need to test all three.
