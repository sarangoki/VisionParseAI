/**
 * ExportPanel — Download buttons for TXT, PDF, DOCX, JSON.
 */

import { useState } from 'react';
import { exportDocument } from '../services/api';
import { useToast } from './Toast';
import { HiOutlineDownload, HiOutlineDocumentText, HiOutlineDocument, HiOutlineCode } from 'react-icons/hi';

const formats = [
  { id: 'txt', label: 'TXT', icon: HiOutlineDocumentText, desc: 'Plain text' },
  { id: 'pdf', label: 'PDF', icon: HiOutlineDocument, desc: 'Formatted PDF' },
  { id: 'docx', label: 'DOCX', icon: HiOutlineDocument, desc: 'Word document' },
  { id: 'json', label: 'JSON', icon: HiOutlineCode, desc: 'Structured data' },
];

export default function ExportPanel({ docId }) {
  const [exporting, setExporting] = useState('');
  const toast = useToast();

  const handleExport = async (format) => {
    try {
      setExporting(format);
      await exportDocument(docId, format);
      toast.success(`Downloaded as ${format.toUpperCase()}`);
    } catch (err) {
      toast.error(`Export failed: ${err.message}`);
    } finally {
      setExporting('');
    }
  };

  return (
    <div className="glass-card p-5 !rounded-xl">
      <div className="flex items-center gap-2 mb-4">
        <HiOutlineDownload size={18} className="text-primary-400" />
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Export Results</h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {formats.map((fmt) => (
          <button
            key={fmt.id}
            onClick={() => handleExport(fmt.id)}
            disabled={!!exporting}
            className="btn btn-secondary flex-col py-4 !gap-1.5"
          >
            {exporting === fmt.id ? (
              <div className="w-5 h-5 border-2 border-primary-400 border-t-transparent rounded-full" style={{ animation: 'spin-slow 0.8s linear infinite' }} />
            ) : (
              <fmt.icon size={20} />
            )}
            <span className="font-bold">.{fmt.id}</span>
            <span className="text-xs opacity-60">{fmt.desc}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
