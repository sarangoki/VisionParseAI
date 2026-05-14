/**
 * UploadPage — Full upload + OCR processing experience.
 * Handles file upload, background polling, and displays results.
 */

import { useState } from 'react';
import UploadZone from '../components/UploadZone';
import ResultsView from '../components/ResultsView';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../components/Toast';
import { uploadFile, pollOcrResult, processAI } from '../services/api';
import { HiOutlineRefresh } from 'react-icons/hi';

export default function UploadPage() {
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState('');
  const [result, setResult] = useState(null);
  const [aiData, setAiData] = useState(null);
  const [error, setError] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const toast = useToast();

  const handleUpload = async (files) => {
    setProcessing(true);
    setResult(null);
    setAiData(null);
    setError(null);
    setStatus('uploading');
    setUploadProgress(0);

    try {
      // Upload the first file (single processing for now)
      const file = files[0];
      toast.info(`Uploading ${file.name}...`);

      const uploadRes = await uploadFile(file, (progress) => {
        setUploadProgress(progress);
      });

      const docId = uploadRes.data.doc_id;
      setStatus('processing');
      toast.info('OCR processing started...');

      // Poll for result
      const ocrResult = await pollOcrResult(docId, (s) => {
        setStatus(s);
      });

      setResult(ocrResult);
      setStatus('completed');
      toast.success('OCR completed successfully!');

    } catch (err) {
      setError(err.message || 'An error occurred');
      setStatus('failed');
      toast.error(err.message || 'Processing failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleRunAI = async () => {
    if (!result?.data?.doc_id) return;

    try {
      toast.info('Running AI analysis...');
      const res = await processAI(result.data.doc_id);
      setAiData(res.data);
      toast.success('AI analysis completed!');
    } catch (err) {
      toast.error(`AI analysis failed: ${err.message}`);
    }
  };

  const handleRetry = () => {
    setResult(null);
    setAiData(null);
    setError(null);
    setStatus('');
    setProcessing(false);
  };

  const statusMessages = {
    uploading: 'Uploading file...',
    pending: 'Queued for processing...',
    processing: 'Running OCR — extracting text...',
    completed: 'Processing complete!',
    failed: 'Processing failed',
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Upload & Process</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Upload images or PDFs to extract and analyze text
        </p>
      </div>

      {/* Upload zone (hidden when processing or showing results) */}
      {!processing && !result && !error && (
        <UploadZone onUpload={handleUpload} disabled={processing} />
      )}

      {/* Processing state */}
      {processing && (
        <div className="glass-card p-12 !rounded-2xl text-center animate-fade-in">
          <LoadingSpinner size="xl" />
          <p className="text-lg font-semibold mt-6" style={{ color: 'var(--text-primary)' }}>
            {statusMessages[status] || 'Processing...'}
          </p>
          {status === 'uploading' && (
            <div className="w-full max-w-xs mx-auto mt-4">
              <div className="confidence-bar">
                <div
                  className="confidence-fill"
                  style={{ width: `${uploadProgress}%`, background: 'var(--color-primary-500)' }}
                />
              </div>
              <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>{uploadProgress}%</p>
            </div>
          )}
          {status === 'processing' && (
            <p className="text-sm mt-2" style={{ color: 'var(--text-muted)' }}>
              This may take a few seconds depending on file size...
            </p>
          )}
        </div>
      )}

      {/* Error state */}
      {error && !processing && (
        <div className="glass-card p-8 !rounded-2xl text-center animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-danger-500/10 flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">⚠️</span>
          </div>
          <h3 className="font-semibold text-lg mb-2" style={{ color: 'var(--text-primary)' }}>Processing Failed</h3>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>{error}</p>
          <button onClick={handleRetry} className="btn btn-primary">
            <HiOutlineRefresh size={16} /> Try Again
          </button>
        </div>
      )}

      {/* Results */}
      {result && !processing && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Results</h2>
            <button onClick={handleRetry} className="btn btn-secondary text-sm">
              <HiOutlineRefresh size={14} /> Process Another
            </button>
          </div>
          <ResultsView result={result} aiData={aiData} onRunAI={handleRunAI} />
        </div>
      )}
    </div>
  );
}
