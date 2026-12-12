import assert from 'node:assert/strict';
import { micromark } from 'micromark';

import { syntaxWikiRefs, htmlWikiRefs } from '../../src';
import type { WikiRefsOptions } from '../../src/util/types';


/** a doctype case: the markdown in, the html it renders to */
interface DoctypeCase {
  mkdn: string;
  html: string;
}

let mockOpts: Partial<WikiRefsOptions>;

const testDoctype = (params: DoctypeCase) => (): void => {
  const mkdn: string = params.mkdn;
  const expdHTML: string = params.html;
  // go
  const actlHTML: string = micromark(mkdn, {
    extensions: [syntaxWikiRefs()],
    htmlExtensions: [htmlWikiRefs(mockOpts)],
  });
  // assert
  assert.strictEqual(
    actlHTML.replace(/\n/g, ''),
    expdHTML.replace(/\n/g, ''),
  );
};

describe('configs', () => {

  beforeEach(() => {
    mockOpts = { resolveDocType: () => 'doctype' };
  });

  describe('doctypes', () => {

    context('\'doctype feature\'; \'resolveDocType\' populates doctype css class', () => {

      // wikiattrs do not render at the micromark level
      it('wikilink; typed', testDoctype({
        mkdn: ':linktype::[[fname-a]].',
        html:
          '<p><a class="wiki link type reftype__linktype doctype__doctype" href="/fname-a" data-href="/fname-a">fname a</a>.</p>',
      }));

      it('wikilink; untyped', testDoctype({
        mkdn: '[[fname-a]].',
        html:
          '<p><a class="wiki link doctype__doctype" href="/fname-a" data-href="/fname-a">fname a</a>.</p>',
      }));

      // note: these `![[x]].` cases have a trailing `.` on the same line, so the embed is
      // NOT the whole line — it is a MID-TEXT embed, claimed by the inline construct. the
      // streaming compiler cannot hoist it, so it renders the block <article>/<figure>
      // inline inside the host <p> (the remark tree-transformer path hoists it correctly).
      it('wikiembed; mkdn', testDoctype({
        mkdn: '![[fname-a]].',
        html: '<p>'
            +   '<article class="embed-wrapper">'
            +     '<div class="embed-title">'
            +       '<a class="wiki embed doctype__doctype" href="/fname-a" data-href="/fname-a">'
            +         'fname a'
            +       '</a>'
            +     '</div>'
            +     '<div class="embed-link">'
            +       '<a class="embed-link-icon" href="/fname-a" data-href="/fname-a">'
            +         '<i class="link-icon">'
            +         '</i>'
            +       '</a>'
            +     '</div>'
            +     '<div class="embed-content">'
            +       'fname-a embed content'
            +     '</div>'
            +   '</article>'
            +   '.'
            + '</p>',
      }));

      it('wikiembed; no doctype for media; audio', testDoctype({
        mkdn: '![[audio.mp3]].',
        html: '<p>'
            +   '<figure class="embed-media" src="audio.mp3" alt="audio.mp3">'
            +     '<audio class="embed-audio" controls type="audio/mp3" src="/audio.mp3">'
            +     '</audio>'
            +   '</figure>'
            +   '.'
            + '</p>',
      }));

      it('wikiembed; no doctype for media; img', testDoctype({
        mkdn: '![[img.png]].',
        html:
          '<p><figure class="embed-media" src="img.png" alt="img.png"><img class="embed-image" src="/img.png" alt="img.png"></figure>.</p>',
      }));

      it('wikiembed; no doctype for media; video', testDoctype({
        mkdn: '![[video.mp4]].',
        html: '<p>'
            +   '<figure class="embed-media" src="video.mp4" alt="video.mp4">'
            +     '<video class="embed-video" controls type="video/mp4" src="/video.mp4">'
            +     '</video>'
            +   '</figure>'
            +   '.'
            + '</p>',
      }));

    });

    it.skip('wikiembed config cases', () => { return; });

  });

});
