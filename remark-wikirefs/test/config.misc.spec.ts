import type * as wikirefsExtension from '@wikibonsai/micromark-extension-wikirefs';

import { run } from './config.js';


describe('config; misc', () => {

  // attrs enabled but render:false — the attr line is still consumed (no attrbox emitted), so
  // the whole document is empty.
  run('attrbox render', [
    {
      descr: 'attrbox render disabled',
      reason: 'attr line consumed but render:false suppresses the attrbox, so the doc is empty',
      opts: { attrs: { enable: true, render: false } },
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '',
    },
  ]);

  // custom errorContent surfaces when the embed resolver yields nothing.
  run('error content', [
    {
      descr: 'custom errorContent',
      reason: 'emitted when resolveEmbedContent returns undefined',
      opts: {
        embeds: { errorContent: 'Custom Error Content' },
        resolveEmbedContent: (): undefined => undefined,
      } as unknown as Partial<wikirefsExtension.WikiRefsOptions>,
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
          +     'Custom Error Content\'fname-a\''
          +   '</div>'
          + '</article>',
    },
  ]);

});
