import type { ChangeEvent } from 'react';
import type { ResultImageState } from '../types';

type DownloadPanelProps = {
  disabled: boolean;
  height: string;
  originalHeight?: number;
  originalWidth?: number;
  result: ResultImageState | null;
  width: string;
  onDownload: () => void;
  onHeightChange: (value: string) => void;
  onResetSize: () => void;
  onWidthChange: (value: string) => void;
};

export function DownloadPanel({
  disabled,
  height,
  originalHeight,
  originalWidth,
  result,
  width,
  onDownload,
  onHeightChange,
  onResetSize,
  onWidthChange,
}: DownloadPanelProps) {
  return (
    <section className="downloadPanel" aria-label="PNGダウンロード設定">
      <div className="downloadPanelHeader">
        <div>
          <h2>ダウンロードサイズ</h2>
          <p>
            処理後PNGを書き出す幅・高さをpxで指定できます。
            {result ? ` 現在の元サイズは ${result.width}x${result.height}px です。` : ''}
          </p>
        </div>
        <button
          className="smallButton"
          disabled={!result || !originalWidth || !originalHeight}
          type="button"
          onClick={onResetSize}
        >
          元サイズ
        </button>
      </div>

      <div className="downloadSizeGrid">
        <NumberInput
          label="横幅"
          value={width}
          onChange={onWidthChange}
        />
        <NumberInput
          label="縦幅"
          value={height}
          onChange={onHeightChange}
        />
        <button
          className="downloadButton"
          disabled={disabled}
          type="button"
          onClick={onDownload}
        >
          指定サイズでPNGをダウンロード
        </button>
      </div>
    </section>
  );
}

type NumberInputProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

function NumberInput({ label, value, onChange }: NumberInputProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
  };

  return (
    <label className="downloadInput">
      <span>{label}</span>
      <input
        inputMode="numeric"
        min="1"
        max="8000"
        pattern="[0-9]*"
        type="number"
        value={value}
        onChange={handleChange}
      />
      <small>px</small>
    </label>
  );
}
