import { linkUntypedNode } from './astNode-wikilink.js';
import { TestCaseMdast } from '../types.js';


export const mdastWikiLinkUntypedCases: TestCaseMdast[] = [
  {
    descr: 'wikilink; untyped; base',
    mkdn: '[[fname-a]].',
    node: linkUntypedNode['valid'],
  },
  {
    descr: 'wikilink; untyped; invalid',
    mkdn: '[[no-html-href]].',
    node: linkUntypedNode['invalid'],
  },
  {
    descr: 'wikilink; untyped; labelled',
    mkdn: '[[fname-a|a label]].',
    node: linkUntypedNode['label'],
  },
  {
    descr: 'wikilink; untyped; header',
    mkdn: '[[fname-a#header]].',
    node: linkUntypedNode['header'],
  },
];
