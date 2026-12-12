/** remark plugins for wikirefs: one per construct and one that combines all three */
import type * as Uni from 'unist';
import type { Processor, Transformer } from 'unified';
import { visit } from 'unist-util-visit';

import * as wikirefsUtil from '@wikibonsai/mdast-util-wikirefs';
import * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';
import * as twine from '@wikibonsai/twine-utils';

import { WIKI } from './const';
import { remarkV13Warning } from './warn';


type WikiRefsTransformer = Transformer<Uni.Parent, Uni.Node>;

/**
 * enrich hand-off (caml-wikiref-handoff): remark-caml renders wiki attr values as plain
 * string spans — <span class="attr string">[[target]]</span> (className [attr, string],
 * text [[target]]; the literal [[...]] is the only wiki signal, since caml-mkdn resolves
 * any bare [[x]] as wiki, never string). remark-wikirefs owns resolution, so upgrade each
 * to an <a>: valid -> href (+ doctype), zombie -> invalid + [[brackets]]. NO reftype__ on
 * the anchor: in the joint case caml owns the attrbox and the key's class rides the <dt>
 * (key__). Resolution lives on wikirefs ONLY
 */
function resolveWikiAttrMarkers(
  tree: Uni.Parent,
  opts?: wikirefsExtension.WikiRefsOptionOverrides,
): void {
  const cssNames: any = (opts as any)?.cssNames || {};
  const attr: string = cssNames.attr || 'attr';
  const wiki: string = cssNames.wiki || 'wiki';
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
    node.data.hName = 'a';
    const href: string | undefined = (opts as any)?.resolveHtmlHref
                                   ? (opts as any).resolveHtmlHref(target)
                                   : undefined;
    if (href === undefined) {
      // zombie -> invalid, keep the [[brackets]] children
      hp.className = [ attr, wiki, (cssNames.invalid || 'invalid') ];
      return;
    }
    const text: string = ((opts as any)?.resolveHtmlText
                       && (opts as any).resolveHtmlText(target))
                      || target;
    const doctype: string = (opts as any)?.resolveDocType
                          ? ((opts as any).resolveDocType(target) || '')
                          : '';
    const className: string[] = [ attr, wiki ];
    if (doctype) { className.push((cssNames.doctype || 'doctype__') + twine.slugify(doctype)); }
    hp.className = className;
    hp.href = baseUrl + href;
    hp.dataHref = baseUrl + href;
    node.children = [{ type: 'text', value: text }];
  });
}

function hasAttrBox(tree: Uni.Parent): boolean {
  let found: boolean = false;
  visit(tree as any, (node: any) => { if (node?.type === 'attrbox') { found = true; } });
  return found;
}

/**
 * wikiembed unravel (container-port design): the streaming micromark->html compiler
 * cannot hoist a MID-TEXT embed (no tree), so it emits an inline `wikiEmbedText` node
 * inside its host paragraph. here — at the tree layer, where a self-contained
 * <article>/<figure> BLOCK cannot legally live inside a <p> — we HOIST it out:
 * for each paragraph containing a mid-text wikiembed, split it into sibling nodes:
 *   [paragraph(text-before)] [wikiembed block] [paragraph(text-after)]
 * text runs are trimmed; an empty/whitespace-only run emits NO paragraph (so a
 * standalone-ish embed collapses to just the block); a punctuation-only run ('.')
 * keeps its own paragraph. STANDALONE embeds already arrive as block nodes (from the
 * document construct) and are left untouched
 */
function unravelWikiEmbeds(tree: Uni.Parent): void {
  const children: any[] = tree.children as any[];
  for (let i: number = 0; i < children.length; i++) {
    const node: any = children[i];
    // recurse into containers (blockquotes, list items, etc.)
    if (node && Array.isArray(node.children) && node.type !== 'paragraph') {
      unravelWikiEmbeds(node as Uni.Parent);
    }
    if (!node || node.type !== 'paragraph' || !Array.isArray(node.children)) { continue; }
    const kids: any[] = node.children;
    const hasMidText: boolean = kids.some(
      (c: any) => c && c.type === WIKI.EMBED && c.data && c.data.midText,
    );
    if (!hasMidText) { continue; }
    // split the paragraph's inline children at each embed
    const replacement: any[] = [];
    let run: any[] = [];
    const flushRun = (): void => {
      // trim leading/trailing whitespace-only text at the run boundaries (the split
      // at an embed boundary leaves spurious leading/trailing spaces on text nodes)
      const trimmed: any[] = run.slice();
      while (trimmed.length > 0 && isWhitespaceInline(trimmed[0])) { trimmed.shift(); }
      while (trimmed.length > 0 && isWhitespaceInline(trimmed[trimmed.length - 1])) {
        trimmed.pop();
      }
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
      if (c && c.type === WIKI.EMBED && c.data && c.data.midText) {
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


/**
 * the full wikirefs plugin; when remark-caml owns the attrbox, only its wiki values are resolved
 */
export function remarkWikiRefs(
  this: Processor,
  opts?: wikirefsExtension.WikiRefsOptionOverrides,
): WikiRefsTransformer {
  const data: any = this.data();

  // enrich hand-off auto-detect (caml-wikiref-handoff): if a co-registered plugin
  // (remark-caml) has claimed the attrbox, stand down our own attr-BLOCK parsing —
  // skip syntaxWikiAttrs so we emit no competing attrbox-data. We STILL resolve the
  // wiki VALUES via resolveWikiAttrMarkers below, and still handle links/embeds.
  const camlOwnsAttrbox: boolean = data.attrBox === true;
  // opts passed down to the extension factories (they defu with defaults internally);
  // when caml owns the attrbox we override attrs.enable off so we skip attr parsing.
  const fullOpts: wikirefsExtension.WikiRefsOptionOverrides | undefined =
      camlOwnsAttrbox
    ? { ...opts, attrs: { ...(opts?.attrs || {}), enable: false } }
    : opts;
  const doRenderAttrBox: boolean = (fullOpts?.attrs?.render ?? true) && !camlOwnsAttrbox;

  // warn for earlier versions
  remarkV13Warning(this);

  add('micromarkExtensions', wikirefsExtension.syntaxWikiRefs(fullOpts));
  add('fromMarkdownExtensions', wikirefsUtil.fromMarkdownWikiRefs(fullOpts));
  add('toMarkdownExtensions', wikirefsUtil.toMarkdownWikiRefs(fullOpts));

  function add(field: string, value: any): void {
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
      const attrbox: wikirefsUtil.AttrBoxNode | undefined =
        wikirefsUtil.initWikiAttrBox(tree, opts);
      if (attrbox !== undefined) {
        // the attrbox now holds every attr: drop the in-place data nodes
        // (html renders them as empty divs)
        removeAttrBoxData(tree);
        // place attrbox at the beginning of the tree content
        // @ts-expect-error: placing AttrBoxNode where Node type expected
        tree.children.unshift(attrbox);
      }
    }
  };
}

/** the wikiattrs-only plugin: attr blocks parse and render as an attrbox */
export function remarkWikiAttrs(
  this: Processor,
  opts?: wikirefsExtension.WikiRefsOptionOverrides,
): WikiRefsTransformer {
  const doRenderAttrBox: boolean = opts?.attrs?.render ?? true;
  const data: any = this.data();

  // warn for earlier versions
  remarkV13Warning(this);

  add('micromarkExtensions', wikirefsExtension.syntaxWikiAttrs(opts));
  add('fromMarkdownExtensions', wikirefsUtil.fromMarkdownWikiAttrs(opts));
  add('toMarkdownExtensions', wikirefsUtil.toMarkdownWikiAttrs(opts));

  function add(field: string, value: any): void {
    if (data[field]) { data[field].push(value); }
    else { data[field] = [value]; }
  }

  // ref: https://github.com/remarkjs/remark-toc/blob/main/lib/index.js#L36
  return function (tree: Uni.Parent): void {
    unravelWikiEmbeds(tree);
    if (doRenderAttrBox) {
      const attrbox: wikirefsUtil.AttrBoxNode | undefined =
        wikirefsUtil.initWikiAttrBox(tree, opts);
      if (attrbox !== undefined) {
        // the attrbox now holds every attr: drop the in-place data nodes
        // (html renders them as empty divs)
        removeAttrBoxData(tree);
        // place attrbox at the beginning of the tree content
        // @ts-expect-error: placing AttrBoxNode where Node type expected
        tree.children.unshift(attrbox);
      }
      // todo: test to ensure no existence of caml tokens either...?
    }
  };
}

/** the wikilinks-only plugin: inline `[[links]]` only, no tree transform */
export function remarkWikiLinks(
  this: Processor,
  opts?: wikirefsExtension.WikiRefsOptionOverrides,
): void {
  const data: any = this.data();

  // warn for earlier versions
  remarkV13Warning(this);

  add('micromarkExtensions', wikirefsExtension.syntaxWikiLinks(opts));
  add('fromMarkdownExtensions', wikirefsUtil.fromMarkdownWikiLinks(opts));
  add('toMarkdownExtensions', wikirefsUtil.toMarkdownWikiLinks(opts));

  function add(field: string, value: any): void {
    if (data[field]) { data[field].push(value); }
    else { data[field] = [value]; }
  }
}

/** the wikiembeds-only plugin: `![[embeds]]`, hoisted out of their host paragraphs */
export function remarkWikiEmbeds(
  this: Processor,
  opts?: wikirefsExtension.WikiRefsOptionOverrides,
): WikiRefsTransformer {
  const data: any = this.data();

  // warn for earlier versions
  remarkV13Warning(this);

  add('micromarkExtensions', wikirefsExtension.syntaxWikiEmbeds(opts));
  add('fromMarkdownExtensions', wikirefsUtil.fromMarkdownWikiEmbeds(opts));
  add('toMarkdownExtensions', wikirefsUtil.toMarkdownWikiEmbeds(opts));

  function add(field: string, value: any): void {
    if (data[field]) { data[field].push(value); }
    else { data[field] = [value]; }
  }

  // hoist mid-text embeds out of their host paragraphs (see unravelWikiEmbeds)
  return function (tree: Uni.Parent): void {
    unravelWikiEmbeds(tree);
  };
}

function removeAttrBoxData(parent: Uni.Parent): void {
  parent.children = parent.children.filter((child: Uni.Node) => child.type !== 'attrbox-data');
  for (const child of parent.children) {
    if ('children' in child) { removeAttrBoxData(child as Uni.Parent); }
  }
}
