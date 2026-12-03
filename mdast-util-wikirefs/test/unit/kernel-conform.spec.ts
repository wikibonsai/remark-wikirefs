import assert from 'node:assert/strict';

import * as kernel from '@wikibonsai/kernel-contract';

import { WIKI, MEDIA } from '../../src/util/const';


// conformance guard: mdast-util-wikirefs keeps its own vocab consts + asserts they align
// with kernel-contract (a devDep only, never imported from src). don't weaken these.
// NB: WIKI values are mdast NODE TYPES, a cross-package AST contract (remark-wikirefs +
// downstream handlers dispatch on them); changing them is a breaking change, not a rename.

interface ConformCase {
  local: string;
  kernel: string;
}

const testConform = (testcase: ConformCase) => (): void => {
  assert.strictEqual(testcase.local, testcase.kernel);
};

describe('kernel-contract conformation', () => {

  describe('WIKI (construct kinds: mdast node types)', () => {

    it('WIKI.ATTR', testConform({
      local: WIKI.ATTR,
      kernel: kernel.TERM.CONCRETE.WIKI.ATTR,
    }));

    it('WIKI.LINK', testConform({
      local: WIKI.LINK,
      kernel: kernel.TERM.CONCRETE.WIKI.LINK,
    }));

    it('WIKI.EMBED', testConform({
      local: WIKI.EMBED,
      kernel: kernel.TERM.CONCRETE.WIKI.EMBED,
    }));

  });

  describe('MEDIA (embed media kinds)', () => {

    it('MEDIA.PDF', testConform({
      local: MEDIA.PDF,
      kernel: kernel.TERM.BRIDGE.MEDIA.KIND.PDF,
    }));

    it('MEDIA.AUDIO', testConform({
      local: MEDIA.AUDIO,
      kernel: kernel.TERM.BRIDGE.MEDIA.KIND.AUDIO,
    }));

    it('MEDIA.IMAGE', testConform({
      local: MEDIA.IMAGE,
      kernel: kernel.TERM.BRIDGE.MEDIA.KIND.IMAGE,
    }));

    it('MEDIA.VIDEO', testConform({
      local: MEDIA.VIDEO,
      kernel: kernel.TERM.BRIDGE.MEDIA.KIND.VIDEO,
    }));

  });

});
