import type * as Uni from 'unist';
import type { Processor, Transformer } from 'unified';
import { visit } from 'unist-util-visit';
import type { AttrBoxNode } from 'mdast-util-wikirefs';
import {
  syntaxWikiRefs,
  syntaxWikiAttrs,
  syntaxWikiLinks,
  syntaxWikiEmbeds,
  WikiRefsOptions,
} from 'micromark-extension-wikirefs';
import {
  initWikiAttrBox,
  fromMarkdownWikiRefs,
  toMarkdownWikiRefs,
  fromMarkdownWikiAttrs,
  toMarkdownWikiAttrs,
  fromMarkdownWikiLinks,
  toMarkdownWikiLinks,
  fromMarkdownWikiEmbeds,
  toMarkdownWikiEmbeds,
} from 'mdast-util-wikirefs';

import { remarkV13Warning } from './warn';


// enrich hand-off (caml-wikiref-handoff): remark-caml renders wiki attr values as plain
// string spans — <span class="attr string <keyslug>">[[target]]</span> (className
// [attr, string, keyslug], text [[target]]; the literal [[...]] is the only wiki signal,
// since caml-mkdn resolves any bare [[x]] as wiki, never string). remark-wikirefs owns
// resolution, so upgrade each to an <a>: valid -> href + reftype (from keyslug), zombie
// -> invalid + [[brackets]]. Resolution lives on wikirefs ONLY.
function slugify(s: string): string {
  return s.trim().toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
}

function resolveWikiAttrMarkers(tree: Uni.Parent, opts?: Partial<WikiRefsOptions>): void {
  const cssNames: any = (opts as any)?.cssNames || {};
  const attr: string = cssNames.attr || 'attr';
  const wiki: string = cssNames.wiki || 'wiki';
  const reftype: string = cssNames.reftype || 'reftype__';
  const baseUrl: string = (opts as any)?.baseUrl || '';
  visit(tree as any, (node: any) => {
    const hp: any = node?.data?.hProperties;
    if (!hp || !Array.isArray(hp.className)) { return; }
    if (!(hp.className.includes(attr) && hp.className.includes('string'))) { return; }
    const textNode: any = node.children && node.children[0];
    const m: RegExpExecArray | null = (textNode && typeof textNode.value === 'string')
      ? /^\[\[(.+)\]\]$/.exec(textNode.value) : null;
    if (!m) { return; }
    const target: string = m[1];
    const keyslug: string = hp.className.find((c: string) => c !== attr && c !== 'string') || 'attrtype-error';
    node.data.hName = 'a';
    const href: string | undefined = (opts as any)?.resolveHtmlHref ? (opts as any).resolveHtmlHref(target) : undefined;
    if (href === undefined) {
      // zombie -> invalid, keep the [[brackets]] children
      hp.className = [ attr, wiki, (cssNames.invalid || 'invalid') ];
      return;
    }
    const text: string = ((opts as any)?.resolveHtmlText && (opts as any).resolveHtmlText(target)) || target;
    const doctype: string = (opts as any)?.resolveDocType ? ((opts as any).resolveDocType(target) || '') : '';
    const className: string[] = [ attr, wiki, reftype + keyslug ];
    if (doctype) { className.push((cssNames.doctype || 'doctype__') + slugify(doctype)); }
    hp.className = className;
    hp.href = baseUrl + href;
    hp.dataHref = baseUrl + href;
    node.children = [{ type: 'text', value: text }];
  });
}

function hasAttrBox(tree: Uni.Parent): boolean {
  let found = false;
  visit(tree as any, (node: any) => { if (node?.type === 'attrbox') { found = true; } });
  return found;
}

// wikiembed unravel (container-port design): the streaming micromark->html compiler
// cannot hoist a MID-TEXT embed (no tree), so it emits an inline `wikiEmbedText` node
// inside its host paragraph. here — at the tree layer, where a self-contained
// <article>/<figure> BLOCK cannot legally live inside a <p> — we HOIST it out:
// for each paragraph containing a mid-text wikiembed, split it into sibling nodes:
//   [paragraph(text-before)] [wikiembed block] [paragraph(text-after)]
// text runs are trimmed; an empty/whitespace-only run emits NO paragraph (so a
// standalone-ish embed collapses to just the block); a punctuation-only run ('.')
// keeps its own paragraph. STANDALONE embeds already arrive as block nodes (from the
// document construct) and are left untouched.
function unravelWikiEmbeds(tree: Uni.Parent): void {
  const children: any[] = tree.children as any[];
  for (let i = 0; i < children.length; i++) {
    const node: any = children[i];
    // recurse into containers (blockquotes, list items, etc.)
    if (node && Array.isArray(node.children) && node.type !== 'paragraph') {
      unravelWikiEmbeds(node as Uni.Parent);
    }
    if (!node || node.type !== 'paragraph' || !Array.isArray(node.children)) { continue; }
    const kids: any[] = node.children;
    const hasMidText: boolean = kids.some((c: any) => c && c.type === 'wikiembed' && c.data && c.data.midText);
    if (!hasMidText) { continue; }
    // split the paragraph's inline children at each embed
    const replacement: any[] = [];
    let run: any[] = [];
    const flushRun = (): void => {
      // trim leading/trailing whitespace-only text at the run boundaries (the split
      // at an embed boundary leaves spurious leading/trailing spaces on text nodes)
      const trimmed: any[] = run.slice();
      while (trimmed.length > 0 && isWhitespaceInline(trimmed[0])) { trimmed.shift(); }
      while (trimmed.length > 0 && isWhitespaceInline(trimmed[trimmed.length - 1])) { trimmed.pop(); }
      if (trimmed.length > 0 && trimmed[0].type === 'text') {
        trimmed[0] = { ...trimmed[0], value: trimmed[0].value.replace(/^\s+/, '') };
      }
      if (trimmed.length > 0 && trimmed[trimmed.length - 1].type === 'text') {
        const last: any = trimmed[trimmed.length - 1];
        trimmed[trimmed.length - 1] = { ...last, value: last.value.replace(/\s+$/, '') };
      }
      // drop a now-empty run (no spurious empty <p>)
      const allEmpty: boolean = trimmed.every((c: any) => isWhitespaceInline(c));
      if (trimmed.length === 0 || allEmpty) { run = []; return; }
      replacement.push({ type: 'paragraph', children: trimmed });
      run = [];
    };
    for (const c of kids) {
      if (c && c.type === 'wikiembed' && c.data && c.data.midText) {
        flushRun();
        // the hoisted embed is now a block sibling
        c.data.midText = false;
        replacement.push(c);
      } else {
        run.push(c);
      }
    }
    flushRun();
    // splice the replacement in place of the original paragraph
    children.splice(i, 1, ...replacement);
    i += replacement.length - 1;
  }
}

function isWhitespaceInline(node: any): boolean {
  if (!node) { return true; }
  if (node.type === 'break') { return true; }
  return node.type === 'text' && (typeof node.value === 'string') && node.value.trim() === '';
}


export function remarkWikiRefs(this: Processor, opts?: Partial<WikiRefsOptions>): Transformer<Uni.Parent, Uni.Node> {
  const data: any = this.data();

  // enrich hand-off auto-detect (caml-wikiref-handoff): if a co-registered plugin
  // (remark-caml) has claimed the attrbox, stand down our own attr-BLOCK parsing —
  // skip syntaxWikiAttrs so we emit no competing attrbox-data. We STILL resolve the
  // wiki VALUES via resolveWikiAttrMarkers below, and still handle links/embeds.
  const camlOwnsAttrbox: boolean = data.attrBox === true;
  // opts passed down to the extension factories (they defu with defaults internally);
  // when caml owns the attrbox we override attrs.enable off so we skip attr parsing.
  const fullOpts: Partial<WikiRefsOptions> | undefined = camlOwnsAttrbox
    ? { ...opts, attrs: { ...(opts?.attrs || {}), enable: false } } as Partial<WikiRefsOptions>
    : opts;
  const doRenderAttrBox: boolean = (fullOpts?.attrs?.render ?? true) && !camlOwnsAttrbox;

  // warn for earlier versions
  remarkV13Warning(this);

  add('micromarkExtensions', syntaxWikiRefs(fullOpts));
  add('fromMarkdownExtensions', fromMarkdownWikiRefs(fullOpts));
  add('toMarkdownExtensions', toMarkdownWikiRefs(fullOpts));

  function add(field: string, value: any) {
    if (data[field]) { data[field].push(value); }
    else { data[field] = [value]; }
  }

  // (for wikiattrs)
  // ref: https://github.com/remarkjs/remark-toc/blob/main/lib/index.js#L36
  return function (tree: Uni.Parent): void {
    // hoist mid-text wikiembeds out of their host paragraphs (block <article>/<figure>
    // can't live inside <p>) — the coordination the streaming compiler can't do.
    unravelWikiEmbeds(tree);
    // enrich hand-off: resolve any unresolved wiki markers left by a co-registered remark-caml
    // (use the original opts — resolvers live there regardless of attrs.enable)
    resolveWikiAttrMarkers(tree, opts);
    // build our own attrbox only if caml hasn't claimed/placed one (stand-down)
    if (doRenderAttrBox && !hasAttrBox(tree)) {
      const attrbox: AttrBoxNode | undefined = initWikiAttrBox(tree, opts);
      // place attrbox at the beginning of the tree content
      // @ts-expect-error: placing AttrBoxNode where Node type expected
      if (attrbox !== undefined) { tree.children.unshift(attrbox); }
    }
  };
}

export function remarkWikiAttrs(this: Processor, opts?: Partial<WikiRefsOptions>): Transformer<Uni.Parent, Uni.Node> {
  const doRenderAttrBox: boolean = opts?.attrs?.render ?? true;
  const data: any = this.data();

  // warn for earlier versions
  remarkV13Warning(this);

  add('micromarkExtensions', syntaxWikiAttrs(opts));
  add('fromMarkdownExtensions', fromMarkdownWikiAttrs(opts));
  add('toMarkdownExtensions', toMarkdownWikiAttrs(opts));

  function add(field: string, value: any) {
    if (data[field]) { data[field].push(value); }
    else { data[field] = [value]; }
  }

  // ref: https://github.com/remarkjs/remark-toc/blob/main/lib/index.js#L36
  return function (tree: Uni.Parent): void {
    unravelWikiEmbeds(tree);
    if (doRenderAttrBox) {
      const attrbox: AttrBoxNode | undefined = initWikiAttrBox(tree, opts);
      // place attrbox at the beginning of the tree content
      // @ts-expect-error: placing AttrBoxNode where Node type expected
      if (attrbox !== undefined) { tree.children.unshift(attrbox); }
      // todo: test to ensure no existence of caml tokens either...?
    }
  };
}

export function remarkWikiLinks(this: Processor, opts?: Partial<WikiRefsOptions>): void {
  const data: any = this.data();

  // warn for earlier versions
  remarkV13Warning(this);

  add('micromarkExtensions', syntaxWikiLinks(opts));
  add('fromMarkdownExtensions', fromMarkdownWikiLinks(opts));
  add('toMarkdownExtensions', toMarkdownWikiLinks(opts));

  function add(field: string, value: any) {
    if (data[field]) { data[field].push(value); }
    else { data[field] = [value]; }
  }
}

export function remarkWikiEmbeds(this: Processor, opts?: Partial<WikiRefsOptions>): Transformer<Uni.Parent, Uni.Node> {
  const data: any = this.data();

  // warn for earlier versions
  remarkV13Warning(this);

  add('micromarkExtensions', syntaxWikiEmbeds(opts));
  add('fromMarkdownExtensions', fromMarkdownWikiEmbeds(opts));
  add('toMarkdownExtensions', toMarkdownWikiEmbeds(opts));

  function add(field: string, value: any) {
    if (data[field]) { data[field].push(value); }
    else { data[field] = [value]; }
  }

  // hoist mid-text embeds out of their host paragraphs (see unravelWikiEmbeds)
  return function (tree: Uni.Parent): void {
    unravelWikiEmbeds(tree);
  };
}
