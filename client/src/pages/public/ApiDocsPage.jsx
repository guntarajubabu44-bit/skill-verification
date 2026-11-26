import React from 'react';
import { ExternalLink, Terminal, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ApiDocsPage = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Breadcrumb & Action Bar */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-teal transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Aarogya Drishti Home</span>
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-semibold text-brand-teal uppercase tracking-wider">
              Developer OpenAPI 3.0 Documentation
            </span>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/api/v1/docs/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-teal-50 text-brand-teal text-xs font-bold border border-teal-200 hover:bg-teal-100 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Raw Swagger in New Window</span>
            </a>
          </div>
        </div>
      </div>

      {/* Embedded Swagger UI Frame */}
      <div className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 flex flex-col">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex-1 min-h-[850px] flex flex-col">
          <div className="bg-slate-900 text-white px-6 py-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span className="font-mono">OpenAPI 3.0 Interactive Sandbox &bull; /api/v1/docs</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Backend Connected (Port 5000)</span>
            </div>
          </div>
          <iframe
            src="/api/v1/docs/"
            title="Aarogya Drishti OpenAPI Swagger Documentation"
            className="w-full flex-1 border-0 min-h-[850px]"
          />
        </div>
      </div>
    </div>
  );
};

export default ApiDocsPage;
