# `micromark-extension-wikirefs`

[![A WikiBonsai Project](https://img.shields.io/badge/%F0%9F%8E%8B-A%20WikiBonsai%20Project-brightgreen)](https://github.com/wikibonsai/wikibonsai)
[![underhood: no magic](https://underhood-badge.netlify.app/badges/code-only.svg)](https://underhood-badge.netlify.app)
[![NPM package](https://img.shields.io/npm/v/micromark-extension-wikirefs)](https://npmjs.org/package/micromark-extension-wikirefs)

A **[`micromark`](https://github.com/micromark/micromark)** syntax extension for [wikirefs](https://github.com/wikibonsai/wikirefs) (including `[[wikilinks]]`), providing the low-level modules for integrating with the micromark tokenizer and the micromark HTML compiler.

You probably shouldn’t use this package directly, but instead use [`mdast-util-wikirefs`](https://github.com/wikibonsai/remark-wikirefs/tree/master/mdast-util-wikirefs) with [mdast](https://github.com/syntax-tree/mdast) or [`remark-wikirefs`](https://github.com/wikibonsai/remark-wikirefs/tree/master/remark-wikirefs) with [remark](https://github.com/remarkjs/remark).

Note that this plugin only parses the input -- it is up to you to assign appropriate linking information and/or index relationships between files.

🕸 Weave a semantic web in your [🎋 WikiBonsai](https://github.com/wikibonsai/wikibonsai) digital garden.

## Install

This package is [ESM only](https://gist.github.com/sindresorhus/a39789f98801d908bbc7ff3ecc99d99c). Install [`micromark-extension-wikirefs`](https://www.npmjs.com/package/micromark-extension-wikirefs) on `npm`.

```bash
$ npm install @wikibonsai/micromark-extension-wikirefs
```

## Use

### WikiRefs

To use all wiki constructs, use `wikirefs`:

```javascript
import micromark from 'micromark';
import { syntaxWikiRefs, htmlWikiRefs } from '@wikibonsai/micromark-extension-wikirefs';

// in order to use wikiembeds, a micromark wrapper function will be required
// see WikiEmbeds below for examples
let content = micromark('[[fname]]', {
  extensions: [syntaxWikiRefs()],
  htmlExtensions: [htmlWikiRefs()],
});
```

Specific serialization examples below...

### WikiAttrs

The serialized result will be the following. To get an abstract syntax tree, use [`mdast-util-wikirefs`](https://github.com/wikibonsai/remark/wikirefs/tree/main/mdast-util-wikirefs) instead.

```markdown
:attrtype::[[fname]]

```

While data is extracted and stored in data tokens, no HTML is generated at the `micromark` level. To render directly to html, use [`mdast-util-wikirefs`](https://github.com/wikibonsai/remark/wikirefs/tree/main/mdast-util-wikirefs).

To only use `wikiattr` constructs:

```javascript
import micromark from 'micromark';
import { syntaxWikiAttrs, htmlWikiAttrs } from '@wikibonsai/micromark-extension-wikirefs';

let content = micromark(':attrtype::[[fname]]\n', {
    extensions: [syntaxWikiAttrs()],
    htmlExtensions: [htmlWikiAttrs()],
});
```

### WikiLinks

The serialized result will be the following.  To get an abstract syntax tree, use `mdast-util-wikirefs` instead.

```markdown
[[fname]]
```

```html
<p><a class="wikilink" href="/fname-url" data-href="/fname-url">title</a></p>
```

To only use `wikilink` constructs:

```javascript
import micromark from 'micromark';
import { syntaxWikiLinks, htmlWikiLinks } from '@wikibonsai/micromark-extension-wikirefs';

let content = micromark('[[fname]]', {
  extensions: [syntaxWikiLinks()],
  htmlExtensions: [htmlWikiLinks()],
});
```

### WikiEmbeds

The serialized result will be the following.  To get an abstract syntax tree, use `mdast-util-wikirefs` instead.

```markdown
![[fname]]
![[audio.mp3]]
![[image.png]]
![[video.mp4]]
```

```html
<!-- markdown embeds -->
<p>
  <div class="embed-wrapper">
    <div class="embed-title">
      <a class="wiki embed doctype__doctype" href="/tests/fixtures/embed-doc" data-href="/tests/fixtures/embed-doc">
        embedded document
      </a>
    </div>
    <div class="embed-link">
      <a href="/tests/fixtures/embed-doc" data-href="/tests/fixtures/embed-doc">
        <i class="link-icon"></i>
      </a>
    </div>
    <div class="embed-content">
      <p>Here is some content.</p>
    </div>
  </div>
</p>
<!-- media embeds (audio, img, video) -->
<!-- audio -->
<p>
  <span class="embed-media" src="audio.mp3" alt="audio.mp3">
    <audio class="embed-audio" controls src="/tests/fixtures/audio.mp3"></audio>
  </span>
</p>
<!-- image -->
<p>
  <span class="embed-media" src="image.png" alt="image.png">
    <img class="embed-image" src="/tests/fixtures/image.png">
  </span>
</p>
<!-- video -->
<p>
  <span class="embed-media" src="video.mp4" alt="video.mp4">
    <video class="embed-audio" controls src="/tests/fixtures/video.mp4"></video>
  </span>
</p>
```

To only use `wikiembed` constructs:

```javascript
import micromark from 'micromark';
import { syntaxWikiEmbeds, htmlWikiEmbeds } from '@wikibonsai/micromark-extension-wikirefs';

function wrapMicromark(content) {
  const opts = {
    resolveEmbedContent: (_env: unknown, filename: string, hText?: string | undefined) => {
      // see [test runner](https://github.com/wikibonsai/remark-wikirefs/blob/main/micromark-extension-wikirefs/test/tests/runner.spec.ts) for full example
      return filename + ' embed content';
    }
  };
  return micromark(content, {
      extensions: [syntaxWikiEmbeds()],
      htmlExtensions: [htmlWikiEmbeds(opts)]
  });
}
let content = wrapMicromark('![[fname]]');
```

### Syntax

For syntax specifications, see the [wikirefs-spec](https://github.com/wikibonsai/wikirefs/tree/main/spec) repo.

## System

Each construct is a pair of micromark extensions: a syntax extension that tokenizes the markdown and an html extension that compiles those tokens to html. The combined `syntaxWikiRefs()` and `htmlWikiRefs()` include each construct whose `enable` option is on. Wikiref markers and the media check come from [wikirefs](https://github.com/wikibonsai/wikirefs), slugs from [twine-utils](https://github.com/wikibonsai/twine-utils).

```mermaid
%% wb:diagram system
%% wb:unbound consumers
%% wb:pkg wikirefs = wikirefs
%% wb:pkg twine = twine-utils
%% wb:role blue = stateless compute
%% wb:role amber = writes state
flowchart BT
    consumers["<b>consumers</b><br/>own the micromark call and its compile context"]

    entry["<b>entry</b><br/>combines the constructs whose enable option is on<br/>owns: nothing<hr/><i>src/index.ts, src/lib/syntax-wikiref.ts, src/lib/html-wikiref.ts</i>"]

    defaults["<b>defaults</b><br/>option defaults and the default resolvers<br/>owns: the option defaults<hr/><i>src/util/defaults.ts, src/util/types.ts</i>"]

    tokens["<b>tokens</b><br/>token names, node types, media kinds<br/>owns: nothing<hr/><i>src/util/const.ts</i>"]

    subgraph syntax[" "]
        syntaxAttr["<b>syntax wikiattr</b><br/>document construct for attr blocks<br/>owns: nothing<hr/><i>src/lib/syntax-wikiattr.ts</i>"]
        syntaxLink["<b>syntax wikilink</b><br/>text construct for inline links<br/>owns: nothing<hr/><i>src/lib/syntax-wikilink.ts</i>"]
        syntaxEmbed["<b>syntax wikiembed</b><br/>document and text constructs for embeds<br/>owns: nothing<hr/><i>src/lib/syntax-wikiembed.ts</i>"]
    end

    subgraph html[" "]
        htmlAttr["<b>html wikiattr</b><br/>collects attr items per key on the compile context, emits no html<br/>owns: nothing<hr/><i>src/lib/html-wikiattr.ts</i>"]
        htmlLink["<b>html wikilink</b><br/>renders anchors from a link stack on the compile context<br/>owns: nothing<hr/><i>src/lib/html-wikilink.ts</i>"]
        htmlEmbed["<b>html wikiembed</b><br/>renders embeds by media kind from an embed stack on the compile context<br/>owns: nothing<hr/><i>src/lib/html-wikiembed.ts</i>"]
    end

    wikirefs["<b>wikirefs</b><br/>the wikiref grammar"]
    twine["<b>twine-utils</b><br/>slugs"]

    consumers -->|"options"| entry
    entry -->|"options"| syntax
    entry -->|"options"| html
    consumers -->|"markdown"| syntax
    syntax -->|"token events"| html
    html -->|"html"| consumers

    entry -.-> defaults
    html -.-> defaults
    syntax -.-> tokens
    html -.-> tokens
    syntax -.-> wikirefs
    html -.-> wikirefs
    html -.-> twine
    defaults -.-> wikirefs
    defaults -.-> twine

    style entry stroke:#5a8fd6,stroke-width:2px,fill:none
    style defaults stroke:#5a8fd6,stroke-width:2px,fill:none
    style syntax stroke:#5a8fd6,stroke-width:2px,fill:none
    style html stroke:#c99a2e,stroke-width:2px,fill:none
    style consumers stroke-dasharray:6 4,fill:none
    style wikirefs stroke-dasharray:6 4,fill:none
    style twine stroke-dasharray:6 4,fill:none
```

## Options

It is strongly recommended to provide the following options for best linking results:
- `resolveHtmlText`
- `resolveHtmlHref`
- `resolveEmbedContent`

For [`wikiembeds`](#wikiembeds) -- note:
- [`path.extname(filename)`](https://nodejs.org/api/path.html#pathextnamepath) is used to identify the file extension which determines how the embed should be formatted.
- `resolveMkdnHeader(fname, header)` answers whether the target file contains the heading (slug-matched). `false` = valid file, invalid header: renders a fragment-less valid file anchor plus an `<a class="wiki header invalid">` with the full `file#fragment` href; `true`/`undefined` renders unchanged (no index to ask -- never guess invalid).
- `resolveHtmlHref(fname)` should return only the base URL; the plugin appends the `#slug` when a header is present (e.g. `[[file#My Section]]`). The fragment is derived from the raw header text via `wikirefs.slugify()` so the `href` matches typical HTML heading id generation.
- `resolveEmbedContent(env, fname, hText?: string | undefined)` — third argument `hText` is the optional header/section text when the embed targets a section (e.g. `![[file#section]]`); use it with `wikirefs.getHeaderSection(content, hText)` to return only that section’s content.
- Check for self-references and cycles when defining [`opts.resolveEmbedContent()`](https://github.com/wikibonsai/remark-wikirefs/blob/main/micromark-extension-wikirefs/test/tests/runner.spec.ts).

### Syntax Options

```js
// defaults
let syntaxOpts = {
  attrs: {
    enable: true,
    render: true,
    title: 'Attributes',
  },
  links: {
    enable: true,
  },
  embeds: {
    enable: true,
    title: 'Embed Content',
    errorContent: 'Error: Content not found for ',
  },
};
```

### HTML Options

```js
// defaults
let htmlOpts = {
    resolveHtmlHref: (fname: string) => {
      const extname: string = wikirefs.isMedia(fname) ? path.extname(fname) : '';
      fname = fname.replace(extname, '');
      return '/' + fname.trim().toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '') + extname;
    },
    resolveHtmlText: (fname: string) => fname.replace(/-/g, ' '),
    resolveEmbedContent: (_env: unknown, fname: string, hText?: string | undefined) => fname + ' embed content',
    baseUrl: '',
    cssNames: {
      // wiki
      wiki: 'wiki',
      invalid: 'invalid',
      // kinds
      attr: 'attr',
      link: 'link',
      type: 'type',
      embed: 'embed',
      // types
      reftype: 'reftype__',
      doctype: 'doctype__',
      // attr
      attrbox: 'attrbox',
      // embed
      embedWrapper: 'embed-wrapper',
      embedTitle: 'embed-title',
      embedLink: 'embed-link',
      embedContent: 'embed-content',
      embedLinkIcon: 'embed-link-icon',
      linkIcon: 'link-icon',
      embedMedia: 'embed-media',
      embedAudio: 'embed-audio',
      embedDoc: 'embed-doc',
      embedImage: 'embed-image',
      embedVideo: 'embed-video',
    } as OptCssNames,
    attrs: {
      enable: true,
      render: true,
      title: 'Attributes',
    } as OptAttr,
    links: {
      enable: true,
    },
    embeds: {
      enable: true,
      title: 'Embed Content',
      errorContent: 'Error: Content not found for ',
    },
  };
```

### Options Descriptions

See [`remark-wikirefs` readme](https://github.com/wikibonsai/remark-wikirefs#options-descriptions) for option descriptions.

### Option Defaults

The defaults each extension layers under its `opts` are exported as functions, so a consumer can start from them: `defaultsWikiRefs()` (resolvers, `baseUrl`, css names, kind toggles), `defaultsWikiAttrs()`, `defaultsWikiLinks()`, and `defaultsWikiEmbeds()`, plus the default resolvers `resolveHtmlText`, `resolveHtmlHref`, and `resolveEmbedContent`.

## Tokens

`WikiRefToken` enumerates the micromark token names this extension emits: the outer construct tokens (`wikiAttr`, `wikiLink`, `wikiEmbed`, `wikiEmbedText`) and the inner data tokens (filename, header, label, ...). `mdast-util-wikirefs` keys its `fromMarkdown` enter/exit handlers on these names.
