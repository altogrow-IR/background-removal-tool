import type { DragEvent } from 'react';

type DropZoneProps = {
  disabled: boolean;
  onFileSelect: (file: File) => void;
};

export function DropZone({ disabled, onFileSelect }: DropZoneProps) {
  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();

    const [file] = Array.from(event.dataTransfer.files);
    if (file) {
      onFileSelect(file);
    }
  };

  return (
    <label
      className={`dropZone${disabled ? ' isDisabled' : ''}`}
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            onFileSelect(file);
          }
          event.currentTarget.value = '';
        }}
      />
      <span className="dropIcon">+ </span>
      <span className="dropTitle">画像をここに置く</span>
      <span className="dropText">またはタップして png / jpg / jpeg / webp を選択</span>
    </label>
  );
}
