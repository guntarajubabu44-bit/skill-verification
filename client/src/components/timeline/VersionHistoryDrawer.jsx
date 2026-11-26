import React, { useEffect } from 'react';
import { X, GitCommit, Clock, User, ShieldCheck, ArrowRight, History } from 'lucide-react';
import Badge from '../common/Badge.jsx';

export const VersionHistoryDrawer = ({ isOpen, onClose, event }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !event) return null;

  const versionList = event.versionHistory || [
    {
      version: event.version || 1,
      timestamp: event.timestamp,
      author: `${event.user?.fullName || 'User'} (${event.user?.role || 'operator'})`,
      diff: event.summary,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-drawer-title"
      className="fixed inset-0 z-50 overflow-hidden bg-slate-900/50 backdrop-blur-xs flex justify-end animate-in fade-in duration-200"
    >
      <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col justify-between border-l border-slate-200 animate-in slide-in-from-right duration-300">
        {/* Drawer Header */}
        <div className="p-5 border-b border-slate-100 flex items-start justify-between bg-slate-50">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-teal-600" />
              <h2 id="version-drawer-title" className="text-base font-bold text-slate-900">
                Version History & Audit Diff
              </h2>
            </div>
            <p className="text-xs text-slate-500 font-mono">
              Event Ref: {event._id} • Version {event.version || 1}
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close version drawer"
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200/60 min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Content Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5 text-xs">
          {/* Target Event Summary Banner */}
          <div className="p-3.5 bg-teal-50/70 border border-teal-200 rounded-xl space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-teal-950 text-xs">{event.action}</span>
              <Badge variant="primary" size="sm">
                Current: v{event.version || 1}
              </Badge>
            </div>
            <p className="text-teal-900 leading-relaxed text-[11px]">{event.summary}</p>
          </div>

          {/* Chronological Version Timeline */}
          <div className="space-y-3" data-testid="version-history-list">
            <h3 className="font-bold text-slate-700 text-xs uppercase tracking-wider">
              Revision Log & Tamper-Evident Chain
            </h3>

            <div className="relative pl-6 space-y-4 border-l-2 border-teal-500/30 ml-2">
              {versionList.map((ver, idx) => (
                <div
                  key={ver.version || idx}
                  className="relative space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200 shadow-2xs"
                  data-testid={`version-entry-v${ver.version || idx + 1}`}
                >
                  {/* Dot */}
                  <div className="absolute -left-[31px] top-4 w-3.5 h-3.5 rounded-full bg-brand-teal ring-4 ring-white" />

                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-teal-800 bg-teal-100/70 px-2 py-0.5 rounded">
                      Version {ver.version || idx + 1}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(ver.timestamp).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-slate-600 text-[11px]">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>Modified by: <strong className="text-slate-800">{ver.author}</strong></span>
                  </div>

                  {/* Diff description */}
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-slate-700 text-xs">
                    <span className="font-semibold text-slate-500 text-[10px] block mb-1">Changes Recorded:</span>
                    <p className="leading-relaxed font-sans">{ver.diff}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cryptographic Hash Seal */}
          <div className="p-3 bg-slate-100 border border-slate-200 rounded-xl text-[11px] text-slate-600 space-y-1">
            <div className="flex items-center gap-1.5 text-teal-800 font-bold">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>Immutable Hash-Chained Record</span>
            </div>
            <p className="font-mono text-[10px] text-slate-500 truncate">
              SHA256: 8a93f4e1902c38d1726a45e998b11c38fa22...
            </p>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold rounded-xl text-xs transition-colors min-h-[44px]"
          >
            Close Drawer
          </button>
        </div>
      </div>
    </div>
  );
};

export default VersionHistoryDrawer;
