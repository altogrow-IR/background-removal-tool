import type { ImageFileState, PreviewBackground, ResultImageState } from '../types';

type ImageComparisonProps = {
  original: ImageFileState | null;
  result: ResultImageState | null;
  previewBackground: PreviewBackground;
};

export function ImageComparison({
  original,
  result,
  previewBackground,
}: ImageComparisonProps) {
  return (
    <section className="comparison" aria-label="画像比較">
      <PreviewPanel
        alt="処理前画像"
        imageUrl={original?.previewUrl}
        meta={original ? `${original.width}x${original.height}` : undefined}
        title="処理前"
      />
      <PreviewPanel
        alt="処理後画像"
        background={previewBackground}
        imageUrl={result?.previewUrl}
        title={result ? '透過完了！' : '処理後'}
      />
    </section>
  );
}

type PreviewPanelProps = {
  alt: string;
  background?: PreviewBackground;
  imageUrl?: string;
  meta?: string;
  title: string;
};

function PreviewPanel({ alt, background, imageUrl, meta, title }: PreviewPanelProps) {
  return (
    <article className="previewPanel">
      <div className="previewHeader">
        <h2>{title}</h2>
        {meta ? <span>{meta}</span> : null}
      </div>
      <div className={`previewCanvas ${background ? `preview-${background}` : ''}`}>
        {imageUrl ? (
          <img alt={alt} src={imageUrl} />
        ) : (
          <p>ここに画像プレビューが表示されます</p>
        )}
      </div>
    </article>
  );
}
