import type * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';

import { run } from './config.js';


// construct-toggle opts: exactly one of the three wiki constructs enabled (the rest of each
// links/embeds object is filled by remark's own defaults at merge-time, hence the cast). the
// same four inputs run against each toggle — an input is only transformed by its OWN construct;
// under any other toggle it falls through as inert paragraph text (except the attr line under
// links-on, which is re-read as a typed link since the `:type::` prefix supplies the reftype).

const attrsOnly: Partial<wikirefsExtension.WikiRefsOptions> = {
  attrs: { enable: true },  links: { enable: false }, embeds: { enable: false },
} as unknown as Partial<wikirefsExtension.WikiRefsOptions>;
const linksOnly: Partial<wikirefsExtension.WikiRefsOptions> = {
  attrs: { enable: false }, links: { enable: true },  embeds: { enable: false },
} as unknown as Partial<wikirefsExtension.WikiRefsOptions>;
const embedsOnly: Partial<wikirefsExtension.WikiRefsOptions> = {
  attrs: { enable: false }, links: { enable: false }, embeds: { enable: true },
} as unknown as Partial<wikirefsExtension.WikiRefsOptions>;

describe('config; construct toggling', () => {

  // attrs ON, links/embeds OFF: only the attr line becomes an attrbox; link + embed syntax
  // has no active tokenizer, so it survives verbatim as paragraph text.
  run('wikiattrs only', [
    {
      descr: 'wikiattr; prefixed',
      reason: 'renders the attr line as an attrbox aside',
      opts: attrsOnly,
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<aside class="attrbox">'
          +   '<dl>'
          +     '<div class="attr-item">'
          +       '<dt class="reftype__attrtype">'
          +         'attrtype'
          +       '</dt>'
          +       '<dd>'
          +         '<a class="attr wiki" href="/fname-a" data-href="/fname-a">'
          +           'fname a'
          +         '</a>'
          +       '</dd>'
          +     '</div>'
          +   '</dl>'
          + '</aside>',
    },
    {
      descr: 'wikilink; typed',
      reason: 'links disabled, so the typed link stays inert text',
      opts: attrsOnly,
      mkdn: ':linktype::[[fname-a]].',
      html: '<p>:linktype::[[fname-a]].</p>',
    },
    {
      descr: 'wikilink; untyped',
      reason: 'links disabled, so the untyped link stays inert text',
      opts: attrsOnly,
      mkdn: '[[fname-a]].',
      html: '<p>[[fname-a]].</p>',
    },
    {
      descr: 'wikiembed; mkdn',
      reason: 'embeds disabled, so the embed stays inert text',
      opts: attrsOnly,
      mkdn: '![[fname-a]].',
      html: '<p>![[fname-a]].</p>',
    },
  ]);

  // links ON, attrs/embeds OFF: an attr line is re-read as a TYPED LINK (the `:type::` prefix
  // supplies the reftype); the embed stays fully inert text (the leading `!` blocks it).
  run('wikilinks only', [
    {
      descr: 'wikiattr; prefixed',
      reason: 'attrs disabled, so the attr line is re-read as a typed link',
      opts: linksOnly,
      mkdn: ':attrtype::[[fname-a]]\n',
      html:
        '<p><a class="wiki link type reftype__attrtype" href="/fname-a" data-href="/fname-a">fname a</a></p>',
    },
    {
      descr: 'wikilink; typed',
      reason: 'renders a typed link',
      opts: linksOnly,
      mkdn: ':linktype::[[fname-a]].',
      html:
        '<p><a class="wiki link type reftype__linktype" href="/fname-a" data-href="/fname-a">fname a</a>.</p>',
    },
    {
      descr: 'wikilink; untyped',
      reason: 'renders an untyped link',
      opts: linksOnly,
      mkdn: '[[fname-a]].',
      html: '<p><a class="wiki link" href="/fname-a" data-href="/fname-a">fname a</a>.</p>',
    },
    {
      descr: 'wikiembed; mkdn',
      reason: 'embeds disabled, so the embed stays inert text',
      opts: linksOnly,
      mkdn: '![[fname-a]].',
      html: '<p>![[fname-a]].</p>',
    },
  ]);

  // embeds ON, attrs/links OFF: only the embed transclusion renders (as a block article,
  // hoisting the trailing '.' into a sibling <p>); attr + link syntax stays as text.
  run('wikiembeds only', [
    {
      descr: 'wikiattr; prefixed',
      reason: 'attrs disabled, so the attr line stays inert text',
      opts: embedsOnly,
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<p>:attrtype::[[fname-a]]</p>',
    },
    {
      descr: 'wikilink; typed',
      reason: 'links disabled, so the typed link stays inert text',
      opts: embedsOnly,
      mkdn: ':linktype::[[fname-a]].',
      html: '<p>:linktype::[[fname-a]].</p>',
    },
    {
      descr: 'wikilink; untyped',
      reason: 'links disabled, so the untyped link stays inert text',
      opts: embedsOnly,
      mkdn: '[[fname-a]].',
      html: '<p>[[fname-a]].</p>',
    },
    {
      descr: 'wikiembed; mkdn',
      reason: 'renders a block article; the trailing "." is hoisted to a sibling <p>',
      opts: embedsOnly,
      mkdn: '![[fname-a]].',
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'Error: Content not found for \'fname-a\''
          +   '</div>'
          + '</article>'
          + '<p>'
          +   '.'
          + '</p>',
    },
  ]);

});
