import React from 'react';

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_FILES = 5;

const EvidenceUploader = ({ evidenceFiles = [], setEvidenceFiles }) => {
  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    const remaining = Math.max(0, MAX_FILES - evidenceFiles.length);

    const accepted = [];
    const rejected = [];

    selected.slice(0, remaining).forEach((file) => {
      const isMedia = file.type.startsWith('image/') || file.type.startsWith('video/');
      if (!isMedia || file.size > MAX_FILE_SIZE) {
        rejected.push(file.name);
        return;
      }

      accepted.push({
        // IMPORTANT: keep the real File object so submitHealthReport can
        // upload the bytes to MongoDB GridFS. previewUrl is only for UI.
        file,
        name: file.name,
        bytes: file.size,
        size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
        mimeType: file.type,
        type: file.type.startsWith('image/') ? 'image' : 'video',
        previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
      });
    });

    if (selected.length > remaining) {
      rejected.push(`Maximum ${MAX_FILES} evidence files are allowed.`);
    }

    if (rejected.length) {
      window.alert(`Some files were not added:\n${rejected.join('\n')}`);
    }

    if (accepted.length) {
      setEvidenceFiles([...evidenceFiles, ...accepted]);
    }

    // Allows selecting the same file again after removing it.
    e.target.value = '';
  };

  const handleRemoveFile = (idx) => {
    const file = evidenceFiles[idx];
    if (file?.previewUrl) URL.revokeObjectURL(file.previewUrl);
    setEvidenceFiles(evidenceFiles.filter((_, i) => i !== idx));
  };


  return (
    <div className="report-step-card">
      <h2 className="step-heading">Photo / Video Upload</h2>
      <p className="step-subheading">Upload optional photos or videos showing symptoms or affected livestock.</p>

      <div className="upload-dropzone">
        <span className="upload-icon">📷</span>
        <strong className="upload-title">Click to upload photos or videos</strong>
        <span className="upload-hint">Supports JPG, PNG, MP4 (Max 25MB per file) • Up to 5 files</span>
        <input
          type="file"
          accept="image/*,video/*"
          multiple
          className="file-input-hidden"
          onChange={handleFileSelect}
          disabled={evidenceFiles.length >= MAX_FILES}
        />
      </div>

      {evidenceFiles.length > 0 && (
        <div className="uploaded-files-list" style={{ marginTop: '1.25rem' }}>
          <h4 className="list-title">Uploaded Evidence Files ({evidenceFiles.length})</h4>
          <div className="files-grid">
            {evidenceFiles.map((file, idx) => (
              <div key={`${file.name}-${idx}`} className="file-item-card">
                {file.previewUrl ? (
                  <img src={file.previewUrl} alt={file.name} className="file-img-preview" />
                ) : (
                  <div className="file-video-placeholder">📹 Video</div>
                )}
                <div className="file-meta">
                  <span className="file-name">{file.name}</span>
                  <span className="file-size">{file.size}</span>
                </div>
                <button
                  type="button"
                  className="btn-remove-file"
                  onClick={() => handleRemoveFile(idx)}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default EvidenceUploader;
