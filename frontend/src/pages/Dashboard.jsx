/**
 * Dashboard — Welcome page with quick stats and actions.
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getHistory, healthCheck } from '../services/api';
import {
  HiOutlineUpload, HiOutlineDocumentText, HiOutlineClock,
  HiOutlineChip, HiOutlineLightningBolt, HiOutlineEye,
} from 'react-icons/hi';

export default function Dashboard() {
  const [stats, setStats] = useState({ total: 0, recent: [] });
  const [serverUp, setServerUp] = useState(null);

  useEffect(() => {
    // Check server health
    healthCheck()
      .then(() => setServerUp(true))
      .catch(() => setServerUp(false));

    // Get recent documents
    getHistory(1, 5)
      .then((res) => {
        setStats({
          total: res.data.pagination.total,
          recent: res.data.documents,
        });
      })
      .catch(() => {});
  }, []);

  const features = [
    { icon: HiOutlineEye, title: 'Smart OCR', desc: 'Extract text from images & PDFs with high accuracy', color: 'primary' },
    { icon: HiOutlineChip, title: 'AI Analysis', desc: 'Auto-summarize, extract keywords & detect entities', color: 'accent' },
    { icon: HiOutlineLightningBolt, title: 'Fast Processing', desc: 'Background OCR with real-time status updates', color: 'warning' },
    { icon: HiOutlineDocumentText, title: 'Export Anywhere', desc: 'Download as TXT, PDF, DOCX, or JSON', color: 'primary' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
      {/* Hero */}
      <div className="text-center py-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-primary-500/10 text-primary-500 mb-4">
          <span className={`w-2 h-2 rounded-full ${serverUp ? 'bg-accent-400' : serverUp === false ? 'bg-danger-400' : 'bg-warning-400'}`} />
          {serverUp ? 'Server Online' : serverUp === false ? 'Server Offline' : 'Checking...'}
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold mb-3">
          <span className="bg-gradient-to-r from-primary-500 via-primary-400 to-accent-500 bg-clip-text text-transparent">
            VisionParse AI
          </span>
        </h1>
        <p className="text-lg max-w-xl mx-auto" style={{ color: 'var(--text-secondary)' }}>
          Intelligent OCR that extracts, processes, and analyzes text from your documents with AI-powered insights.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link to="/upload" className="btn btn-primary py-3 px-6 text-base no-underline">
            <HiOutlineUpload size={20} /> Start Processing
          </Link>
          <Link to="/history" className="btn btn-secondary py-3 px-6 text-base no-underline">
            <HiOutlineClock size={20} /> View History
          </Link>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-5 !rounded-xl text-center">
          <p className="text-3xl font-bold text-primary-500">{stats.total}</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Documents Processed</p>
        </div>
        <div className="glass-card p-5 !rounded-xl text-center">
          <p className="text-3xl font-bold text-accent-500">4</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Export Formats</p>
        </div>
        <div className="glass-card p-5 !rounded-xl text-center">
          <p className="text-3xl font-bold text-warning-500">AI</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Powered Analysis</p>
        </div>
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {features.map((f, i) => (
          <div
            key={i}
            className="glass-card p-5 !rounded-xl flex items-start gap-4"
            style={{ animationDelay: `${i * 0.1}s` }}
          >
            <div className={`w-10 h-10 rounded-xl bg-${f.color}-500/10 flex items-center justify-center shrink-0`}>
              <f.icon size={20} className={`text-${f.color}-500`} />
            </div>
            <div>
              <h3 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{f.title}</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{f.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Recent uploads */}
      {stats.recent.length > 0 && (
        <div className="glass-card p-5 !rounded-xl">
          <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Recent Uploads</h3>
          <div className="space-y-2">
            {stats.recent.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-100 dark:hover:bg-surface-800 transition"
              >
                <div className="flex items-center gap-3">
                  <HiOutlineDocumentText size={18} className="text-primary-400" />
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{doc.original_filename}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {new Date(doc.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                  doc.status === 'completed' ? 'bg-accent-500/10 text-accent-500' :
                  doc.status === 'failed' ? 'bg-danger-500/10 text-danger-500' :
                  'bg-warning-500/10 text-warning-500'
                }`}>
                  {doc.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
