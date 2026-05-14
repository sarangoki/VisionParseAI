/**
 * UploadZone — Drag-and-drop file upload with multi-file support and progress.
 */

import { useState, useRef, useCallback } from 'react';
import { HiOutlineCloudUpload, HiOutlineDocument, HiOutlineX, HiOutlinePhotograph } from 'react-icons/hi';

export default function UploadZone({ onUpload, disabled = false }) {
  const [dragOver, setDragOver] = useState(false);
  const [files, setFiles] = useState([]);
  const inputRef = useRef(null);

  const ALLOWED = ['image/jpeg', 'image/png', 'application/pdf'];
  const MAX_SIZE = 10 * 1024 * 1024; // 10MB

  const validateFile = (file) => {
    if (!ALLOWED.includes(file.type)) {
      return `${file.name}: File type not allowed. Use JPG, PNG, or PDF.`;
    }
    if (file.size > MAX_SIZE) {
      return `${file.name}: File too large (max 10MB).`;
    }
    return null;
  };

  const addFiles = useCallback((newFiles) => {
    const validated = [];
    const errors = [];

    Array.from(newFiles).forEach((file) => {
      const error = validateFile(file);
      if (error) {
        errors.push(error);
      } else {
        validated.push(file);
      }
    });

    if (errors.length > 0) {
      alert(errors.join('\n'));
    }

    setFiles((prev) => [...prev, ...validated]);
  }, []);

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (!disabled) addFiles(e.dataTransfer.files);
  };

  const handleSubmit = async () => {
    if (files.length === 0 || !onUpload) return;
    await onUpload(files);
    setFiles([]);
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  const getFileIcon = (type) => {
    if (type.startsWith('image/')) return <HiOutlinePhotograph size={20} className="text-primary-400" />;
    return <HiOutlineDocument size={20} className="text-accent-400" />;
  };

  return (
    <div className="animate-fade-in">
      {/* Drop zone */}
      <div
        className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        style={{ opacity: disabled ? 0.5 : 1 }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.pdf"
          multiple
          onChange={(e) => addFiles(e.target.files)}
          className="hidden"
          disabled={disabled}
        />

        <div className="flex flex-col items-center gap-4 relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500/10 to-accent-500/10 flex items-center justify-center">
            <HiOutlineCloudUpload size={32} className="text-primary-500" />
          </div>
          <div>
            <p className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              {dragOver ? 'Drop files here' : 'Drag & drop files here'}
            </p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              or click to browse • JPG, PNG, PDF • Max 10MB
            </p>
          </div>
        </div>
      </div>

      {/* Selected files list */}
      {files.length > 0 && (
        <div className="mt-4 space-y-2 animate-fade-in">
          <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            {files.length} file{files.length > 1 ? 's' : ''} selected
          </p>

          {files.map((file, i) => (
            <div
              key={i}
              className="glass-card flex items-center gap-3 p-3 !rounded-xl"
            >
              {getFileIcon(file.type)}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  {file.name}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {formatSize(file.size)}
                </p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                className="p-1 rounded-lg hover:bg-danger-500/10 text-danger-400 cursor-pointer"
              >
                <HiOutlineX size={16} />
              </button>
            </div>
          ))}

          <button
            onClick={handleSubmit}
            disabled={disabled}
            className="btn btn-primary w-full mt-3 justify-center py-3"
          >
            <HiOutlineCloudUpload size={18} />
            Process {files.length} File{files.length > 1 ? 's' : ''} with OCR
          </button>
        </div>
      )}
    </div>
  );
}
