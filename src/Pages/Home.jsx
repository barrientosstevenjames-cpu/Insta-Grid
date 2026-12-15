import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import Download from '../Components/Download';
import DragnDrop from '../Components/DragnDrop';
import ImageConvert from '../Components/ImageConvert';
import ImageCutter from '../Components/ImageCutter';
import Preview from '../Components/Preview';
import './Home.css';

function Home() {
  const navigate = useNavigate();
  const { user, loading, logout } = useAuth();
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [outputImages, setOutputImages] = useState([]);
  const [gridLayout, setGridLayout] = useState({ rows: 2, columns: 2 });

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return undefined;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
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

        {file ? (
          <div className="workspace">
            <div className="tool-stack">
              <ImageConvert
                file={file}
                onCreate={(images) => {
                  setOutputImages(images);
                  setGridLayout(null);
                }}
              />
              <ImageCutter
                file={file}
                onCreate={setOutputImages}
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