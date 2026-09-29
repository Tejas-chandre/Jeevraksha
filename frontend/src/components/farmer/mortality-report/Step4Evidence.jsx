import React from 'react';

const Step4Evidence = ({ formData, updateFormData, onNext, onBack }) => {
  const evidenceFiles = formData.evidenceFiles || [];

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const remaining = Math.max(0, 5 - evidenceFiles.length);
    const selectedFiles = files.slice(0, remaining);

    const newFiles = selectedFiles.map((file) => ({
      name: file.name,
      size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
      type: file.type.startsWith('video/') ? 'video' : 'image',
      mimeType: file.type,
      file,
      url: URL.createObjectURL(file),
    }));

    updateFormData({
      evidenceFiles: [...evidenceFiles, ...newFiles],
    });

    // Allow selecting the same file again after a remove.
    e.target.value = '';
  };

  const handleRemoveFile = (index) => {
    const removed = evidenceFiles[index];
    if (removed?.url?.startsWith('blob:')) {
      URL.revokeObjectURL(removed.url);
    }

    const updated = evidenceFiles.filter((_, idx) => idx !== index);
    updateFormData({ evidenceFiles: updated });
  };

  return (
    <div className="mortality-form-card">
      {/* 1. STEP HEADER */}
      <div className="step-card-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <span className="step-eyebrow-tag">STEP 04</span>
            <h2 className="step-card-title">Photo / Video Evidence</h2>
          </div>
          <span className="observation-badge" style={{ background: '#F1F5F9', color: '#475569', borderColor: '#CBD5E1' }}>
            OPTIONAL
          </span>
        </div>
        <p className="step-card-subtitle">
          Upload photos or videos of the deceased livestock or surroundings to assist veterinary review.
        </p>
      </div>

      {/* 2. DROPZONE / FILE PICKER CARD */}
      <label className="evidence-dropzone-card">
        <div className="dropzone-camera-icon">📷</div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 4px 0' }}>
          Add Supporting Evidence
        </h3>
        <p style={{ fontSize: '0.86rem', color: '#64748B', margin: '0 0 12px 0' }}>
          Upload photos or videos of observed symptoms, lesions, deceased livestock or farm surroundings. Files are securely stored for veterinary review after submission.
        </p>

        <span className="dropzone-cta-btn">
          📂 Browse Files
        </span>

        <p style={{ fontSize: '0.76rem', color: '#94A3B8', margin: '8px 0 0 0' }}>
          JPG • JPEG • PNG • WEBP • MP4 • Maximum 25 MB each • Up to 5 files
        </p>

        <input
          type="file"
          multiple
          accept="image/*,video/*"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
      </label>

      {/* 3. UPLOADED PREVIEW CARDS */}
      {evidenceFiles.length > 0 && (
        <div style={{ marginBottom: '24px' }}>
          <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 12px 0' }}>
            Uploaded Evidence ({evidenceFiles.length})
          </h4>

          <div className="uploaded-files-grid">
            {evidenceFiles.map((file, idx) => (
              <div key={idx} className="uploaded-file-card">
                <div className="file-thumb-box">
                  {file.type === 'image' && file.url ? (
                    <img src={file.url} alt={file.name} />
                  ) : (
                    <span>{file.type === 'video' ? '🎥' : '🖼️'}</span>
                  )}
                </div>

                <div className="file-meta-col">
                  <span className="file-name">{file.name}</span>
                  <div className="file-sub">
                    <span>{file.type === 'video' ? 'Video' : 'Image'}</span>
                    <span>•</span>
                    <span>{file.size}</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-remove-file"
                  onClick={() => handleRemoveFile(idx)}
                  title="Remove File"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. HELPFUL GUIDANCE BOX */}
      <div className="mortality-info-panel">
        <span className="info-panel-icon">ℹ️</span>
        <div>
          <strong>Helpful Evidence</strong>
          <p>
            Photos showing visible symptoms, lesions, swelling, discharge, or the surrounding environment can help veterinary teams assess the report.
          </p>
        </div>
      </div>

      {/* 5. ACTION FOOTER */}
      <div className="mortality-card-action-bar">
        <button
          type="button"
          className="btn-cancel-report"
          onClick={onBack}
        >
          ← Back to Symptoms
        </button>

        <button
          type="button"
          className="btn-continue-report"
          onClick={onNext}
        >
          Continue to Review →
        </button>
      </div>
    </div>
  );
};

export default Step4Evidence;
