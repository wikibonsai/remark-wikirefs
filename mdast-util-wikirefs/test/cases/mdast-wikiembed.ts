import { embedNode } from './astNode-wikiembed.js';

import { TestCaseMdast } from '../types.js';


export const mdastWikiEmbedCases: TestCaseMdast[] = [
  // markdown
  // single
  {
    descr: 'wikiembed; markdown; single',
    mkdn: '![[embed-doc]]',
    node: embedNode['mkdn'],
    opts: {},
  },
  {
    descr: 'wikiembed; markdown; single; invalid',
    mkdn: '![[invalid.abc]]',
    node: embedNode['invalid'],
    opts: {},
  },
  {
    descr: 'wikiembed; markdown; single; header',
    mkdn: '![[embed-doc-w-header#header-text]]',
    node: embedNode['mkdnHeader'],
    opts: {},
  },
  // media
  // audio
  {
    descr: 'wikiembed; audio; single',
    mkdn: '![[audio.mp3]]',
    node: embedNode['audio'],
    opts: {},
  },
  // image
  {
    descr: 'wikiembed; image; single',
    mkdn: '![[image.png]]',
    node: embedNode['image'],
    opts: {},
  },
  // video
  {
    descr: 'wikiembed; video; single',
    mkdn: '![[video.mp4]]',
    node: embedNode['video'],
    opts: {},
  },
];
