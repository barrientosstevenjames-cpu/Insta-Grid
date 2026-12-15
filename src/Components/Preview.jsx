import { useEffect, useState } from 'react';

function Preview({ originalUrl, originalName, images, gridLayout = { rows: 2, columns: 2 } }) {
  const [previewImages, setPreviewImages] = useState([]);
  const [selectedImageName, setSelectedImageName] = useState('');

  useEffect(() => {
    const previews = images
      .filter((image) => image.blob instanceof Blob)
      .map((image) => ({
        ...image,
        url: URL.createObjectURL(image.blob),
      }));

    setPreviewImages(previews);
    setSelectedImageName(previews[0]?.name || '');
    return () => previews.forEach((image) => URL.revokeObjectURL(image.url));
  }, [images]);

  const selectedImage = previewImages.find((image) => image.name === selectedImageName)
    || previewImages[0];
  const actualRows = gridLayout?.rows;
  const actualColumns = gridLayout?.columns;
  const previewRows = Number.isInteger(actualRows)
    ? Math.min(10, Math.max(1, actualRows))
    : 2;
  const previewColumns = Number.isInteger(actualColumns)
    ? Math.min(10, Math.max(1, actualColumns))
    : 2;

  return (
    <section className="source-preview" aria-labelledby="preview-title">
      <h2 id="preview-title">Preview</h2>
      <div className="comparison">
        <figure className="comparison__item">
          <figcaption>Before</figcaption>
          <div className="grid-preview">
            <img src={originalUrl} alt={`Original image: ${originalName}`} />
            {gridLayout && (
              <div
                className="grid-preview__overlay"
                aria-label={`${previewRows} rows by ${previewColumns} columns`}
                style={{
                  backgroundSize: `${100 / previewColumns}% ${100 / previewRows}%`,
                }}
              />
            )}
          </div>
          <p title={originalName}>{originalName}</p>
        </figure>

        <figure className="comparison__item">
          <figcaption>After</figcaption>
          {selectedImage ? (
            <>
              <img src={selectedImage.url} alt={`Edited image: ${selectedImage.name}`} />
              <p title={selectedImage.name}>{selectedImage.name}</p>
            </>
          ) : (
            <div className="comparison__empty">
              Resize or cut the image to preview the result.
            </div>
          )}
        </figure>
      </div>

      {previewImages.length > 1 && (
        <div className="form-field">
          <label htmlFor="preview-image">Preview output</label>
          <select
            id="preview-image"
            value={selectedImage ? selectedImage.name : ''}
            onChange={(event) => setSelectedImageName(event.target.value)}
          >
            {previewImages.map((image) => (
              <option key={image.name} value={image.name}>{image.name}</option>
            ))}
          </select>
        </div>
      )}
    </section>
  );
}

export default Preview;
