import type { TestFileData } from 'wikirefs-spec';
import { fileDataMap } from 'wikirefs-spec';

import type { WikiRefsOptions } from 'micromark-extension-wikirefs';

// mockOpts

export function makeMockOptsForRenderOnly (): Partial<WikiRefsOptions> {
  return {
    resolveHtmlText: (filename: string): (string | undefined) => {
      const fileItem: any = fileDataMap.find((fileData: TestFileData) => fileData.filename === filename);
      return fileItem?.title?.toLowerCase();
    },
    resolveHtmlHref: (filename: string): (string | undefined) => {
      const fileItem: any = fileDataMap.find((fileData: TestFileData) => fileData.filename === filename);
      return fileItem?.href;
    },
  };
}
