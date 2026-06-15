export type ResizeSize = {
  width: number;
  height: number;
};

const MIN_DOWNLOAD_SIZE = 1;
const MAX_DOWNLOAD_SIZE = 8000;

export function validateDownloadSize(width: number, height: number): string | null {
  if (!Number.isInteger(width) || !Number.isInteger(height)) {
    return '幅と高さは整数で入力してください。';
  }

  if (width < MIN_DOWNLOAD_SIZE || height < MIN_DOWNLOAD_SIZE) {
    return '幅と高さは1px以上で入力してください。';
  }

  if (width > MAX_DOWNLOAD_SIZE || height > MAX_DOWNLOAD_SIZE) {
    return `幅と高さは${MAX_DOWNLOAD_SIZE}px以下にしてください。`;
  }

  return null;
}

export async function resizePngBlob(blob: Blob, size: ResizeSize): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;

  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('PNGの書き出し準備に失敗しました。');
  }

  context.clearRect(0, 0, size.width, size.height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob((resizedBlob) => {
      if (resizedBlob) {
        resolve(resizedBlob);
      } else {
        reject(new Error('PNGの生成に失敗しました。'));
      }
    }, 'image/png');
  });
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
