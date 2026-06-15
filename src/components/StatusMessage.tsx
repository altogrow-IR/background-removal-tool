type StatusMessageProps = {
  error: string | null;
  warning: string | null;
  isProcessing: boolean;
};

export function StatusMessage({ error, warning, isProcessing }: StatusMessageProps) {
  if (isProcessing) {
    return (
      <div className="statusMessage statusLoading" role="status">
        <span className="spinner" aria-hidden="true" />
        背景を消す魔法をかけています...
      </div>
    );
  }

  if (error) {
    return (
      <div className="statusMessage statusError" role="alert">
        {error}
      </div>
    );
  }

  if (warning) {
    return (
      <div className="statusMessage statusWarning" role="status">
        {warning}
      </div>
    );
  }

  return null;
}
