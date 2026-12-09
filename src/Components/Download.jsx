import { useEffect, useState } from 'react';

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 1) return 'Unknown size';

  const units = ['B', 'KB', 'MB', 'GB'];
  const unitIndex = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / (1024 ** unitIndex);

  return `${value >= 10 || unitIndex === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[unitIndex]}`;
}

function Download({ images = [] }) {
  const image = images[0] || null;
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!image) {
      setPreviewUrl('');
      setError('');
      return undefined;
    }

    if (!(image.blob instanceof Blob)) {
      setPreviewUrl('');
      setError('This image is not available to download.');
      return undefined;
    }

    const url = URL.createObjectURL(image.blob);
    setPreviewUrl(url);
    setError('');

    return () => URL.revokeObjectURL(url);
  }, [image]);

  function handleDownload() {
    if (!image || !(image.blob instanceof Blob)) {
      setError('This image is not available to download.');
      return;
    }

    try {
      const url = URL.createObjectURL(image.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = image.name || 'image';
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setError('');
    } catch (downloadError) {
      setError(downloadError.message || 'The image could not be downloaded.');
    }
  }

  return (
    <section className="download-panel" aria-labelledby="download-title">
      <div className="download-panel__heading">
        <span className="download-panel__number">03</span>
        <div>
          <h2 id="download-title">Download</h2>
        </div>
      </div>

      {!image ? (
        <p className="download-panel__empty">Generate an image to download it.</p>
      ) : (
        <>
          {previewUrl && (
            <div className="download-panel__preview">
              <img src={previewUrl} alt="Generated result preview" />
            </div>
          )}

          <div className="download-panel__details">
            <strong title={image.name}>{image.name || 'image'}</strong>
            {image.blob instanceof Blob && <span>{formatBytes(image.blob.size)}</span>}
          </div>

          {error && <p className="download-panel__error" role="alert">{error}</p>}

          <button
            className="download-panel__button"
            type="button"
            onClick={handleDownload}
            disabled={!(image.blob instanceof Blob)}
          >
            Download image
          </button>
        </>
      )}
    </section>
  );
}

export default Download;
