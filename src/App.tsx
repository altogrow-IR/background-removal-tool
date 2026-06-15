import { useEffect, useMemo, useRef, useState } from 'react';
import { removeBackground } from '@imgly/background-removal';
import { BackgroundSelector } from './components/BackgroundSelector';
import { DownloadPanel } from './components/DownloadPanel';
import { DropZone } from './components/DropZone';
import { ImageComparison } from './components/ImageComparison';
import { ResultEditor } from './components/ResultEditor';
import { StatusMessage } from './components/StatusMessage';
import type {
  ImageFileState,
  PreviewBackground,
  ProcessStatus,
  ResultImageState,
} from './types';
import {
  createDownloadName,
  formatBytes,
  isAcceptedImage,
  prepareImageForProcessing,
  readImageSize,
} from './utils/image';
import { downloadBlob, resizePngBlob, validateDownloadSize } from './utils/download';

function App() {
  const [original, setOriginal] = useState<ImageFileState | null>(null);
  const [preparedFile, setPreparedFile] = useState<File | null>(null);
  const [result, setResult] = useState<ResultImageState | null>(null);
  const [status, setStatus] = useState<ProcessStatus>('idle');
  const [previewBackground, setPreviewBackground] = useState<PreviewBackground>('checker');
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadWidth, setDownloadWidth] = useState('');
  const [downloadHeight, setDownloadHeight] = useState('');
  const originalRef = useRef<ImageFileState | null>(null);
  const resultRef = useRef<ResultImageState | null>(null);

  const isProcessing = status === 'processing';
  const isDownloadReady = Boolean(result) && !isProcessing;
  const canProcess = Boolean(preparedFile) && !isProcessing;
  const downloadName = useMemo(
    () => (original ? createDownloadName(original.file.name) : 'background-removed.png'),
    [original],
  );

  useEffect(() => {
    originalRef.current = original;
  }, [original]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    return () => {
      if (originalRef.current) {
        URL.revokeObjectURL(originalRef.current.previewUrl);
      }
      if (resultRef.current) {
        URL.revokeObjectURL(resultRef.current.previewUrl);
      }
    };
  }, []);

  const clearResult = () => {
    setResult((current) => {
      if (current) {
        URL.revokeObjectURL(current.previewUrl);
      }
      return null;
    });
    setDownloadWidth('');
    setDownloadHeight('');
  };

  const handleFileSelect = async (file: File) => {
    setError(null);
    setWarning(null);
    clearResult();

    if (!isAcceptedImage(file)) {
      setStatus('error');
      setPreparedFile(null);
      setError('対応形式は png / jpg / jpeg / webp です。別の画像を選んでください。');
      return;
    }

    try {
      const previewSize = await readImageSize(file);
      const previewUrl = URL.createObjectURL(file);

      setOriginal((current) => {
        if (current) {
          URL.revokeObjectURL(current.previewUrl);
        }
        return {
          file,
          previewUrl,
          width: previewSize.width,
          height: previewSize.height,
        };
      });

      const prepared = await prepareImageForProcessing(file);
      setPreparedFile(prepared.file);
      setWarning(
        prepared.warning ??
          `${file.name} (${formatBytes(file.size)}) を読み込みました。準備ができたら魔法をかけてください。`,
      );
      setStatus('ready');
    } catch (unknownError) {
      setStatus('error');
      setPreparedFile(null);
      setError(toErrorMessage(unknownError, '画像の読み込みに失敗しました。'));
    }
  };

  const handleRemoveBackground = async () => {
    if (!preparedFile) {
      setError('先に画像を選択してください。');
      setStatus('error');
      return;
    }

    setStatus('processing');
    setError(null);

    try {
      const blob = await removeBackground(preparedFile);
      const resultSize = await readImageSize(blob);
      const previewUrl = URL.createObjectURL(blob);
      setResult((current) => {
        if (current) {
          URL.revokeObjectURL(current.previewUrl);
        }
        return {
          blob,
          previewUrl,
          width: resultSize.width,
          height: resultSize.height,
        };
      });
      setDownloadWidth(String(resultSize.width));
      setDownloadHeight(String(resultSize.height));
      setWarning(null);
      setStatus('done');
    } catch (unknownError) {
      clearResult();
      setStatus('error');
      setError(
        toErrorMessage(
          unknownError,
          '背景透過に失敗しました。画像サイズを小さくするか、別の画像で試してください。',
        ),
      );
    }
  };

  const handleResultEdit = async (blob: Blob) => {
    const resultSize = await readImageSize(blob);
    const previewUrl = URL.createObjectURL(blob);
    setResult((current) => {
      if (current) {
        URL.revokeObjectURL(current.previewUrl);
      }
      return {
        blob,
        previewUrl,
        width: resultSize.width,
        height: resultSize.height,
      };
    });
  };

  const handleDownload = async () => {
    if (!result) {
      setError('先に背景透過を完了してください。');
      setStatus('error');
      return;
    }

    const width = Number(downloadWidth);
    const height = Number(downloadHeight);
    const validationError = validateDownloadSize(width, height);
    if (validationError) {
      setError(validationError);
      setStatus('error');
      return;
    }

    try {
      setError(null);
      const resizedBlob = await resizePngBlob(result.blob, { width, height });
      downloadBlob(resizedBlob, downloadName);
      setStatus('done');
    } catch (unknownError) {
      setStatus('error');
      setError(toErrorMessage(unknownError, 'PNGのダウンロードに失敗しました。'));
    }
  };

  const resetDownloadSize = () => {
    if (!result) {
      return;
    }

    setDownloadWidth(String(result.width));
    setDownloadHeight(String(result.height));
    setError(null);
  };

  const handleReset = () => {
    const shouldReset = window.confirm('処理後画像を削除してリセットしますか？');
    if (!shouldReset) {
      return;
    }

    setOriginal((current) => {
      if (current) {
        URL.revokeObjectURL(current.previewUrl);
      }
      return null;
    });
    clearResult();
    setPreparedFile(null);
    setStatus('idle');
    setWarning(null);
    setError(null);
  };

  return (
    <main className="appShell">
      <section className="hero">
        <div>
          <p className="eyebrow">配信素材・サムネ作成に</p>
          <h1>背景透過ツール</h1>
          <p className="lead">
            画像はサーバーへ送らず、ブラウザ内だけで背景を消します。
          </p>
        </div>
        <div className="heroBadge" aria-hidden="true">
          magic
        </div>
      </section>

      <section className="toolPanel">
        <DropZone disabled={isProcessing} onFileSelect={handleFileSelect} />

        <div className="actionBar">
          <button
            className="primaryButton"
            disabled={!canProcess}
            type="button"
            onClick={handleRemoveBackground}
          >
            背景を消す魔法をかける
          </button>
          <button
            className="resetButton"
            disabled={!original && !result}
            type="button"
            onClick={handleReset}
          >
            削除・リセット
          </button>
        </div>

        <StatusMessage error={error} isProcessing={isProcessing} warning={warning} />

        <div className="selectorRow">
          <span>透過確認背景</span>
          <BackgroundSelector value={previewBackground} onChange={setPreviewBackground} />
        </div>

        <ImageComparison
          original={original}
          previewBackground={previewBackground}
          result={result}
        />

        <DownloadPanel
          disabled={!isDownloadReady}
          height={downloadHeight}
          originalHeight={result?.height}
          originalWidth={result?.width}
          result={result}
          width={downloadWidth}
          onDownload={handleDownload}
          onHeightChange={setDownloadHeight}
          onResetSize={resetDownloadSize}
          onWidthChange={setDownloadWidth}
        />

        {preparedFile && result ? (
          <ResultEditor
            previewBackground={previewBackground}
            result={result}
            sourceFile={preparedFile}
            onChange={handleResultEdit}
          />
        ) : null}
      </section>
    </main>
  );
}

function toErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return `${fallback} (${error.message})`;
  }

  return fallback;
}

export default App;
