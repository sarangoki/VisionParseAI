/**
 * HistoryPage — Paginated list of processed documents.
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHistory, deleteDocument, getOcrResult } from '../services/api';
import { useToast } from '../components/Toast';
import { PageLoader } from '../components/LoadingSpinner';
import {
  HiOutlineDocumentText, HiOutlineTrash, HiOutlineEye,
  HiOutlineChevronLeft, HiOutlineChevronRight,
} from 'react-icons/hi';

export default function HistoryPage() {
  const [documents, setDocuments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const toast = useToast();
  const navigate = useNavigate();

  const fetchHistory = async (p = 1) => {
    setLoading(true);
    try {
      const res = await getHistory(p, 10);
      setDocuments(res.data.documents);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error('Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHistory(page); }, [page]);

  const handleDelete = async (docId) => {
    if (!confirm('Delete this document?')) return;
    try {
      await deleteDocument(docId);
      toast.success('Document deleted');
      fetchHistory(page);
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  const formatDate = (iso) => {
    if (!iso) return 'N/A';
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  const formatSize = (bytes) => {
    if (!bytes) return 'N/A';
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  if (loading) return <PageLoader text="Loading history..." />;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>History</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          {pagination.total || 0} documents processed
        </p>
      </div>

      {documents.length === 0 ? (
        <div className="glass-card p-12 !rounded-2xl text-center">
          <HiOutlineDocumentText size={48} className="mx-auto text-primary-300 mb-4" />
          <h3 className="font-semibold text-lg mb-2" style={{ color: 'var(--text-primary)' }}>No documents yet</h3>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Upload your first document to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => (
            <div key={doc.id} className="glass-card p-4 !rounded-xl flex items-center gap-4">
              {/* Icon */}
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                doc.file_type === 'pdf' ? 'bg-danger-500/10' : 'bg-primary-500/10'
              }`}>
                <HiOutlineDocumentText size={20} className={
                  doc.file_type === 'pdf' ? 'text-danger-400' : 'text-primary-400'
                } />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                  {doc.original_filename}
                </p>
                <div className="flex items-center gap-3 text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  <span>{formatDate(doc.created_at)}</span>
                  <span>•</span>
                  <span>{formatSize(doc.file_size)}</span>
                  {doc.word_count > 0 && (
                    <>
                      <span>•</span>
                      <span>{doc.word_count} words</span>
                    </>
                  )}
                </div>
              </div>

              {/* Status */}
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                doc.status === 'completed' ? 'bg-accent-500/10 text-accent-500' :
                doc.status === 'failed' ? 'bg-danger-500/10 text-danger-500' :
                doc.status === 'processing' ? 'bg-warning-500/10 text-warning-500' :
                'bg-surface-200 dark:bg-surface-700 text-surface-500'
              }`}>
                {doc.status}
              </span>

              {/* Actions */}
              <div className="flex items-center gap-1 shrink-0">
                {doc.status === 'completed' && (
                  <button
                    onClick={() => navigate(`/results/${doc.id}`)}
                    className="p-2 rounded-lg hover:bg-primary-500/10 text-primary-400 cursor-pointer"
                    title="View results"
                  >
                    <HiOutlineEye size={18} />
                  </button>
                )}
                <button
                  onClick={() => handleDelete(doc.id)}
                  className="p-2 rounded-lg hover:bg-danger-500/10 text-danger-400 cursor-pointer"
                  title="Delete"
                >
                  <HiOutlineTrash size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.total_pages > 1 && (
        <div className="flex items-center justify-center gap-4 pt-4">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page <= 1}
            className="btn btn-secondary"
          >
            <HiOutlineChevronLeft size={16} /> Previous
          </button>
          <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            Page {page} of {pagination.total_pages}
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page >= pagination.total_pages}
            className="btn btn-secondary"
          >
            Next <HiOutlineChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
