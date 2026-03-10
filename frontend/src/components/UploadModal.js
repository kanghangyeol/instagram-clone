import React, { useState, useRef, useCallback } from 'react';
import { useToast } from './Toast';
import api from '../api';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export default function UploadModal({ onClose, onUploaded }) {
  const { showToast } = useToast();
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef();

  const validateAndSetFile = useCallback((file) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('이미지 파일만 업로드할 수 있습니다.', 'error');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      showToast('파일 크기는 10MB 이하여야 합니다.', 'error');
      return;
    }

    setImage(file);
    setPreview(URL.createObjectURL(file));
  }, [showToast]);

  const handleFile = (e) => {
    validateAndSetFile(e.target.files[0]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    validateAndSetFile(file);
  };

  const handleSubmit = async () => {
    if (!image) return;
    setLoading(true);
    setProgress(10);

    try {
      const form = new FormData();
      form.append('image', image);
      form.append('caption', caption);

      setProgress(40);
      await api.post('/posts', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (e.total) {
            const pct = Math.round((e.loaded / e.total) * 60) + 40;
            setProgress(Math.min(pct, 95));
          }
        },
      });

      setProgress(100);
      showToast('게시글이 업로드되었습니다!', 'success');
      onUploaded && onUploaded();
      onClose();
    } catch (e) {
      showToast('업로드에 실패했습니다. 다시 시도해주세요.', 'error');
    } finally {
      setLoading(false);
      setProgress(0);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span>새 게시글</span>
          <button onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div
            className={`upload-area${dragOver ? ' drag-over' : ''}`}
            onClick={() => !preview && fileRef.current.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {preview ? (
              <>
                <img src={preview} alt="preview" />
                <div style={{ marginTop: 10 }}>
                  <button
                    onClick={(e) => { e.stopPropagation(); fileRef.current.click(); }}
                    style={{
                      background: 'none',
                      border: '1px solid #dbdbdb',
                      borderRadius: 6,
                      padding: '4px 12px',
                      fontSize: 12,
                      cursor: 'pointer',
                      color: '#0095f6',
                      fontWeight: 600
                    }}
                  >
                    이미지 변경
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="upload-area-icon">🖼️</div>
                <p>클릭하거나 이미지를 드래그하세요</p>
                <p className="upload-hint">JPG, PNG, GIF · 최대 10MB</p>
              </>
            )}
          </div>

          {loading && (
            <div className="upload-progress">
              <div className="upload-progress-bar" style={{ width: `${progress}%` }} />
            </div>
          )}

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFile}
          />
          <textarea
            placeholder="문구를 입력하세요..."
            value={caption}
            onChange={e => setCaption(e.target.value)}
          />
          <button
            className="modal-submit"
            onClick={handleSubmit}
            disabled={!image || loading}
          >
            {loading ? `업로드 중... ${progress}%` : '공유하기'}
          </button>
        </div>
      </div>
    </div>
  );
}
