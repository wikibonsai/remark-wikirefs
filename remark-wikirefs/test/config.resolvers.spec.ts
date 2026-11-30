import type * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';

import { run } from './config.js';


// resolver option functions. remark resolvers are FILENAME-first (no leading env arg, unlike
// markdown-it); resolveEmbedContent alone is env-first and returns an MDAST node (not an html
// string). each case overrides one resolver and asserts the resulting full html.

const href = (f: string): string | undefined => f.startsWith('zombie') ? undefined : '/' + f;

describe('config; resolvers', () => {

  run('resolver functions', [
    {
      descr: 'resolveHtmlHref; valid',
      reason: 'custom href + data-href',
      opts: { resolveHtmlHref: href },
      mkdn: '[[real-note]]\n',
      html: '<p><a class="wiki link" href="/real-note" data-href="/real-note">real note</a></p>',
    },
    {
      descr: 'resolveHtmlHref; zombie',
      reason: 'undefined href marks the link invalid, raw kept',
      opts: { resolveHtmlHref: href },
      mkdn: '[[zombie-x]]\n',
      html: '<p><a class="wiki link invalid">[[zombie-x]]</a></p>',
    },
    {
      descr: 'resolveHtmlText',
      reason: 'custom display text',
      opts: { resolveHtmlText: (f: string): string => f.startsWith('zombie') ? f : 'Title ' + f },
      mkdn: '[[fname-a]]\n',
      html: '<p><a class="wiki link" href="/fname-a" data-href="/fname-a">Title fname-a</a></p>',
    },
    {
      descr: 'resolveDocType',
      reason: 'appends the doctype css class',
      opts: {
        resolveDocType: (f: string): string | undefined =>
          f.startsWith('zombie') ? undefined : 'note',
      },
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<aside class="attrbox">'
          +   '<dl>'
          +     '<div class="attr-item">'
          +       '<dt class="reftype__attrtype">'
          +         'attrtype'
          +       '</dt>'
          +       '<dd>'
          +         '<a class="attr wiki doctype__note" href="/fname-a" data-href="/fname-a">'
          +           'fname a'
          +         '</a>'
          +       '</dd>'
          +     '</div>'
          +   '</dl>'
          + '</aside>',
    },
    {
      descr: 'resolveDocType; none',
      reason: 'no doctype class at all without a resolver',
      opts: {},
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
      descr: 'resolveEmbedContent',
      reason: 'custom embed body (mdast node)',
      opts: {
        resolveEmbedContent: (_e: unknown, f: string): any =>
          ({ type: 'text', value: 'Embed content for ' + f }),
      } as Partial<wikirefsExtension.WikiRefsOptions>,
      mkdn: '![[fname-a]]\n',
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
          +     'Embed content for fname-a'
          +   '</div>'
          + '</article>',
    },
  ]);

});
