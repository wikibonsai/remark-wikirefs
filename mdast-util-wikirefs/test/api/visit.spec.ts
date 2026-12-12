import assert from 'node:assert/strict';
import type * as Uni from 'unist';

import { visitNodeType } from '../../src';


interface VisitCase {
  tree: Uni.Node;
  type: string;
  expected: string[];
}

describe('visitNodeType', () => {

  const testVisit = (params: VisitCase) => (): void => {
    const seen: string[] = [];
    visitNodeType(params.tree, params.type, (node: any): void => { seen.push(node.value); });
    assert.deepStrictEqual(seen, params.expected);
  };

  it('visits only nodes of the given type, in order', testVisit({
    tree: {
      type: 'root',
      children: [
        { type: 'text', value: 'a' },
        {
          type: 'paragraph',
          children: [{ type: 'text', value: 'b' }, { type: 'code', value: 'c' }],
        },
      ],
    } as Uni.Node,
    type: 'text',
    expected: ['a', 'b'],
  }));

  it('a type with no matches visits nothing', testVisit({
    tree: { type: 'root', children: [{ type: 'text', value: 'a' }] } as Uni.Node,
    type: 'wikilink',
    expected: [],
  }));

});
