import type {
  ConstructRecord,
  Effects,
  State,
  TokenizeContext,
} from 'micromark/dev/lib/create-tokenizer';
import type { Tokenizer } from 'micromark/dev/lib/initialize/document';
import type { Code, Construct, Extension, Point } from 'micromark-util-types';
import { codes } from 'micromark-util-symbol/codes';
import {
  markdownLineEnding,
  markdownLineEndingOrSpace,
} from 'micromark-util-character';

import * as wikirefs from '@wikibonsai/wikirefs';

import type { WikiRefsOptionOverrides } from '../util/types';
import { disableHtml, WIKI, WikiRefToken } from '../util/const';


// two constructs share the inner data tokens: a standalone `![[x]]` line is a `document`
// (container) construct emitting `wikiEmbed` (a block, no wrapping <p>); a mid-text `![[x]]`
// is a `text` (inline) construct emitting `wikiEmbedText` (remark hoists it to a block).
/** the micromark syntax extension for wikiembeds; `opts` is unused (parity with the others) */
export function syntaxWikiEmbeds(
  opts?: WikiRefsOptionOverrides, // eslint-disable-line @typescript-eslint/no-unused-vars
): Extension {
  const standalone: Construct = {
    name: WIKI.EMBED,
    // block/container: open the outer token in `tokenize`, but leave the container
    // (`wikiEmbed`) to be CLOSED by the `exit` hook — the document tokenizer requires
    // an `exit` and closes open containers through it (mirrors caml's `exitCaml`).
    tokenize: makeTokenizer(WikiRefToken.wikiEmbed, /* exitOuter */ false) as Tokenizer,
    continuation: { tokenize: tokenizeContinuation as Tokenizer },
    exit: exitStandalone,
  };
  return {
    // standalone (whole-line) embed -> block-level container construct.
    document: {
      [codes.exclamationMark]: standalone,
    } as ConstructRecord,
    // mid-text embed -> inline construct (hoisted to block by the remark transformer).
    // an inline construct owns its own token lifecycle, so it exits its outer token.
    text: {
      [codes.exclamationMark]: {
        name: 'wikiembedText',
        tokenize: makeTokenizer(WikiRefToken.wikiEmbedText, /* exitOuter */ true) as Tokenizer,
      },
    } as ConstructRecord,
    disable: disableHtml(), // raw html is text
  };

  // container exit: close the `wikiEmbed` token opened in the standalone tokenizer.
  function exitStandalone(this: TokenizeContext, effects: Effects): void {
    effects.exit(WikiRefToken.wikiEmbed as any);
  }

  // an embed is a self-contained single line: once the document construct has claimed
  // the standalone embed on line 1, it never continues. always nok so the container
  // closes and following lines parse normally.
  function tokenizeContinuation(
    this: TokenizeContext,
    effects: Effects,
    ok: State,
    nok: State,
  ): State {
    return start;
    function start(code: Code): State | void {
      return nok(code);
    }
  }

  // shared tokenizer body — parameterized by the OUTER token type so the streaming
  // html renderer + mdast handlers can tell a standalone (block) embed from a
  // mid-text (inline) one, while sharing the inner data-token extraction.
  type EmbedTokenizer = (this: TokenizeContext, effects: Effects, ok: State, nok: State) => State;
  function makeTokenizer(outerToken: WikiRefToken, exitOuter: boolean): EmbedTokenizer {
    return function tokenizeWikiEmbeds(
      this: TokenizeContext,
      effects: Effects,
      ok: State,
      nok: State,
    ): State {
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      const self: TokenizeContext = this;
      ////
      // has data
      let hasFileName: boolean;
      ////
      // cursors
      // wikiref
      let cursorLeftMarker: number = 0;
      let cursorRightMarker: number = 0;
      // wikiembed
      let cursorEmbedMarker: number = 0;

      return start;

      // each function is given an 'end', 'invalid', and 'continue' comment
      // to help guide the eye more quickly to the desired line...:
      //
      // 'end'     : is the condition by which to kick out of this function.
      // 'invalid' : are checks on whether or not to kick out and invalidate
      //             the current token ('nok')
      // 'continue': continue on to the next function ('ok')

      function start (code: Code): State | void {
        // invalid
        if ((code !== null) && (String.fromCharCode(code) !== wikirefs.CONST.MARKER.EMBED)) {
          return nok(code);
        }
        // the STANDALONE (document) construct must start at the first column of a
        // line — otherwise it is a mid-text embed, handled by the inline construct.
        if (outerToken === WikiRefToken.wikiEmbed) {
          const position: Point = self.now();
          if (position.column !== 1) { return nok(code); }
        }
        // continue...
        effects.enter(outerToken);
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
        // end: optional label
        if (code === wikirefs.CONST.MARKER.LABEL.charCodeAt(0)) {
          if (!hasFileName) return nok(code);
          effects.exit(WikiRefToken.wikiEmbedFileNameTxt);
          effects.enter(WikiRefToken.wikiEmbedLabelMarker);
          return consumeLabelMarker(code);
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
        // optional label after header
        if (code === wikirefs.CONST.MARKER.LABEL.charCodeAt(0)) {
          effects.exit(WikiRefToken.wikiEmbedHeaderTxt);
          effects.enter(WikiRefToken.wikiEmbedLabelMarker);
          return consumeLabelMarker(code);
        }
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

      function consumeLabelMarker (code: Code): State | void {
        if (code !== wikirefs.CONST.MARKER.LABEL.charCodeAt(0)) {
          return nok(code);
        }
        effects.consume(code);
        effects.exit(WikiRefToken.wikiEmbedLabelMarker);
        effects.enter(WikiRefToken.wikiEmbedLabelTxt);
        return consumeLabelTxt;
      }

      function consumeLabelTxt (code: Code): State | void {
        if (code === codes.rightSquareBracket) {
          return effects.check(
            { partial: true, tokenize: embedRightMarkerLookahead } as any,
            endLabelAndRight,
            consumeLabelTxtChar,
          )(code);
        }
        if (markdownLineEnding(code) || code === codes.eof) {
          return nok(code);
        }
        return consumeLabelTxtChar(code);
      }

      function consumeLabelTxtChar (code: Code): State | void {
        if (markdownLineEnding(code) || code === codes.eof) {
          return nok(code);
        }
        effects.consume(code);
        return consumeLabelTxt;
      }

      function endLabelAndRight (code: Code): State | void {
        effects.exit(WikiRefToken.wikiEmbedLabelTxt);
        effects.enter(WikiRefToken.wikiRightMarker);
        return consumeRightMarker(code);
      }

      function embedRightMarkerLookahead (effects: Effects, ok: State, nok: State): State {
        return start;
        function start (code: Code): State | void {
          if (code !== codes.rightSquareBracket) { return nok(code); }
          effects.consume(code);
          return lookaheadAt;
        }
        function lookaheadAt (code: Code): State | void {
          if (code !== codes.rightSquareBracket) { return nok(code); }
          effects.consume(code);
          return ok(code);
        }
      }

      // fin(ish)
      function consumeRightMarker (code: Code): State | void {
        // end
        if (cursorRightMarker === wikirefs.CONST.MARKER.CLOSE.length) {
          // STANDALONE (block/container) construct: the embed must occupy the WHOLE
          // line — nothing may follow the closing `]]`. if trailing text follows, nok
          // so the embed is instead claimed by the inline `wikiEmbedText` construct
          // (then hoisted + the line split by the remark tree-transformer). the inline
          // construct itself has no such restriction.
          if (!exitOuter && !markdownLineEnding(code) && (code !== codes.eof)) {
            return nok(code);
          }
          effects.exit(WikiRefToken.wikiRightMarker);
          // inline construct closes its own outer token here; the block/container
          // construct leaves it for the document tokenizer's `exit` hook.
          if (exitOuter) { effects.exit(outerToken); }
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
    };
  }
}
