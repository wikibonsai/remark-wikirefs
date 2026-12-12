import { run } from './config.js';


// one custom cssName per case, pinned into exact html (which, by exact-match, also proves the
// default class it replaced is gone). some keys only surface on a specific input (typed link /
// media embed) or need an extra resolver. note embeds resolve their body to the not-found
// placeholder (fname-a has no fixture body), so those cases carry an "Error: Content not found"
// content line — incidental; the assertion is about the wrapper/title/link/media classes.

describe('config; css class names', () => {

  run('overrides', [
    {
      descr: 'wiki',
      reason: 'replaces default wiki class',
      opts: { cssNames: { wiki: 'custom-wiki' } },
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<aside class="attrbox">'
          +   '<dl>'
          +     '<div class="attr-item">'
          +       '<dt class="reftype__attrtype">'
          +         'attrtype'
          +       '</dt>'
          +       '<dd>'
          +         '<a class="attr custom-wiki" href="/fname-a" data-href="/fname-a">'
          +           'fname a'
          +         '</a>'
          +       '</dd>'
          +     '</div>'
          +   '</dl>'
          + '</aside>',
    },
    {
      descr: 'invalid',
      reason: 'unresolved href renders via the invalid branch',
      opts: {
        cssNames: { invalid: 'custom-invalid' },
        resolveHtmlHref: (): string | undefined => undefined,
      },
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<aside class="attrbox">'
          +   '<dl>'
          +     '<div class="attr-item">'
          +       '<dt class="reftype__attrtype">'
          +         'attrtype'
          +       '</dt>'
          +       '<dd>'
          +         '<a class="attr wiki custom-invalid">'
          +           '[[fname-a]]'
          +         '</a>'
          +       '</dd>'
          +     '</div>'
          +   '</dl>'
          + '</aside>',
    },
    {
      descr: 'attr',
      reason: 'replaces default attr class',
      opts: { cssNames: { attr: 'custom-attr' } },
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<aside class="attrbox">'
          +   '<dl>'
          +     '<div class="attr-item">'
          +       '<dt class="reftype__attrtype">'
          +         'attrtype'
          +       '</dt>'
          +       '<dd>'
          +         '<a class="custom-attr wiki" href="/fname-a" data-href="/fname-a">'
          +           'fname a'
          +         '</a>'
          +       '</dd>'
          +     '</div>'
          +   '</dl>'
          + '</aside>',
    },
    {
      descr: 'link',
      reason: 'replaces default link class',
      opts: { cssNames: { link: 'custom-link' } },
      mkdn: '[[fname-a]]\n',
      html: '<p><a class="wiki custom-link" href="/fname-a" data-href="/fname-a">fname a</a></p>',
    },
    {
      descr: 'type',
      reason: 'only appears on a typed link',
      opts: { cssNames: { type: 'custom-type' } },
      mkdn: ':linktype1::[[fname-a]].',
      html:
        '<p><a class="wiki link custom-type reftype__linktype1" href="/fname-a" data-href="/fname-a">fname a</a>.</p>',
    },
    {
      descr: 'embed',
      reason: 'on the embed title anchor (wiki embed; no reftype)',
      opts: { cssNames: { embed: 'custom-embed' } },
      mkdn: '![[fname-a]]\n',
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki custom-embed" href="/fname-a" data-href="/fname-a">'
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
          + '</article>',
    },
    {
      descr: 'reftype',
      reason: 'replaces default reftype prefix',
      opts: { cssNames: { reftype: 'custom-reftype__' } },
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<aside class="attrbox">'
          +   '<dl>'
          +     '<div class="attr-item">'
          +       '<dt class="custom-reftype__attrtype">'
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
      descr: 'doctype',
      reason: 'a resolved doctype appends the doctype class',
      opts: {
        cssNames: { doctype: 'custom-doctype__' },
        resolveDocType: (): string | undefined => 'note',
      },
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<aside class="attrbox">'
          +   '<dl>'
          +     '<div class="attr-item">'
          +       '<dt class="reftype__attrtype">'
          +         'attrtype'
          +       '</dt>'
          +       '<dd>'
          +         '<a class="attr wiki custom-doctype__note" href="/fname-a" data-href="/fname-a">'
          +           'fname a'
          +         '</a>'
          +       '</dd>'
          +     '</div>'
          +   '</dl>'
          + '</aside>',
    },
    {
      descr: 'attrbox',
      reason: 'replaces default attrbox class',
      opts: { cssNames: { attrbox: 'custom-attrbox' } },
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<aside class="custom-attrbox">'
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
      descr: 'attrItem',
      reason: 'replaces default attr-item class',
      opts: { cssNames: { attrItem: 'custom-attr-item' } },
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<aside class="attrbox">'
          +   '<dl>'
          +     '<div class="custom-attr-item">'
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
      descr: 'embedWrapper',
      reason: 'replaces default embed-wrapper class',
      opts: { cssNames: { embedWrapper: 'custom-embed-wrapper' } },
      mkdn: '![[fname-a]]\n',
      html: '<article class="custom-embed-wrapper">'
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
          + '</article>',
    },
    {
      descr: 'embedTitle',
      reason: 'replaces default embed-title class',
      opts: { cssNames: { embedTitle: 'custom-embed-title' } },
      mkdn: '![[fname-a]]\n',
      html: '<article class="embed-wrapper">'
          +   '<div class="custom-embed-title">'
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
          + '</article>',
    },
    {
      descr: 'embedLink',
      reason: 'replaces default embed-link class',
      opts: { cssNames: { embedLink: 'custom-embed-link' } },
      mkdn: '![[fname-a]]\n',
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="custom-embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'Error: Content not found for \'fname-a\''
          +   '</div>'
          + '</article>',
    },
    {
      descr: 'embedContent',
      reason: 'replaces default embed-content class',
      opts: { cssNames: { embedContent: 'custom-embed-content' } },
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
          +   '<div class="custom-embed-content">'
          +     'Error: Content not found for \'fname-a\''
          +   '</div>'
          + '</article>',
    },
    {
      descr: 'embedLinkIcon',
      reason: 'replaces default embed-link-icon class',
      opts: { cssNames: { embedLinkIcon: 'custom-embed-link-icon' } },
      mkdn: '![[fname-a]]\n',
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="custom-embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'Error: Content not found for \'fname-a\''
          +   '</div>'
          + '</article>',
    },
    {
      descr: 'linkIcon',
      reason: 'the <i> inside the note-embed link block',
      opts: { cssNames: { linkIcon: 'custom-link-icon' } },
      mkdn: '![[fname-a]]\n',
      html: '<article class="embed-wrapper">'
          +   '<div class="embed-title">'
          +     '<a class="wiki embed" href="/fname-a" data-href="/fname-a">'
          +       'fname a'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-link">'
          +     '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
          +       '<i class="custom-link-icon">'
          +       '</i>'
          +     '</a>'
          +   '</div>'
          +   '<div class="embed-content">'
          +     'Error: Content not found for \'fname-a\''
          +   '</div>'
          + '</article>',
    },
    {
      descr: 'embedMedia',
      reason: 'on the media <figure> (image input)',
      opts: { cssNames: { embedMedia: 'custom-embed-media' } },
      mkdn: '![[image.png]]\n',
      html:
        '<figure class="custom-embed-media" src="image.png" alt="image.png"><img class="embed-image" src="/image.png" alt="image.png"></figure>',
    },
    {
      descr: 'embedAudio',
      reason: 'on the <audio> element',
      opts: { cssNames: { embedAudio: 'custom-embed-audio' } },
      mkdn: '![[audio.mp3]]\n',
      html: '<figure class="embed-media" src="audio.mp3" alt="audio.mp3">'
          +   '<audio class="custom-embed-audio" controls type="audio/mp3" src="/audio.mp3">'
          +   '</audio>'
          + '</figure>',
    },
    {
      descr: 'embedImage',
      reason: 'on the <img> element',
      opts: { cssNames: { embedImage: 'custom-embed-image' } },
      mkdn: '![[image.png]]\n',
      html:
        '<figure class="embed-media" src="image.png" alt="image.png"><img class="custom-embed-image" src="/image.png" alt="image.png"></figure>',
    },
    {
      descr: 'embedPDF',
      reason: 'on the <object> element',
      opts: { cssNames: { embedPDF: 'custom-embed-pdf' } },
      mkdn: '![[pdf-doc.pdf]]\n',
      html: '<figure class="embed-media" src="pdf-doc.pdf" alt="pdf-doc.pdf">'
          +   '<object class="custom-embed-pdf" data="/pdf-doc.pdf" type="application/pdf">'
          +     '<a href="/pdf-doc.pdf">'
          +       'pdf-doc.pdf'
          +     '</a>'
          +   '</object>'
          + '</figure>',
    },
    {
      descr: 'embedVideo',
      reason: 'on the <video> element',
      opts: { cssNames: { embedVideo: 'custom-embed-video' } },
      mkdn: '![[video.mp4]]\n',
      html: '<figure class="embed-media" src="video.mp4" alt="video.mp4">'
          +   '<video class="custom-embed-video" controls type="video/mp4" src="/video.mp4">'
          +   '</video>'
          + '</figure>',
    },
  ]);

});
