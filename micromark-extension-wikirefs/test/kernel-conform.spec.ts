import assert from 'node:assert/strict';

import * as kernel from '@wikibonsai/kernel-contract';

import { WIKI, MEDIA } from '../src/util/const';


// conformance guard: micromark-extension-wikirefs keeps its own vocab consts + asserts
// they align with kernel-contract (a devDep only, never imported from src). don't weaken these.

describe('kernel-contract conformation', () => {

  describe('WIKI (construct kinds: micromark construct names)', () => {

    it('WIKI.ATTR', () => {
      assert.strictEqual(WIKI.ATTR, kernel.WIKI.ATTR);
    });

    it('WIKI.LINK', () => {
      assert.strictEqual(WIKI.LINK, kernel.WIKI.LINK);
    });

    it('WIKI.EMBED', () => {
      assert.strictEqual(WIKI.EMBED, kernel.WIKI.EMBED);
    });

  });

  describe('MEDIA (embed media kinds)', () => {

    it('MEDIA.PDF', () => {
      assert.strictEqual(MEDIA.PDF, kernel.MEDIA.KIND.PDF);
    });

    it('MEDIA.AUDIO', () => {
      assert.strictEqual(MEDIA.AUDIO, kernel.MEDIA.KIND.AUDIO);
    });

    it('MEDIA.IMAGE', () => {
      assert.strictEqual(MEDIA.IMAGE, kernel.MEDIA.KIND.IMAGE);
    });

    it('MEDIA.VIDEO', () => {
      assert.strictEqual(MEDIA.VIDEO, kernel.MEDIA.KIND.VIDEO);
    });

  });

});
