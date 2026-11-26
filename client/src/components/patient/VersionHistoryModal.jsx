import React from 'react';
import { History, X, User, Calendar, GitCommit, ShieldCheck } from 'lucide-react';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';

export const VersionHistoryModal = ({
  isOpen,
  onClose,
  versions = [],
  patientCode = '',
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-history-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[85vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-teal-50 text-brand-teal flex items-center justify-center shrink-0">
              <History className="w-6 h-6" />
            </div>
            <div>
              <h2 id="version-history-title" className="text-xl font-bold text-slate-900">
                Patient Audit & Version History
              </h2>
              <span className="text-xs font-mono text-brand-teal font-semibold">
                Record: {patientCode}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Explain Notice */}
        <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-brand-teal shrink-0 mt-0.5" />
          <span>
            Every demographic or clinical alteration is cryptographically version-stamped per Section 8 of DPDP Act 2023. Prior snapshots remain permanently immutable.
          </span>
        </div>

        {/* Versions Timeline List */}
        <div className="space-y-4">
          {versions.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              No historical revisions recorded. Currently on baseline version 1.
            </div>
          ) : (
            <div className="relative border-l-2 border-slate-200 ml-4 pl-6 space-y-6">
              {versions.map((ver, idx) => {
                const isCurrent = idx === 0;
                return (
                  <div key={ver._id || idx} className="relative space-y-2">
                    {/* Timeline Node Dot */}
                    <div
                      className={`absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 bg-white ${
                        isCurrent
                          ? 'border-brand-teal bg-brand-teal'
                          : 'border-slate-400'
                      }`}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          Version {ver.version || (versions.length - idx)}
                        </span>
                        {isCurrent && (
                          <Badge variant="teal" size="sm">
                            Active State
                          </Badge>
                        )}
                      </div>

                      <div className="text-xs text-slate-500 flex items-center gap-1.5 font-mono">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {ver.createdAt
                            ? new Date(ver.createdAt).toLocaleString()
                            : 'Baseline'}
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1.5">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>Modified By: <strong>{ver.modifiedByRole || 'Healthcare Worker (VHW)'}</strong></span>
                      </div>

                      {ver.reason && (
                        <div className="text-slate-600">
                          <em>Reason: "{ver.reason}"</em>
                        </div>
                      )}

                      {ver.changes && Object.keys(ver.changes).length > 0 && (
                        <div className="pt-1.5 border-t border-slate-200/60 font-mono text-[11px] text-slate-600">
                          {Object.entries(ver.changes).map(([k, v]) => (
                            <div key={k}>
                              <span className="text-brand-teal font-semibold">{k}:</span>{' '}
                              <span>{JSON.stringify(v)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Close Button */}
        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onClose}
          >
            Close History
          </Button>
        </div>
      </div>
    </div>
  );
};

export default VersionHistoryModal;
