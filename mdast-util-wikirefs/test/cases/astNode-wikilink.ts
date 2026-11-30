import type { WikiLinkNode } from '../../src/util/types.js';


export function validNode(linktype: string = ''): WikiLinkNode {
  return {
    type: 'wikilink',
    children: [{
      type: 'text',
      value: 'title a',
    }],
    data: {
      item: {
        doctype: '',
        filename: 'fname-a',
        header: undefined,
        linktype: linktype,
        label: '',
        htmlHref: '/tests/fixtures/fname-a',
        htmlText: 'title a',
      },
      hName: 'a',
      hProperties: {
        className: (linktype === '')
                 ? ['wiki', 'link']
                 : ['wiki', 'link', 'type', 'reftype__' + linktype.trim().toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '')],
        dataHref: '/tests/fixtures/fname-a',
        href: '/tests/fixtures/fname-a',
      },
    },
  };
}

export function invalidNode(linktype: string = ''): WikiLinkNode {
  return {
    type: 'wikilink',
    children: [{
      type: 'text',
      value: (linktype === '') ? '[[no-html-href]]' : ':linktype::[[no-html-href]]',
    }],
    data: {
      item: {
        doctype: '',
        filename: 'no-html-href',
        header: undefined,
        linktype: linktype,
        label: '',
        htmlHref: '',
        htmlText: (linktype === '') ? '[[no-html-href]]' : ':linktype::[[no-html-href]]',
      },
      hName: 'a',
      hProperties: {
        className: ['wiki', 'link', 'invalid'],
      },
    },
  };
}


export function labelNode(linktype: string = ''): WikiLinkNode {
  return {
    type: 'wikilink',
    children: [{
      type: 'text',
      value: 'a label',
    }],
    data: {
      item: {
        doctype: '',
        filename: 'fname-a',
        header: undefined,
        linktype: linktype,
        label: 'a label',
        htmlHref: '/tests/fixtures/fname-a',
        htmlText: 'a label',
      },
      hName: 'a',
      hProperties: {
        className: (linktype === '')
                 ? ['wiki', 'link']
                 : ['wiki', 'link', 'type', 'reftype__' + linktype.trim().toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '')],
        dataHref: '/tests/fixtures/fname-a',
        href: '/tests/fixtures/fname-a',
      },
    },
  };
}

export function headerNode(linktype: string = '', headerVal: string = 'header'): WikiLinkNode {
  const slug = 'header'; // slugify(headerVal) for 'header' -> 'header'
  const href = '/tests/fixtures/fname-a#' + slug;
  return {
    type: 'wikilink',
    children: [{
      type: 'text',
      value: 'title a',
    }],
    data: {
      item: {
        doctype: '',
        filename: 'fname-a',
        header: headerVal,
        linktype: linktype,
        label: '',
        htmlHref: href,
        htmlText: 'title a',
      },
      hName: 'a',
      hProperties: {
        className: (linktype === '')
                 ? ['wiki', 'link']
                 : ['wiki', 'link', 'type', 'reftype__' + linktype.trim().toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '')],
        dataHref: href,
        href,
      },
    },
  };
}

export const linkUntypedNode = {
  valid: validNode(),
  invalid: invalidNode(),
  label: labelNode(),
  header: headerNode(),
};

export const linkTypedNode = {
  valid: validNode('linktype'),
  invalid: invalidNode('linktype'),
  label: labelNode('linktype'),
  header: headerNode('linktype'),
};
