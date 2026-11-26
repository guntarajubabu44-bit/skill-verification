import React, { useState } from 'react';
import { BarChart3, Table as TableIcon, ShieldCheck, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';

export const CareContinuumFunnel = ({ steps = [], mandalData = [] }) => {
  const { language } = useLanguage();
  const [activeTab, setActiveTab] = useState('chart'); // 'chart' | 'table'

  const maxCount = Math.max(...steps.map((s) => (typeof s.count === 'number' ? s.count : 5)), 1);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <span>{language === 'te' ? 'సంరక్షణ నిరంతర ప్రవాహం (కేర్ ఫన్నెల్)' : 'Oral Cancer Care Continuum Funnel'}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {language === 'te'
              ? 'గ్రామ స్క్రీనింగ్ నుండి ఆంకాలజీ చికిత్స వరకు రోగి ప్రయాణం యొక్క సమగ్ర విశ్లేషణ'
              : 'End-to-end patient journey conversion from doorstep screening to cancer therapy'}
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'chart'}
            onClick={() => setActiveTab('chart')}
            data-testid="toggle-chart-view"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[36px] transition-all ${
              activeTab === 'chart'
                ? 'bg-white text-brand-teal shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>{language === 'te' ? 'గ్రాఫ్ వీక్షణ' : 'Chart View'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'table'}
            onClick={() => setActiveTab('table')}
            data-testid="toggle-table-view"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[36px] transition-all ${
              activeTab === 'table'
                ? 'bg-white text-brand-teal shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TableIcon className="w-4 h-4" />
            <span>{language === 'te' ? 'యాక్సెస్ చేయగల పట్టిక' : 'Accessible Table'}</span>
          </button>
        </div>
      </div>

      {activeTab === 'chart' ? (
        <div className="space-y-4" data-testid="funnel-chart-container">
          {steps.map((step, idx) => {
            const isSuppressed = typeof step.count === 'string' && step.count.includes('<');
            const numericVal = isSuppressed ? 4 : Number(step.count) || 0;
            const pct = Math.max(4, Math.round((numericVal / maxCount) * 100));

            return (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-brand-teal/10 text-brand-teal text-[11px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="font-semibold text-slate-800">{step.stage}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="font-bold text-slate-900">
                      {isSuppressed ? (
                        <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded text-[11px] font-sans">
                          {language === 'te' ? 'సమాచారం నిరోధించబడింది (<5)' : 'Data suppressed (<5)'}
                        </span>
                      ) : (
                        step.count.toLocaleString()
                      )}
                    </span>
                    {!isSuppressed && maxCount > 0 && (
                      <span className="text-slate-400 text-[11px]">
                        ({Math.round((numericVal / maxCount) * 100)}%)
                      </span>
                    )}
                  </div>
                </div>

                {/* Accessible Bar with role="meter" */}
                <div
                  className="w-full bg-slate-100 rounded-full h-4 overflow-hidden"
                  role="meter"
                  aria-label={`${step.stage}: ${step.count}`}
                  aria-valuenow={numericVal}
                  aria-valuemin={0}
                  aria-valuemax={maxCount}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      idx === 0
                        ? 'bg-brand-teal'
                        : idx === 1
                        ? 'bg-brand-teal-600'
                        : idx === 2
                        ? 'bg-brand-orange'
                        : idx === 3
                        ? 'bg-blue-600'
                        : idx === 4
                        ? 'bg-purple-600'
                        : 'bg-emerald-600'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Accessible Table Alternative with complete WCAG aria structure */
        <div className="overflow-x-auto" data-testid="accessible-table-container">
          <table
            className="w-full text-left text-sm border-collapse"
            aria-label="District Oral Health Aggregate Statistics"
          >
            <caption className="text-left text-xs text-slate-500 mb-2 font-medium">
              {language === 'te'
                ? 'పట్టిక 1: దశల వారీగా సంరక్షణ నిరంతర గణాంకాలు (గ్రామం నుండి ఆంకాలజీ)'
                : 'Table 1: Step-by-step care continuum funnel metrics (Village to Oncology)'}
            </caption>
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <th scope="col" className="py-3 px-4">
                  {language === 'te' ? 'దశ / స్థానం' : 'Care Continuum Stage'}
                </th>
                <th scope="col" className="py-3 px-4 text-right">
                  {language === 'te' ? 'మొత్తం రోగుల సంఖ్య' : 'Aggregate Patient Count'}
                </th>
                <th scope="col" className="py-3 px-4 text-right">
                  {language === 'te' ? 'స్క్రీనింగ్ శాతంలో' : '% of Screened'}
                </th>
                <th scope="col" className="py-3 px-4 text-left">
                  {language === 'te' ? 'గోప్యత గమనిక' : 'Privacy Status'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {steps.map((step, idx) => {
                const isSuppressed = typeof step.count === 'string' && step.count.includes('<');
                const numericVal = isSuppressed ? 4 : Number(step.count) || 0;
                const pct = maxCount > 0 ? Math.round((numericVal / maxCount) * 100) : 0;

                return (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    <th scope="row" className="py-3 px-4 font-medium text-slate-900">
                      {idx + 1}. {step.stage}
                    </th>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                      {isSuppressed ? (
                        <span className="text-amber-700 font-sans">
                          {language === 'te' ? 'నిరోధించబడింది (<5)' : '<5 (Suppressed)'}
                        </span>
                      ) : (
                        step.count.toLocaleString()
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600">
                      {isSuppressed ? '—' : `${pct}%`}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {isSuppressed
                        ? (language === 'te' ? 'DPDP చట్టం కింద దాచబడింది' : 'Suppressed under DPDP Act')
                        : (language === 'te' ? 'ప్రజా సమీకృత గణాంకం' : 'Public Aggregate')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Mandal Breakdown Section */}
      {mandalData.length > 0 && (
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            {language === 'te' ? 'మండలాల వారీగా స్క్రీనింగ్ & బయాప్సీ పంపిణీ' : 'Mandal-Wise Screenings & Biopsy Distribution'}
          </h3>
          <div className="overflow-x-auto">
            <table
              className="w-full text-left text-xs border-collapse"
              aria-label="Mandal-Wise Breakdown Table"
            >
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                  <th scope="col" className="py-2.5 px-3">{language === 'te' ? 'మండలం' : 'Mandal'}</th>
                  <th scope="col" className="py-2.5 px-3 text-right">{language === 'te' ? 'స్క్రీనింగ్‌లు' : 'Screenings'}</th>
                  <th scope="col" className="py-2.5 px-3 text-right">{language === 'te' ? 'వైద్యుల సమీక్ష' : 'MO Reviews'}</th>
                  <th scope="col" className="py-2.5 px-3 text-right">{language === 'te' ? 'సిఫార్సులు' : 'Referrals'}</th>
                  <th scope="col" className="py-2.5 px-3 text-right">{language === 'te' ? 'బయాప్సీలు' : 'Biopsies'}</th>
                  <th scope="col" className="py-2.5 px-3 text-right">{language === 'te' ? 'క్యాన్సర్లు' : 'Cancers'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mandalData.map((m, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    <th scope="row" className="py-2 px-3 font-semibold text-slate-900">{m.mandal}</th>
                    <td className="py-2 px-3 text-right font-mono">{m.screenings}</td>
                    <td className="py-2 px-3 text-right font-mono">{m.reviews}</td>
                    <td className="py-2 px-3 text-right font-mono">{m.referrals}</td>
                    <td className="py-2 px-3 text-right font-mono">
                      {m.biopsies === '< 5' ? (
                        <span className="text-amber-700 font-medium">{language === 'te' ? '<5 (నిరోధించబడింది)' : '<5 (Suppressed)'}</span>
                      ) : (
                        m.biopsies
                      )}
                    </td>
                    <td className="py-2 px-3 text-right font-mono">
                      {m.cancers === '< 5' ? (
                        <span className="text-amber-700 font-medium">{language === 'te' ? '<5 (నిరోధించబడింది)' : '<5 (Suppressed)'}</span>
                      ) : (
                        m.cancers
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default CareContinuumFunnel;
