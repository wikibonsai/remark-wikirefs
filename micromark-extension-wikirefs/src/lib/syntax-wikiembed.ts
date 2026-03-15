import type { ConstructRecord, Effects, State } from 'micromark/dev/lib/create-tokenizer';
import type { Tokenizer } from 'micromark/dev/lib/initialize/document';
import type { Code, Extension } from 'micromark-util-types';
import { codes } from 'micromark-util-symbol/codes';
import {
  markdownLineEnding,
  markdownLineEndingOrSpace,
} from 'micromark-util-character';

import * as wikirefs from 'wikirefs';

import type { WikiRefsOptions } from '../util/types';
import { WikiRefToken } from '../util/const';


// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function syntaxWikiEmbeds(opts?: Partial<WikiRefsOptions>): Extension {
  // hooks
  return {
    text: {
      [codes.exclamationMark]: {
        name: 'wikiembed',
        tokenize: tokenizeWikiEmbeds as Tokenizer,
      },
    } as ConstructRecord,
  };

  function tokenizeWikiEmbeds(effects: Effects, ok: State, nok: State): State {
    ////
    // has data
    let hasFileName: boolean;
    ////
    // cursors
    // wikiref
    let cursorLeftMarker: number = 0;
    let cursorRightMarker: number = 0;
    // wikiembed
    // const cursorEmbedMarker: number = 0;
    let cursorEmbedMarker: number = 0;

    return start;

    // each function is given an 'end', 'invalid', and 'continue' comment
    // to help guide the eye more quickly to the desired line...:
    // 
    // 'end'     : is the condition by which to kick out of this function.
    // 'invalid' : are checks on whether or not to kick out and invalidate the current token ('nok')
    // 'continue': continue on to the next function ('ok')

    function start (code: Code): State | void {
      // invalid
      if ((code !== null) && (String.fromCharCode(code) !== wikirefs.CONST.MARKER.EMBED)) {
        return nok(code);
      }
      // continue...
      effects.enter(WikiRefToken.wikiEmbed);
      effects.enter(WikiRefToken.wikiEmbedMarker);
      return consumeEmbedMarker(code);
    }

    function consumeEmbedMarker (code: Code): State | void {
      // end
      if (cursorEmbedMarker === wikirefs.CONST.MARKER.EMBED.length) {
        effects.exit(WikiRefToken.wikiEmbedMarker);
        effects.enter(WikiRefToken.wikiLeftMarker);
        return consumeLeftMarker(code);
      }
      // invalid
      if (code !== wikirefs.CONST.MARKER.EMBED.charCodeAt(cursorEmbedMarker)) {
        return nok(code);
      }
      // continue...
      effects.consume(code);
      cursorEmbedMarker++;
      return consumeEmbedMarker;
    }

    function consumeLeftMarker (code: Code): State | void {
      // end
      if (cursorLeftMarker === wikirefs.CONST.MARKER.OPEN.length) {
        effects.exit(WikiRefToken.wikiLeftMarker);
        effects.enter(WikiRefToken.wikiEmbedFileNameTxt);
        return consumeFileName(code);
      }
      // invalid
      if (code !== wikirefs.CONST.MARKER.OPEN.charCodeAt(cursorLeftMarker)) {
        return nok(code);
      }
      // continue
      effects.consume(code);
      cursorLeftMarker++;
      return consumeLeftMarker;
    }

    function consumeFileName (code: Code): State | void {
      // end: optional header fragment
      if (code === wikirefs.CONST.MARKER.HEADER.charCodeAt(0)) {
        if (!hasFileName) return nok(code);
        effects.exit(WikiRefToken.wikiEmbedFileNameTxt);
        effects.enter(WikiRefToken.wikiEmbedHeaderMarker);
        return consumeHeaderMarker(code);
      }
      if (code === wikirefs.CONST.MARKER.CLOSE.charCodeAt(cursorRightMarker)) {
        if (!hasFileName) return nok(code);
        effects.exit(WikiRefToken.wikiEmbedFileNameTxt);
        effects.enter(WikiRefToken.wikiRightMarker);
        return consumeRightMarker(code);
      }
      // invalid
      if (markdownLineEnding(code) || (code === codes.eof)) {
        return nok(code);
      }
      if (!wikirefs.RGX.VALID_CHARS.FILENAME.test(String.fromCharCode(<number> code))) {
        return nok(code);
      }
      // continue
      if (!markdownLineEndingOrSpace(code)) {
        hasFileName = true;
      }
      effects.consume(code);
      return consumeFileName;
    }

    function consumeHeaderMarker (code: Code): State | void {
      if (code !== wikirefs.CONST.MARKER.HEADER.charCodeAt(0)) {
        return nok(code);
      }
      effects.consume(code);
      effects.exit(WikiRefToken.wikiEmbedHeaderMarker);
      effects.enter(WikiRefToken.wikiEmbedHeaderTxt);
      return consumeHeaderTxt;
    }

    function consumeHeaderTxt (code: Code): State | void {
      if (code === wikirefs.CONST.MARKER.CLOSE.charCodeAt(0)) {
        return effects.check(
          { partial: true, tokenize: embedRightMarkerLookahead } as any,
          endHeaderAndRight,
          nok,
        )(code);
      }
      if (markdownLineEnding(code) || code === codes.eof) {
        return nok(code);
      }
      if (!wikirefs.RGX.VALID_CHARS.HEADER.test(String.fromCharCode(<number> code))) {
        return nok(code);
      }
      effects.consume(code);
      return consumeHeaderTxt;
    }

    function endHeaderAndRight (code: Code): State | void {
      effects.exit(WikiRefToken.wikiEmbedHeaderTxt);
      effects.enter(WikiRefToken.wikiRightMarker);
      return consumeRightMarker(code);
    }

    function embedRightMarkerLookahead (effects: Effects, ok: State, nok: State): State {
      return start;
      function start (code: Code) {
        if (code !== codes.rightSquareBracket) { return nok(code); }
        effects.consume(code);
        return lookaheadAt;
      }
      function lookaheadAt (code: Code) {
        if (code !== codes.rightSquareBracket) { return nok(code); }
        effects.consume(code);
        return ok(code);
      }
    }

    // fin(ish)
    function consumeRightMarker (code: Code): State | void {
      // end
      if (cursorRightMarker === wikirefs.CONST.MARKER.CLOSE.length) {
        effects.exit(WikiRefToken.wikiRightMarker);
        effects.exit(WikiRefToken.wikiEmbed);
        return ok(code);
      }
      // invalid
      if (code !== wikirefs.CONST.MARKER.CLOSE.charCodeAt(cursorRightMarker)) {
        return nok(code);
      }
      // continue
      effects.consume(code);
      cursorRightMarker++;
      return consumeRightMarker;
    }
  }
}
