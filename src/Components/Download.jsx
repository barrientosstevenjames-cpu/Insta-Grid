import { useEffect, useState } from 'react';
import JSZip from 'jszip';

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
  const [piecePreviews, setPiecePreviews] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!image) {
      setPreviewUrl('');
      setPiecePreviews([]);
      setError('');
      return undefined;
    }

    if (!(image.blob instanceof Blob)) {
      setPreviewUrl('');
      setPiecePreviews([]);
      setError('This image is not available to download.');
      return undefined;
    }

    const previews = images
      .filter((item) => item.blob instanceof Blob)
      .map((item) => ({
        ...item,
        url: URL.createObjectURL(item.blob),
      }));

    setPreviewUrl(previews[0]?.url || '');
    setPiecePreviews(previews);
    setError('');

    return () => previews.forEach((item) => URL.revokeObjectURL(item.url));
  }, [images, image]);

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name || 'image';
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  function handleDownload(selectedImage) {
    if (!selectedImage || !(selectedImage.blob instanceof Blob)) {
      setError('This image is not available to download.');
      return;
    }

    try {
      downloadBlob(selectedImage.blob, selectedImage.name);
      setError('');
    } catch (downloadError) {
      setError(downloadError.message || 'The image could not be downloaded.');
    }
  }

  async function handleDownloadAll() {
    const downloadableImages = images.filter((item) => item.blob instanceof Blob);
    if (downloadableImages.length !== images.length || downloadableImages.length === 0) {
      setError('Some images are not available to download.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const zip = new JSZip();
      downloadableImages.forEach((item) => {
        zip.file(item.name || 'image', item.blob);
      });

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, 'instagrid-pieces.zip');
    } catch (downloadError) {
      setError(downloadError.message || 'The ZIP file could not be created.');
    } finally {
      setBusy(false);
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

          {images.length > 1 && (
            <div className="download-piece-list">
              <div className="download-piece-list__heading">
                <strong>{images.length} pieces</strong>
              </div>
              {piecePreviews.map((item, index) => (
                <div className="download-piece" key={item.name || index}>
                  <button
                    className="download-piece__preview"
                    type="button"
                    onClick={() => handleDownload(item)}
                    aria-label={`Download ${item.name || `piece ${index + 1}`}`}
                  >
                    <img src={item.url} alt="" />
                  </button>
                  <span title={item.name}>{item.name || `Piece ${index + 1}`}</span>
                  <button
                    type="button"
                    onClick={() => handleDownload(item)}
                    disabled={!(item.blob instanceof Blob)}
                    aria-label={`Download ${item.name || `piece ${index + 1}`}`}
                  >
                    Download
                  </button>
                </div>
              ))}
            </div>
          )}

          {images.length > 1 ? (
            <button
              className="download-panel__button"
              type="button"
              onClick={handleDownloadAll}
              disabled={busy}
            >
              {busy ? 'Creating ZIP...' : 'Download all'}
            </button>
          ) : (
            <button
              className="download-panel__button"
              type="button"
              onClick={() => handleDownload(image)}
              disabled={!(image.blob instanceof Blob)}
            >
              Download image
            </button>
          )}
        </>
      )}
    </section>
  );
}

export default Download;
