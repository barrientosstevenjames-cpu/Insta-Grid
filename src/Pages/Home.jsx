import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import Download from '../Components/Download';
import DragnDrop from '../Components/DragnDrop';
import ImageConvert from '../Components/ImageConvert';
import ImageCutter from '../Components/ImageCutter';
import Preview from '../Components/Preview';
import {
  clearHistory,
  deleteHistoryBatch,
  getHistory,
  restoreHistoryFile,
  saveHistoryBatch,
} from '../Utils/historyUtils';
import './Home.css';

function Home() {
  const navigate = useNavigate();
  const { user, loading, logout } = useAuth();
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [outputImages, setOutputImages] = useState([]);
  const [gridLayout, setGridLayout] = useState({ rows: 2, columns: 2 });
  const [historyItems, setHistoryItems] = useState([]);
  const [historyUrls, setHistoryUrls] = useState([]);
  const [historyError, setHistoryError] = useState('');
  const [resizeSettings, setResizeSettings] = useState(null);
  const [cutterSettings, setCutterSettings] = useState(null);
  const [restoreKey, setRestoreKey] = useState(0);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return undefined;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    getHistory()
      .then(setHistoryItems)
      .catch(() => setHistoryError('Saved history could not be loaded.'));
  }, []);

  useEffect(() => {
    const previews = historyItems
      .filter((item) => item.previewBlob instanceof Blob)
      .map((item) => ({ id: item.id, url: URL.createObjectURL(item.previewBlob) }));
    setHistoryUrls(previews);
    return () => previews.forEach((item) => URL.revokeObjectURL(item.url));
  }, [historyItems]);

  async function refreshHistory() {
    setHistoryItems(await getHistory());
    setHistoryError('');
  }

  async function saveGeneratedBatch(images, metadata) {
    if (!file || !images?.length || !metadata) return;

    const batch = {
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      originalName: file.name,
      originalBlob: file,
      previewBlob: images[0]?.blob,
      images: images.map((image) => ({ name: image.name, blob: image.blob })),
      type: metadata.type,
      settings: metadata.settings,
    };

    await saveHistoryBatch(batch);
    await refreshHistory();
  }

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  async function handleRestore(batch) {
    try {
      const restoredFile = restoreHistoryFile(batch);
      setFile(restoredFile);
      setOutputImages(batch.images || []);
      setResizeSettings(batch.type === 'resize' ? batch.settings : null);
      setCutterSettings(batch.type === 'cut' ? batch.settings : null);
      setGridLayout(batch.type === 'cut'
        ? { rows: batch.settings.rows, columns: batch.settings.columns }
        : null);
      setRestoreKey((value) => value + 1);
      setUploadError('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (restoreError) {
      setUploadError(restoreError.message);
    }
  }

  async function handleDeleteBatch(id) {
    try {
      await deleteHistoryBatch(id);
      await refreshHistory();
    } catch {
      setHistoryError('Saved history could not be updated.');
    }
  }

  async function handleClearHistory() {
    try {
      await clearHistory();
      await refreshHistory();
    } catch {
      setHistoryError('Saved history could not be updated.');
    }
  }

  function handleImageSelect(nextFile, error) {
    if (error) {
      setUploadError(error);
      return;
    }

    setFile(nextFile);
    setOutputImages([]);
    setGridLayout({ rows: 2, columns: 2 });
    setUploadError('');
  }

  return (
    <main className="home-page">
      <div className="home-page__content">
        <header className="home-header">
          {!loading && (user ? (
            <>
              <span>{user.username}</span>
              <button type="button" onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/">Log in</Link>
              <Link to="/Signup">Sign up</Link>
            </>
          ))}
        </header>

        <section className="intro">
          <h1>InstaGrid</h1>
        </section>

        <section className="upload-section" aria-labelledby="upload-title">
          <div className="section-heading">
            <div>
              <h2 id="upload-title">Insert image here</h2>
            </div>
          </div>
          <DragnDrop fileName={file && file.name} onImageSelect={handleImageSelect} />
          {uploadError && <p className="form-error" role="alert">{uploadError}</p>}
        </section>

        <section className="history-panel" aria-labelledby="history-title">
          <div className="history-panel__heading">
            <h2 id="history-title">Batch history</h2>
            {historyItems.length > 0 && (
              <button type="button" onClick={handleClearHistory}>Clear all</button>
            )}
          </div>
          {historyError && <p className="form-error" role="alert">{historyError}</p>}

          {historyItems.length === 0 ? (
            <p className="history-panel__empty">Generated batches are saved locally on this browser.</p>
          ) : (
            <div className="history-list">
              {historyItems.map((batch) => {
                const preview = historyUrls.find((item) => item.id === batch.id);
                const summary = batch.type === 'cut'
                  ? `${batch.settings.rows} × ${batch.settings.columns} cut`
                  : `${batch.settings.outputWidth} × ${batch.settings.outputHeight} resize`;
                return (
                  <article className="history-card" key={batch.id}>
                    {preview && <img src={preview.url} alt="Saved batch preview" />}
                    <div className="history-card__info">
                      <strong title={batch.originalName}>{batch.originalName}</strong>
                      <span>{summary}</span>
                      <time>{new Date(batch.createdAt).toLocaleString()}</time>
                    </div>
                    <div className="history-card__actions">
                      <button type="button" onClick={() => handleRestore(batch)}>Restore</button>
                      <button type="button" onClick={() => handleDeleteBatch(batch.id)}>Delete</button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {file ? (
          <div className="workspace">
            <div className="tool-stack">
              <ImageConvert
                file={file}
                initialSettings={resizeSettings}
                resetKey={restoreKey}
                onCreate={(images, metadata) => {
                  setOutputImages(images);
                  setGridLayout(null);
                  setResizeSettings(metadata.settings);
                  saveGeneratedBatch(images, metadata)
                    .catch(() => setHistoryError('This batch could not be saved to local history.'));
                }}
              />
              <ImageCutter
                file={file}
                initialSettings={cutterSettings}
                resetKey={restoreKey}
                onCreate={(images, metadata) => {
                  setOutputImages(images);
                  setCutterSettings(metadata.settings);
                  saveGeneratedBatch(images, metadata)
                    .catch(() => setHistoryError('This batch could not be saved to local history.'));
                }}
                onGridChange={setGridLayout}
              />
            </div>

            <aside className="home-sidebar">
              <Preview
                originalUrl={previewUrl}
                originalName={file.name}
                images={outputImages}
                gridLayout={gridLayout}
              />
              <Download images={outputImages} />
            </aside>
          </div>
        ) : (
          <div className="home-empty">
          </div>
        )}
      </div>
    </main>
  );
}

export default Home;