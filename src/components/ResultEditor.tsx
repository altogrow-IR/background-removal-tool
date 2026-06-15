import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { PreviewBackground, ResultImageState } from '../types';

type EditMode = 'restore' | 'erase';

type ResultEditorProps = {
  previewBackground: PreviewBackground;
  result: ResultImageState;
  sourceFile: File;
  onChange: (blob: Blob) => void;
};

export function ResultEditor({
  previewBackground,
  result,
  sourceFile,
  onChange,
}: ResultEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceImageRef = useRef<HTMLImageElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [brushSize, setBrushSize] = useState(42);
  const [mode, setMode] = useState<EditMode>('restore');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    const sourceUrl = URL.createObjectURL(sourceFile);
    const resultUrl = URL.createObjectURL(result.blob);

    async function loadImages() {
      setIsReady(false);
      const [sourceImage, resultImage] = await Promise.all([
        loadImage(sourceUrl),
        loadImage(resultUrl),
      ]);

      if (isCancelled) {
        return;
      }

      const canvas = canvasRef.current;
      const context = canvas?.getContext('2d');
      if (!canvas || !context) {
        return;
      }

      canvas.width = resultImage.naturalWidth;
      canvas.height = resultImage.naturalHeight;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(resultImage, 0, 0, canvas.width, canvas.height);
      sourceImageRef.current = sourceImage;
      setIsReady(true);
    }

    loadImages().catch(() => {
      if (!isCancelled) {
        setIsReady(false);
      }
    });

    return () => {
      isCancelled = true;
      URL.revokeObjectURL(sourceUrl);
      URL.revokeObjectURL(resultUrl);
    };
  }, [result.blob, sourceFile]);

  const drawAt = (x: number, y: number) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    const sourceImage = sourceImageRef.current;
    if (!canvas || !context || !sourceImage) {
      return;
    }

    context.save();
    context.beginPath();
    context.arc(x, y, brushSize / 2, 0, Math.PI * 2);
    context.closePath();

    if (mode === 'restore') {
      context.clip();
      context.globalCompositeOperation = 'source-over';
      context.drawImage(sourceImage, 0, 0, canvas.width, canvas.height);
    } else {
      context.globalCompositeOperation = 'destination-out';
      context.fill();
    }

    context.restore();
  };

  const drawLine = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(distance / Math.max(brushSize / 3, 4)));

    for (let index = 0; index <= steps; index += 1) {
      const ratio = index / steps;
      drawAt(from.x + (to.x - from.x) * ratio, from.y + (to.y - from.y) * ratio);
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!isReady) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    const point = getCanvasPoint(event);
    isDrawingRef.current = true;
    lastPointRef.current = point;
    drawAt(point.x, point.y);
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current) {
      return;
    }

    const point = getCanvasPoint(event);
    drawLine(lastPointRef.current, point);
    lastPointRef.current = point;
  };

  const finishDrawing = () => {
    if (!isDrawingRef.current) {
      return;
    }

    isDrawingRef.current = false;
    lastPointRef.current = null;
    exportCanvas(canvasRef.current, onChange);
  };

  return (
    <section className="editorPanel" aria-label="処理後画像の補正">
      <div className="editorHeader">
        <div>
          <h2>消えた部分を戻す</h2>
          <p>白い剣や飾りが消えた場合は、元画像から必要な部分だけ塗って戻せます。</p>
        </div>
        <div className="editorModeButtons" aria-label="補正モード">
          <button
            className={mode === 'restore' ? 'isSelected' : ''}
            type="button"
            onClick={() => setMode('restore')}
          >
            戻す
          </button>
          <button
            className={mode === 'erase' ? 'isSelected' : ''}
            type="button"
            onClick={() => setMode('erase')}
          >
            消す
          </button>
        </div>
      </div>

      <label className="brushControl">
        <span>ブラシサイズ</span>
        <input
          max="120"
          min="8"
          type="range"
          value={brushSize}
          onChange={(event) => setBrushSize(Number(event.target.value))}
        />
        <strong>{brushSize}px</strong>
      </label>

      <div className={`editorCanvasWrap preview-${previewBackground}`}>
        <canvas
          ref={canvasRef}
          onPointerCancel={finishDrawing}
          onPointerDown={handlePointerDown}
          onPointerLeave={finishDrawing}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrawing}
        />
        {!isReady ? <span className="editorLoading">補正キャンバスを準備中...</span> : null}
      </div>
    </section>
  );
}

function getCanvasPoint(event: PointerEvent<HTMLCanvasElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  const scaleX = event.currentTarget.width / rect.width;
  const scaleY = event.currentTarget.height / rect.height;

  return {
    x: clamp((event.clientX - rect.left) * scaleX, 0, event.currentTarget.width),
    y: clamp((event.clientY - rect.top) * scaleY, 0, event.currentTarget.height),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('画像の読み込みに失敗しました。'));
    image.src = url;
  });
}

function exportCanvas(
  canvas: HTMLCanvasElement | null,
  onChange: (blob: Blob) => void,
) {
  if (!canvas) {
    return;
  }

  canvas.toBlob((blob) => {
    if (blob) {
      onChange(blob);
    }
  }, 'image/png');
}
