import type { PreviewBackground } from '../types';

const OPTIONS: Array<{ value: PreviewBackground; label: string }> = [
  { value: 'checker', label: '透明チェック柄' },
  { value: 'white', label: '白' },
  { value: 'black', label: '黒' },
  { value: 'bright', label: '明るい色' },
];

type BackgroundSelectorProps = {
  value: PreviewBackground;
  onChange: (value: PreviewBackground) => void;
};

export function BackgroundSelector({ value, onChange }: BackgroundSelectorProps) {
  return (
    <div className="backgroundSelector" aria-label="透過確認用の背景色">
      {OPTIONS.map((option) => (
        <button
          className={option.value === value ? 'isSelected' : ''}
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
