import type { Event } from 'micromark/dev/lib/compile';
import type { Tokenizer } from 'micromark/dev/lib/initialize/document';
import type { ConstructRecord, Effects, State, TokenizeContext } from 'micromark/dev/lib/create-tokenizer';
import type { Code, Extension, Point, Resolver } from 'micromark-util-types';
import { codes } from 'micromark-util-symbol/codes';
import { types as UnifiedTypeToken } from 'micromark-util-symbol/types';
import {
  markdownLineEnding,
  markdownLineEndingOrSpace,
  markdownSpace,
} from 'micromark-util-character';
import { factorySpace } from 'micromark-factory-space';

import * as wikirefs from '@wikibonsai/wikirefs';

import type { WikiRefsOptions } from '../util/types';
import {
  markdownBullet,
  refTypeUsableCharCodes,
  WIKI,
  WikiRefToken,
} from '../util/const';


// cross-line state carried on `self.containerState` (micromark restores it per line).
interface WikiAttrContainerState {
  open?: boolean;        // wikiAttr enter emitted
  isListMkdn?: boolean;  // this attr expects '- [[ref]]' value lines on subsequent lines
}

// PORT: wikiattr as a micromark *container* (document) construct rather than a *flow*
// construct. the flow version needed `concrete: true` (to keep same-line + comma value
// parsing from being pierced), but `concrete` eats the line-ending and suppresses
// container interruption -> the MANGLE (`key::\n> quote` merges lines, destroying the
// blockquote; `key::\n- string` glues the first item). as a container, wikiattr's
// `continuation` is checked BEFORE new-container detection: it *claims* '- [[ref]]'
// value lines and *releases* '> quote' / '---' / plain lines so blockquote / setext /
// list form naturally. no `concrete` needed. (mirrors the committed caml container
// port; see _roadmap/design--wikirefs-container-port.md.)
//
// line-1 (single value, comma list) is handled in `tokenize` (open). subsequent
// '- [[ref]]' lines are handled one-per-line in `continuation`. the bare-key case
// (`key::\n- [[ref]]`) can't be resolved on line 1 alone, so open does a non-consuming
// lookahead for a '- [[' first item; if absent, open noks (no attr) and line 1 falls
// back to markdown.

export function syntaxWikiAttrs(opts?: Partial<WikiRefsOptions>): Extension {

  const document: ConstructRecord = {} as ConstructRecord;
  const construct = {
    name: WIKI.ATTR,
    tokenize: tokenizeWikiAttrsOpen as Tokenizer,
    continuation: { tokenize: tokenizeWikiAttrsContinuation as Tokenizer },
    exit: exitWikiAttr,
    resolveAll: resolveWikiAttrs as Resolver,
  };
  /* eslint-disable @stylistic/indent */
  // hooks                            // w/ prefix
  const hooks: Code[] = ([] as Code[]).concat([codes.colon])
                                      // w/out prefix
                                      .concat(Object.values(refTypeUsableCharCodes));
  /* eslint-enable @stylistic/indent */
  // a document construct must NOT share a hook code with a core container, or it
  // hijacks / corrupts the container stack: '>' (blockquote) and the list bullets
  // '-' '*' '+'. none of these can legitimately start a wikiattr reftype key, so
  // drop them from the hooks.
  const containerCodes: Code[] = [codes.greaterThan, codes.dash, codes.asterisk, codes.plusSign];
  for (const code of hooks) {
    if ((code !== null) && !containerCodes.includes(code)) {
      document[code] = construct;
    }
  }

  return { document };

  // construct functions

  function resolveWikiAttrs(this: Resolver, events: Event[], context: TokenizeContext): Event[] {
    let useCaml: boolean = false;
    // current index
    let index: number = -1;

    // check if events includes a caml token and return if it does -- use caml resolution instead
    while (++index < events.length) {
      if (events[index][1].type.indexOf('caml') === 0) {
        useCaml = true;
      }
    }

    // restart
    index = -1;

    // since we're still here, we are using caml and need to rename some tokens...
    while (++index < events.length) {
      // convert wikiattr token types to caml-friendly token types
      if (events[index][1].type.indexOf(WikiRefToken.wikiAttr) === 0) {
        switch (events[index][1].type as string) {
          case WikiRefToken.wikiAttr:
            if (events[index][0] === 'enter') {
              if (useCaml) {
                events[index][1].type = 'attrBox';
              } else {
                events[index][1].type = 'wikiAttrBox';
              }
            }
            if (events[index][0] === 'exit') {
              if (useCaml) {
                events[index][1].type = 'attrBox';
              } else {
                events[index][1].type = 'wikiAttrBox';
              }
            }
            break;
          case WikiRefToken.wikiAttrTypeTxt:
            events[index][1].type = 'wikiAttrKey';
            break;
          case WikiRefToken.wikiAttrFileNameTxt:
            events[index][1].type = 'wikiAttrVal';
            break;
          default: { break; }
        }
      }
    }
    return events;
  }

  // container exit: close the wikiAttr token opened in `tokenizeWikiAttrsOpen`.
  function exitWikiAttr(this: TokenizeContext, effects: Effects): void {
    effects.exit(WikiRefToken.wikiAttr);
  }

  // OPEN (line 1): key + same-line value / comma list, OR bare key followed
  // (lookahead) by a '- [[ref]]' list first line.
  function tokenizeWikiAttrsOpen(this: TokenizeContext, effects: Effects, ok: State, nok: State): State {
    // skip '@typescript-eslint/no-this-alias'
    // eslint-disable-next-line
    const self: TokenizeContext = this;
    const state: WikiAttrContainerState = (self.containerState || {}) as WikiAttrContainerState;
    // in-
    let inListComma: boolean;
    // is-
    // 'is-' signifies the kind of list the current construct might be. if wikilinks
    // continue on the same line, it can only be a comma-separated list.
    let isListComma: boolean;
    // has-
    let hasAttrType: boolean;
    let hasFileName: boolean;
    // consumed-
    let consumedAttrTypeWhiteSpace: boolean;
    // cursors
    let cursorAttrTypePrefixMarker: number = 0;
    let cursorAttrTypeMarker: number = 0;
    // cursors below need to be reset for each [[wikilink]]
    let cursorLeftMarker: number = 0;
    let cursorRightMarker: number = 0;

    return start;

    function start (code: Code): State | void {
      // 'wikiattr' must start at the start of a line
      // from: https://github.com/micromark/micromark-extension-frontmatter/blob/main/dev/lib/syntax.js#L75
      const position: Point = self.now();
      const lineFirstChar: boolean = (position.column === 1);
      if (!lineFirstChar) {
        return nok(code);
      }
      effects.enter(WikiRefToken.wikiAttr);
      state.open = true;
      // w/ prefix
      if (code === codes.colon) {
        effects.enter(WikiRefToken.wikiRefTypePrefixMarker);
        return consumeAttrTypePrefixMarker(code);
      }
      // w/out prefix
      if ((code !== null) && wikirefs.RGX.VALID_CHARS.TYPE.test(String.fromCharCode(code))) {
        effects.enter(WikiRefToken.wikiAttrTypeTxt);
        return consumeAttrTypeTxt(code);
      }
      // invalid
      return nok(code);
    }

    function consumeAttrTypePrefixMarker (code: Code): State | void {
      // end
      if (cursorAttrTypePrefixMarker === wikirefs.CONST.MARKER.PREFIX.length) {
        effects.exit(WikiRefToken.wikiRefTypePrefixMarker);
        effects.enter(WikiRefToken.wikiAttrTypeTxt);
        return consumeAttrTypeTxt(code);
      }
      // invalid
      if (code !== wikirefs.CONST.MARKER.PREFIX.charCodeAt(cursorAttrTypePrefixMarker)) {
        return nok(code);
      }
      // continue...
      effects.consume(code);
      cursorAttrTypePrefixMarker++;
      return consumeAttrTypePrefixMarker;
    }

    function consumeAttrTypeTxt (code: Code): State | void {
      // end
      if (code === wikirefs.CONST.MARKER.TYPE.charCodeAt(cursorAttrTypeMarker)) {
        if (!hasAttrType) return nok(code);
        effects.exit(WikiRefToken.wikiAttrTypeTxt);
        effects.enter(WikiRefToken.wikiRefTypeMarker);
        return consumeAttrTypeMarker(code);
      }
      // invalid
      if (markdownLineEnding(code) || code === codes.eof) {
        return nok(code);
      }
      if (!wikirefs.RGX.VALID_CHARS.TYPE.test(String.fromCharCode(<number> code))) {
        return nok(code);
      }
      // continue
      if (!markdownLineEndingOrSpace(code)) {
        hasAttrType = true;
      }
      effects.consume(code);
      return consumeAttrTypeTxt;
    }

    function consumeAttrTypeMarker (code: Code): State | void {
      // end
      if (cursorAttrTypeMarker === wikirefs.CONST.MARKER.TYPE.length) {
        effects.exit(WikiRefToken.wikiRefTypeMarker);
        return forkKind(code);
      }
      // invalid
      if (code !== wikirefs.CONST.MARKER.TYPE.charCodeAt(cursorAttrTypeMarker)) {
        return nok(code);
      }
      // continue
      effects.consume(code);
      cursorAttrTypeMarker++;
      return consumeAttrTypeMarker;
    }

    function forkKind (code: Code): State | void {
      // continue
      if (markdownSpace(code)) {
        // one whitespace is allowed for padding between
        // attrtype marker '::' and left marker '[['
        if (consumedAttrTypeWhiteSpace) {
          return nok(code);
        }
        consumedAttrTypeWhiteSpace = true;
        effects.enter(UnifiedTypeToken.whitespace);
        effects.consume(code);
        effects.exit(UnifiedTypeToken.whitespace);
        return forkKind;
      }
      // mkdn list: bare key on line 1, value(s) on the following '- [[ref]]' line(s).
      // we can't confirm the list from line 1 alone, so lookahead (non-consuming) for
      // a '- [[' first item. if present -> open as an mkdn-list container (value lines
      // claimed by `continuation`). if absent -> nok (this is NOT an attr; line 1 falls
      // back to markdown so `key::\n> quote` / `key::\n---` / `key::\n- string` work).
      if (markdownLineEnding(code) || code === codes.eof) {
        return effects.check(
          { partial: true, tokenize: lookaheadListItem as any },
          onListConfirmed,
          nok,
        )(code);
      }
      // single / first comma
      if (code === codes.leftSquareBracket) {
        isListComma = true;
        effects.enter(WikiRefToken.wikiLeftMarker);
        return consumeLeftMarker(code);
      }
      // invalid
      return nok(code);
    }

    // bare key confirmed as an mkdn list (a '- [[' item follows). open with no value
    // yet; the value lines are claimed by `continuation`. a bare key with a list is a
    // valid attr even though open emitted no value.
    function onListConfirmed (code: Code): State | void {
      state.isListMkdn = true;
      hasFileName = true;
      return done(code);
    }

    function consumeListComma (code: Code): State | void {
      if (markdownSpace(code)) {
        return factorySpace(effects, consumeListComma, UnifiedTypeToken.whitespace)(code);
      }
      if (code === codes.comma) {
        inListComma = true;
        effects.enter(WikiRefToken.wikiListCommaMarker);
        effects.consume(code);
        effects.exit(WikiRefToken.wikiListCommaMarker);
        return consumeListComma;
      }
      // end
      if (code === codes.leftSquareBracket) {
        if (!inListComma) { return nok(code); }
        effects.enter(WikiRefToken.wikiLeftMarker);
        return consumeLeftMarker(code);
      }
      if (hasFileName && (markdownLineEnding(code) || (code === codes.eof))) { return done(code); }
      return nok(code);
    }

    function consumeLeftMarker (code: Code): State | void {
      // end
      if (cursorLeftMarker === wikirefs.CONST.MARKER.OPEN.length) {
        effects.exit(WikiRefToken.wikiLeftMarker);
        cursorLeftMarker = 0;
        effects.enter(WikiRefToken.wikiAttrFileNameTxt);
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
      // end
      if (code === wikirefs.CONST.MARKER.CLOSE.charCodeAt(cursorRightMarker)) {
        if (!hasFileName) return nok(code);
        effects.exit(WikiRefToken.wikiAttrFileNameTxt);
        effects.enter(WikiRefToken.wikiRightMarker);
        return consumeRightMarker(code);
      }
      // invalid
      if (markdownLineEnding(code) || (code === codes.eof)) {
        return nok(code);
      }
      if (!wikirefs.RGX.VALID_CHARS.FILENAME.test(String.fromCharCode(code))) {
        return nok(code);
      }
      // continue
      if (!markdownLineEndingOrSpace(code)) {
        hasFileName = true;
      }
      effects.consume(code);
      return consumeFileName;
    }

    function consumeRightMarker (code: Code): State | void {
      // end
      if (cursorRightMarker === wikirefs.CONST.MARKER.CLOSE.length) {
        effects.exit(WikiRefToken.wikiRightMarker);
        cursorRightMarker = 0;
        // same-line comma list continues here; the mkdn (bare-key) list is claimed
        // line-by-line by `continuation`, never here.
        if (isListComma) {
          return consumeListComma(code);
        }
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

    // fin(ish) — open ends here. do NOT exit wikiAttr (that is the container's job, in
    // exitWikiAttr). just validate and ok at the line ending / eof.
    function done (code: Code): State | void {
      if (!markdownLineEnding(code) && (code !== codes.eof)) { return nok(code); }
      if (!hasAttrType || !hasFileName) { return nok(code); }
      return ok(code);
    }
  }

  // CONTINUATION: runs at the start of each subsequent line. only mkdn-list attrs
  // continue (claiming '- [[ref]]' value lines). everything else releases the line
  // (nok) so blockquotes / thematic breaks / paragraphs / plain lists form after the
  // attr.
  function tokenizeWikiAttrsContinuation (this: TokenizeContext, effects: Effects, ok: State, nok: State): State {
    // eslint-disable-next-line
    const self: TokenizeContext = this;
    const state: WikiAttrContainerState = (self.containerState || {}) as WikiAttrContainerState;
    let cursorListBulletMarker: number = 0;
    let cursorLeftMarker: number = 0;
    let cursorRightMarker: number = 0;
    let hasFileName: boolean = false;

    return start;

    function start (code: Code): State | void {
      // only mkdn-list attrs continue across lines
      if (!state.isListMkdn) { return nok(code); }
      if (code === codes.eof) { return nok(code); }
      // optional leading indentation before the bullet
      return factorySpace(effects, atBullet, UnifiedTypeToken.linePrefix)(code);
    }

    function atBullet (code: Code): State | void {
      if (!markdownBullet(code)) { return nok(code); }
      return consumeListBullet(code);
    }

    // a mkdn-list bullet is a bullet char (-*+) followed by a SINGLE space.
    function consumeListBullet (code: Code): State | void {
      const bulletAndSpace: number = 2;
      // end
      if (cursorListBulletMarker === bulletAndSpace) {
        effects.exit(WikiRefToken.wikiListBulletMarker);
        cursorListBulletMarker = 0;
        effects.enter(WikiRefToken.wikiLeftMarker);
        return consumeLeftMarker(code);
      }
      // position 0: require a bullet char (-*+)
      if (cursorListBulletMarker === 0) {
        if (!markdownBullet(code)) { return nok(code); }
        effects.enter(WikiRefToken.wikiListBulletMarker);
        effects.consume(code);
        cursorListBulletMarker++;
        return consumeListBullet;
      }
      // position 1: require EXACTLY one space after the bullet char
      if (!markdownSpace(code)) { return nok(code); }
      cursorListBulletMarker++;
      effects.consume(code);
      return consumeListBullet;
    }

    function consumeLeftMarker (code: Code): State | void {
      // end
      if (cursorLeftMarker === wikirefs.CONST.MARKER.OPEN.length) {
        effects.exit(WikiRefToken.wikiLeftMarker);
        cursorLeftMarker = 0;
        effects.enter(WikiRefToken.wikiAttrFileNameTxt);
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
      // end
      if (code === wikirefs.CONST.MARKER.CLOSE.charCodeAt(cursorRightMarker)) {
        if (!hasFileName) return nok(code);
        effects.exit(WikiRefToken.wikiAttrFileNameTxt);
        effects.enter(WikiRefToken.wikiRightMarker);
        return consumeRightMarker(code);
      }
      // invalid
      if (markdownLineEnding(code) || (code === codes.eof)) {
        return nok(code);
      }
      if (!wikirefs.RGX.VALID_CHARS.FILENAME.test(String.fromCharCode(code))) {
        return nok(code);
      }
      // continue
      if (!markdownLineEndingOrSpace(code)) {
        hasFileName = true;
      }
      effects.consume(code);
      return consumeFileName;
    }

    function consumeRightMarker (code: Code): State | void {
      // end
      if (cursorRightMarker === wikirefs.CONST.MARKER.CLOSE.length) {
        effects.exit(WikiRefToken.wikiRightMarker);
        cursorRightMarker = 0;
        return done(code);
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

    // one mkdn-list item runs to the line ending / eof.
    function done (code: Code): State | void {
      if (!markdownLineEnding(code) && (code !== codes.eof)) { return nok(code); }
      if (!hasFileName) { return nok(code); }
      return ok(code);
    }
  }

  // partial tokenizers

  // non-consuming lookahead: is the NEXT line a '- [[' mkdn-list item? (used by open to
  // disambiguate a bare `key::` from a paragraph / blockquote / thematic-break / setext
  // / plain list. wikiattr values MUST be '[[bracketed]]', so — unlike caml, whose
  // values are arbitrary — the lookahead checks through '[[', not just '- '.)
  function lookaheadListItem (this: Tokenizer, effects: Effects, ok: State, nok: State): State {
    return start;

    function start (code: Code): State | void {
      if (!markdownLineEnding(code)) { return nok(code); }
      effects.enter(UnifiedTypeToken.lineEnding);
      effects.consume(code);
      effects.exit(UnifiedTypeToken.lineEnding);
      return prefix;
    }

    function prefix (code: Code): State | void {
      return factorySpace(effects, atBullet, UnifiedTypeToken.linePrefix)(code);
    }

    function atBullet (code: Code): State | void {
      if (!markdownBullet(code)) { return nok(code); }
      effects.enter(UnifiedTypeToken.data);
      effects.consume(code);
      effects.exit(UnifiedTypeToken.data);
      return afterBullet;
    }

    function afterBullet (code: Code): State | void {
      // bullet must be followed by a single space
      if (!markdownSpace(code)) { return nok(code); }
      effects.enter(UnifiedTypeToken.data);
      effects.consume(code);
      effects.exit(UnifiedTypeToken.data);
      return atFirstBracket;
    }

    function atFirstBracket (code: Code): State | void {
      if (code !== codes.leftSquareBracket) { return nok(code); }
      effects.enter(UnifiedTypeToken.data);
      effects.consume(code);
      effects.exit(UnifiedTypeToken.data);
      return atSecondBracket;
    }

    function atSecondBracket (code: Code): State | void {
      // require '[[' to confirm a wikiattr list item
      if (code === codes.leftSquareBracket) { return ok(code); }
      return nok(code);
    }
  }
}
