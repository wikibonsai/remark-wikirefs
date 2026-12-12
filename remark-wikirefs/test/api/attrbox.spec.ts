import assert from 'node:assert/strict';
import { Processor, unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import remarkStringify from 'remark-stringify';

import { makeMockOptsForRenderOnly } from '@wikibonsai/wikirefs-spec';

import { remarkWikiAttrs, remarkWikiRefs } from '../../src';


// once the attrbox holds every wikiattr, the in-place `attrbox-data` nodes leave the tree:
// left in, the html step renders each one as an empty <div>.

const mkdn: string = 'prose\n'
                   + ':attrtype::[[fname-a]]\n'
                   + 'more\n';

describe('remark-wikirefs: attrbox-data nodes', () => {

  const testRenderOn = (plugin: any) => (): void => {
    const processor: Processor = unified().use(remarkParse)
      .use(plugin, makeMockOptsForRenderOnly())
      .use(remarkRehype).use(rehypeStringify);
    const html: string = String(processor.processSync(mkdn));
    assert.ok(html.startsWith('<aside class="attrbox">'), html);
    assert.ok(!html.includes('<div></div>'), html);
  };

  const testRenderOff = (plugin: any) => (): void => {
    const opts: any = { ...makeMockOptsForRenderOnly(), attrs: { render: false } };
    const processor: Processor = unified().use(remarkParse)
      .use(plugin, opts).use(remarkStringify);
    assert.ok(String(processor.processSync(mkdn)).includes(':attrtype::[[fname-a]]'));
  };

  it(
    'remarkWikiRefs; render on; the attrbox replaces the in-place data nodes',
    testRenderOn(remarkWikiRefs),
  );

  it(
    'remarkWikiRefs; render off; data nodes stay in place for the markdown round trip',
    testRenderOff(remarkWikiRefs),
  );

  it(
    'remarkWikiAttrs; render on; the attrbox replaces the in-place data nodes',
    testRenderOn(remarkWikiAttrs),
  );

  it(
    'remarkWikiAttrs; render off; data nodes stay in place for the markdown round trip',
    testRenderOff(remarkWikiAttrs),
  );

});
