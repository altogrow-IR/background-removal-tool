export type PreviewBackground = 'checker' | 'white' | 'black' | 'bright';

export type ProcessStatus = 'idle' | 'ready' | 'processing' | 'done' | 'error';

export type ImageFileState = {
  file: File;
  previewUrl: string;
  width: number;
  height: number;
};

export type ResultImageState = {
  blob: Blob;
  width: number;
  height: number;
  previewUrl: string;
};
