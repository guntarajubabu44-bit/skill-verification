import React from 'react';
import { History, Clock, ArrowRight, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';
import Badge from '../common/Badge.jsx';

export const AIHistoryList = ({
  history = [],
  selectedId = null,
  onSelectRun,
  className = '',
}) => {
  if (!history || history.length === 0) {
    return (
      <div className={`p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-1 ${className}`}>
        <History className="w-5 h-5 text-slate-500 mx-auto" />
        <p className="text-xs text-slate-400">No historical AI inferences recorded yet.</p>
      </div>
    );
  }

  const getStateBadge = (state) => {
    switch (state) {
      case 'SUSPICIOUS_FOR_CLINICAL_REVIEW':
        return <Badge variant="danger" size="sm">Suspicious Finding</Badge>;
      case 'IMAGE_INSUFFICIENT':
        return <Badge variant="warning" size="sm">Insufficient</Badge>;
      default:
        return <Badge variant="success" size="sm">No Finding</Badge>;
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-brand-teal" />
          <h3 className="text-sm font-bold text-slate-900">
            Append-Only AI Inference Audit Log
          </h3>
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          {history.length} Run(s) Logged
        </span>
      </div>

      <div className="space-y-2">
        {history.map((run, index) => {
          const isSelected = selectedId === (run._id || run.id || index);
          const time = new Date(run.timestamp || run.createdAt).toLocaleString('en-IN', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          });

          return (
            <div
              key={run._id || run.id || index}
              onClick={() => onSelectRun && onSelectRun(run)}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 text-xs min-h-[48px] ${
                isSelected
                  ? 'border-brand-teal bg-brand-teal-50/50 shadow-xs ring-1 ring-brand-teal'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                  #{history.length - index}
                </span>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 font-mono">
                      {run.modelName || 'aarogya-vision-demo-v1'} (v{run.modelVersion || '1.0.0'})
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500 text-[11px]">{time}</span>
                  </div>

                  <div className="text-[11px] text-slate-500 flex items-center gap-2">
                    <span>Provider: <strong className="uppercase">{run.provider || 'demo'}</strong></span>
                    {run.provenance?.inferenceLatencyMs && (
                      <span>Latency: {run.provenance.inferenceLatencyMs}ms</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {getStateBadge(run.state)}
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AIHistoryList;
