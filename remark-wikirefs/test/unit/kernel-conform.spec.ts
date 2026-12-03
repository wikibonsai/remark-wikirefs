import assert from 'node:assert/strict';

import * as kernel from '@wikibonsai/kernel-contract';

import { WIKI } from '../../src/const';


// conformance guard: remark-wikirefs keeps its own vocab consts + asserts they align
// with kernel-contract (a devDep only, never imported from src). don't weaken these.

describe('kernel-contract conformation', () => {

  describe('WIKI (construct kinds: mdast node types)', () => {

    it('WIKI.EMBED', () => {
      assert.strictEqual(WIKI.EMBED, kernel.TERM.CONCRETE.WIKI.EMBED);
    });

  });

});
