/**
 * ResultsPage — View results of a previously processed document.
 */

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getOcrResult, processAI } from '../services/api';
import ResultsView from '../components/ResultsView';
import { PageLoader } from '../components/LoadingSpinner';
import { useToast } from '../components/Toast';
import { HiOutlineArrowLeft } from 'react-icons/hi';

export default function ResultsPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [aiData, setAiData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const toast = useToast();

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const res = await getOcrResult(id);
        setResult(res);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [id]);

  const handleRunAI = async () => {
    try {
      toast.info('Running AI analysis...');
      const res = await processAI(id);
      setAiData(res.data);
      toast.success('AI analysis completed!');
    } catch (err) {
      toast.error(`AI analysis failed: ${err.message}`);
    }
  };

  if (loading) return <PageLoader text="Loading results..." />;

  if (error) {
    return (
      <div className="max-w-3xl mx-auto text-center py-16 animate-fade-in">
        <p className="text-danger-400 text-lg mb-4">⚠️ {error}</p>
        <Link to="/history" className="btn btn-primary no-underline">
          <HiOutlineArrowLeft size={16} /> Back to History
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <Link to="/history" className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800" style={{ color: 'var(--text-secondary)' }}>
          <HiOutlineArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Document Results</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{result?.data?.filename}</p>
        </div>
      </div>
      <ResultsView result={result} aiData={aiData} onRunAI={handleRunAI} />
    </div>
  );
}
