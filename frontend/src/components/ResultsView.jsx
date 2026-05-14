/**
 * ResultsView — Side-by-side display: original image + extracted text.
 * Includes confidence score, stats, and entity highlights.
 */

import { useState } from 'react';
import ConfidenceBar from './ConfidenceBar';
import EntityHighlighter from './EntityHighlighter';
import ExportPanel from './ExportPanel';
import SearchBar from './SearchBar';
import TextToSpeech from './TextToSpeech';
import { HiOutlineDocumentText, HiOutlinePhotograph, HiOutlineChip, HiOutlineSparkles } from 'react-icons/hi';

export default function ResultsView({ result, aiData, onRunAI }) {
  const [activeTab, setActiveTab] = useState('text');
  const [searchTerm, setSearchTerm] = useState('');

  if (!result) return null;

  const { data } = result;
  const structured = data.structured_data || {};
  const stats = structured.stats || {};

  const tabs = [
    { id: 'text', label: 'Extracted Text', icon: HiOutlineDocumentText },
    { id: 'structured', label: 'Structure', icon: HiOutlineChip },
    { id: 'ai', label: 'AI Analysis', icon: HiOutlineSparkles },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Words', value: data.word_count || 0, color: 'primary' },
          { label: 'Confidence', value: `${data.confidence_score || 0}%`, color: 'accent' },
          { label: 'Headings', value: stats.heading_count || 0, color: 'warning' },
          { label: 'Paragraphs', value: stats.paragraph_count || 0, color: 'primary' },
        ].map((stat) => (
          <div key={stat.label} className="glass-card p-4 text-center !rounded-xl">
            <p className={`text-2xl font-bold text-${stat.color}-500`}>{stat.value}</p>
            <p className="text-xs font-medium mt-1" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Confidence bar */}
      <div className="glass-card p-4 !rounded-xl">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>OCR Confidence</span>
          <span className="text-sm font-bold text-primary-500">{data.confidence_score || 0}%</span>
        </div>
        <ConfidenceBar score={data.confidence_score || 0} />
      </div>

      {/* Side-by-side view */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Image preview */}
        <div className="glass-card p-4 !rounded-xl">
          <div className="flex items-center gap-2 mb-3">
            <HiOutlinePhotograph size={18} className="text-primary-400" />
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Original File</h3>
          </div>
          {data.file_type !== 'pdf' ? (
            <div className="rounded-lg overflow-hidden bg-surface-100 dark:bg-surface-800">
              <img
                src={`/uploads/${data.stored_filename || ''}`}
                alt={data.filename}
                className="w-full h-auto max-h-[500px] object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
              <div className="hidden items-center justify-center h-48 text-sm" style={{ color: 'var(--text-muted)' }}>
                Preview not available
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-48 rounded-lg bg-surface-100 dark:bg-surface-800">
              <div className="text-center">
                <HiOutlineDocumentText size={48} className="mx-auto text-primary-300" />
                <p className="text-sm mt-2" style={{ color: 'var(--text-muted)' }}>PDF Document</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{data.filename}</p>
              </div>
            </div>
          )}
        </div>

        {/* Extracted text */}
        <div className="glass-card p-4 !rounded-xl flex flex-col">
          {/* Tabs */}
          <div className="flex gap-1 mb-4 p-1 rounded-lg" style={{ background: 'var(--bg-tertiary)' }}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium
                  transition-all cursor-pointer
                  ${activeTab === tab.id
                    ? 'bg-white dark:bg-surface-800 shadow-sm text-primary-500'
                    : ''
                  }
                `}
                style={activeTab !== tab.id ? { color: 'var(--text-muted)' } : {}}
              >
                <tab.icon size={14} />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <SearchBar value={searchTerm} onChange={setSearchTerm} />

          {/* Text content */}
          <div className="flex-1 mt-3 p-4 rounded-lg overflow-y-auto max-h-[400px] text-sm leading-relaxed" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
            {activeTab === 'text' && (
              <div className="whitespace-pre-wrap font-mono text-sm">
                {searchTerm ? (
                  <EntityHighlighter text={data.extracted_text || ''} searchTerm={searchTerm} />
                ) : (
                  data.extracted_text || 'No text extracted'
                )}
              </div>
            )}

            {activeTab === 'structured' && (
              <div className="space-y-4">
                {structured.headings?.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-primary-400 mb-2">📌 Headings</h4>
                    <ul className="space-y-1 pl-4">
                      {structured.headings.map((h, i) => (
                        <li key={i} className="text-sm list-disc">{h.text}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {structured.tables?.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-accent-400 mb-2">📊 Tables Detected: {structured.tables.length}</h4>
                    {structured.tables.map((t, i) => (
                      <pre key={i} className="text-xs p-2 rounded bg-surface-200 dark:bg-surface-800 overflow-x-auto mb-2">
                        {t.lines?.join('\n')}
                      </pre>
                    ))}
                  </div>
                )}
                <div>
                  <h4 className="font-semibold text-warning-400 mb-2">📈 Stats</h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <span>Characters: {stats.character_count || 0}</span>
                    <span>Words: {stats.word_count || 0}</span>
                    <span>Lines: {stats.line_count || 0}</span>
                    <span>Paragraphs: {stats.paragraph_count || 0}</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="space-y-4">
                {!aiData ? (
                  <div className="text-center py-8">
                    <HiOutlineSparkles size={40} className="mx-auto text-primary-300 mb-3" />
                    <p style={{ color: 'var(--text-muted)' }} className="mb-4">Run AI analysis for summarization, keywords, and entity detection</p>
                    <button onClick={onRunAI} className="btn btn-primary">
                      <HiOutlineSparkles size={16} /> Run AI Analysis
                    </button>
                  </div>
                ) : (
                  <>
                    {aiData.summary && (
                      <div>
                        <h4 className="font-semibold text-primary-400 mb-2">📝 Summary</h4>
                        <p className="text-sm">{aiData.summary}</p>
                      </div>
                    )}
                    {aiData.keywords?.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-accent-400 mb-2">🔑 Keywords</h4>
                        <div className="flex flex-wrap gap-2">
                          {aiData.keywords.map((kw, i) => (
                            <span key={i} className="px-2 py-1 rounded-full text-xs font-medium bg-primary-500/10 text-primary-500">
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {aiData.entities?.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-warning-400 mb-2">🏷️ Entities</h4>
                        <div className="space-y-1">
                          {aiData.entities.map((e, i) => (
                            <div key={i} className="flex items-center gap-2 text-xs">
                              <span className={`entity-${e.type} font-medium`}>{e.type.toUpperCase()}</span>
                              <span>{e.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {Object.keys(aiData.invoice_fields || {}).length > 0 && (
                      <div>
                        <h4 className="font-semibold text-danger-400 mb-2">🧾 Invoice Fields</h4>
                        {Object.entries(aiData.invoice_fields).map(([key, val]) => (
                          <div key={key} className="flex justify-between text-sm py-1 border-b border-surface-200 dark:border-surface-700">
                            <span className="capitalize">{key.replace('_', ' ')}</span>
                            <span className="font-semibold">{val}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Text-to-Speech */}
          <div className="mt-3">
            <TextToSpeech text={data.extracted_text || ''} />
          </div>
        </div>
      </div>

      {/* Export panel */}
      <ExportPanel docId={data.doc_id} />
    </div>
  );
}
