const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;

const MAX_PROCESS_SIDE = 2400;

export type PreparedImage = {
  file: File;
  width: number;
  height: number;
  warning?: string;
};

export function isAcceptedImage(file: File): boolean {
  return ACCEPTED_TYPES.includes(file.type as (typeof ACCEPTED_TYPES)[number]);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export async function readImageSize(image: Blob): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(image);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}

export async function prepareImageForProcessing(file: File): Promise<PreparedImage> {
  const { width, height } = await readImageSize(file);
  const longestSide = Math.max(width, height);

  if (longestSide <= MAX_PROCESS_SIDE) {
    return { file, width, height };
  }

  const scale = MAX_PROCESS_SIDE / longestSide;
  const nextWidth = Math.round(width * scale);
  const nextHeight = Math.round(height * scale);
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = nextWidth;
  canvas.height = nextHeight;

  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('画像の縮小処理を開始できませんでした。');
  }

  context.drawImage(bitmap, 0, 0, nextWidth, nextHeight);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((nextBlob) => {
      if (nextBlob) {
        resolve(nextBlob);
      } else {
        reject(new Error('画像の縮小に失敗しました。'));
      }
    }, 'image/png');
  });

  const resizedFile = new File([blob], renameAsPng(file.name), {
    type: 'image/png',
    lastModified: Date.now(),
  });

  return {
    file: resizedFile,
    width: nextWidth,
    height: nextHeight,
    warning: `大きい画像だったため、処理安定のため ${width}x${height} から ${nextWidth}x${nextHeight} に縮小しました。`,
  };
}

export function createDownloadName(fileName: string): string {
  const baseName = fileName.replace(/\.[^.]+$/, '');
  return `${baseName || 'background-removed'}-transparent.png`;
}

function renameAsPng(fileName: string): string {
  const baseName = fileName.replace(/\.[^.]+$/, '');
  return `${baseName || 'image'}-resized.png`;
}
