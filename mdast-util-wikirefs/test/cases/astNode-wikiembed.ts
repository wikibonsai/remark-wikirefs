import type { WikiEmbedNode } from '../../src/util/types.js';


// the wikiembed node IS the block element now:
//   note (markdown) embed  -> <article class="embed-wrapper"> (children = title/link/content divs)
//   media embed            -> <figure class="embed-media" src alt> (child = media element)
// `midText: false` = standalone (whole-line) embed; a mid-text embed carries
// `midText: true` and is hoisted to a block sibling by the remark tree-transformer.

// mkdn

export const embedMarkDownNodeSingle: WikiEmbedNode = {
  type: 'wikiembed',
  data: {
    item: {
      doctype: '',
      filename: 'embed-doc',
      header: undefined,
      // no 'media': note-embed (markdown is not a media kind)
      htmlHref: '/tests/fixtures/embed-doc',
    },
    midText: false,
    hName: 'article',
    hProperties: {
      className: ['embed-wrapper'],
    },
  },
  children: [
    {
      type: 'embed-mkdn-title',
      data: {
        hName: 'div',
        hProperties: {
          className: ['embed-title']
        }
      },
      children: [{
        type: 'a',
        data: {
          hName: 'a',
          hProperties: {
            className: ['wiki', 'embed'],
            href: '/tests/fixtures/embed-doc',
            dataHref: '/tests/fixtures/embed-doc',
          }
        },
        children: [{
          type: 'text',
          value: 'embedded document',
        }]
      }],
    },
    {
      type: 'embed-mkdn-link',
      data: {
        hName: 'div',
        hProperties: {
          className: ['embed-link']
        }
      },
      children: [{
        type: 'a',
        data: {
          hName: 'a',
          hProperties: {
            className: ['embed-link-icon'],
            href: '/tests/fixtures/embed-doc',
            dataHref: '/tests/fixtures/embed-doc',
          }
        },
        children: [{
          type: 'i',
          data: {
            hName: 'i',
            hProperties: {
              className: ['link-icon'],
            }
          }
        }],
      }],
    },
    {
      type: 'embed-mkdn-content',
      data: {
        hName: 'div',
        hProperties: {
          className: ['embed-content']
        }
      },
      children: [{
        type: 'root',
        position: {
          start: { column: 1, line: 1, offset: 0 },
          end: { column: 22, line: 1, offset: 21 },
        },
        children: [{
          type: 'paragraph',
          position: {
            start: { column: 1, line: 1, offset: 0 },
            end: { column: 22, line: 1, offset: 21 },
          },
          children: [{
            type: 'text',
            value: 'Here is some content.',
            position: {
              start: { column: 1, line: 1, offset: 0 },
              end: { column: 22, line: 1, offset: 21 },
            },
          }]
        }],
      }],
    },
  ],
};

export const embedInvalidMarkDownNodeSingle: WikiEmbedNode = {
  type: 'wikiembed',
  data: {
    item: {
      doctype: '',
      filename: 'invalid.abc',
      header: undefined,
      // no 'media': unsupported extensions fall back to the note-embed rendering
      htmlHref: '/tests/fixtures/invalid.abc',
    },
    midText: false,
    hName: 'article',
    hProperties: {
      className: ['embed-wrapper'],
    },
  },
  children: [
    {
      type: 'embed-mkdn-title',
      data: {
        hName: 'div',
        hProperties: {
          className: ['embed-title']
        }
      },
      children: [{
        type: 'a',
        data: {
          hName: 'a',
          hProperties: {
            className: ['wiki', 'embed'],
            href: '/tests/fixtures/invalid.abc',
            dataHref: '/tests/fixtures/invalid.abc',
          }
        },
        children: [{
          type: 'text',
          value: 'invalid.abc',
        }]
      }],
    },
    {
      type: 'embed-mkdn-link',
      data: {
        hName: 'div',
        hProperties: {
          className: ['embed-link']
        }
      },
      children: [{
        type: 'a',
        data: {
          hName: 'a',
          hProperties: {
            className: ['embed-link-icon'],
            href: '/tests/fixtures/invalid.abc',
            dataHref: '/tests/fixtures/invalid.abc',
          }
        },
        children: [{
          type: 'i',
          data: {
            hName: 'i',
            hProperties: {
              className: ['link-icon'],
            }
          },
        }],
      }],
    },
    {
      type: 'embed-mkdn-content',
      data: {
        hName: 'div',
        hProperties: {
          className: ['embed-content']
        }
      },
      children: [{
        type: 'text',
        value: 'Error: Content not found for \'invalid.abc\'',
      }],
    },
  ],
};

// media

export const embedMediaAudioNodeSingle: WikiEmbedNode = {
  type: 'wikiembed',
  data: {
    item: {
      doctype: '',
      filename: 'audio.mp3',
      header: undefined,
      media: 'audio',
      htmlHref: '/tests/fixtures/audio.mp3',
    },
    midText: false,
    hName: 'figure',
    hProperties: {
      className: ['embed-media'],
      src: 'audio.mp3',
      alt: 'audio.mp3',
    },
  },
  children: [{
    type: 'embed-media-audio',
    data: {
      hName: 'audio',
      hProperties: {
        className: ['embed-audio'],
        controls: true,
        type: 'audio/mp3',
        src: '/tests/fixtures/audio.mp3',
      }
    }
  }],
};

export const embedMediaImageNodeSingle: WikiEmbedNode = {
  type: 'wikiembed',
  data: {
    item: {
      doctype: '',
      filename: 'image.png',
      header: undefined,
      media: 'image',
      htmlHref: '/tests/fixtures/image.png',
    },
    midText: false,
    hName: 'figure',
    hProperties: {
      className: ['embed-media'],
      src: 'image.png',
      alt: 'image.png',
    },
  },
  children: [{
    type: 'embed-media-image',
    data: {
      hName: 'img',
      hProperties: {
        className: ['embed-image'],
        alt: 'image.png',
        src: '/tests/fixtures/image.png',
      }
    }
  }],
};

export const embedMediaVideoNodeSingle: WikiEmbedNode = {
  type: 'wikiembed',
  data: {
    item: {
      doctype: '',
      filename: 'video.mp4',
      header: undefined,
      media: 'video',
      htmlHref: '/tests/fixtures/video.mp4',
    },
    midText: false,
    hName: 'figure',
    hProperties: {
      className: ['embed-media'],
      src: 'video.mp4',
      alt: 'video.mp4',
    },
  },
  children: [{
    type: 'embed-media-video',
    data: {
      hName: 'video',
      hProperties: {
        className: ['embed-video'],
        controls: true,
        type: 'video/mp4',
        src: '/tests/fixtures/video.mp4',
      }
    }
  }],
};

// markdown; single; with header (section-only content)
export const embedMarkDownNodeSingleWithHeader: WikiEmbedNode = {
  type: 'wikiembed',
  data: {
    item: {
      doctype: '',
      filename: 'embed-doc-w-header',
      header: 'header-text',
      // no 'media': note-embed (markdown is not a media kind)
      htmlHref: '/tests/fixtures/embed-doc-w-header#header-text',
    },
    midText: false,
    hName: 'article',
    hProperties: {
      className: ['embed-wrapper'],
    },
  },
  children: [
    {
      type: 'embed-mkdn-title',
      data: {
        hName: 'div',
        hProperties: {
          className: ['embed-title']
        }
      },
      children: [{
        type: 'a',
        data: {
          hName: 'a',
          hProperties: {
            className: ['wiki', 'embed'],
            href: '/tests/fixtures/embed-doc-w-header#header-text',
            dataHref: '/tests/fixtures/embed-doc-w-header#header-text',
          }
        },
        children: [{
          type: 'text',
          value: 'embedded document with header text',
        }]
      }],
    },
    {
      type: 'embed-mkdn-link',
      data: {
        hName: 'div',
        hProperties: {
          className: ['embed-link']
        }
      },
      children: [{
        type: 'a',
        data: {
          hName: 'a',
          hProperties: {
            className: ['embed-link-icon'],
            href: '/tests/fixtures/embed-doc-w-header#header-text',
            dataHref: '/tests/fixtures/embed-doc-w-header#header-text',
          }
        },
        children: [{
          type: 'i',
          data: {
            hName: 'i',
            hProperties: {
              className: ['link-icon'],
            }
          }
        }],
      }],
    },
    {
      type: 'embed-mkdn-content',
      data: {
        hName: 'div',
        hProperties: {
          className: ['embed-content']
        }
      },
      children: [{
        type: 'root',
        position: {
          start: { column: 1, line: 1, offset: 0 },
          end: { column: 16, line: 1, offset: 15 },
        },
        children: [{
          type: 'paragraph',
          position: {
            start: { column: 1, line: 1, offset: 0 },
            end: { column: 16, line: 1, offset: 15 },
          },
          children: [{
            type: 'text',
            value: 'Header content.',
            position: {
              start: { column: 1, line: 1, offset: 0 },
              end: { column: 16, line: 1, offset: 15 },
            },
          }]
        }],
      }],
    },
  ],
};

export const embedNode = {
  mkdn: embedMarkDownNodeSingle,
  mkdnHeader: embedMarkDownNodeSingleWithHeader,
  invalid: embedInvalidMarkDownNodeSingle,
  audio: embedMediaAudioNodeSingle,
  image: embedMediaImageNodeSingle,
  video: embedMediaVideoNodeSingle,
};
