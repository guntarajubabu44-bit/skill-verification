import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  FileCheck2,
  AlertTriangle,
  Send,
  CalendarCheck2,
  Clock,
  TestTube2,
  Microscope,
  ShieldAlert,
  HeartPulse,
  UserX,
  Timer,
  Download,
  Filter,
  RotateCcw,
  ShieldCheck,
  Building2,
  MapPin,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { getDistrictAggregates, exportDistrictCsv } from '../../api/districtApi.js';
import CareContinuumFunnel from '../../components/district/CareContinuumFunnel.jsx';
import VoiceGuidanceButton from '../../components/common/VoiceGuidanceButton.jsx';
import Button from '../../components/common/Button.jsx';
import { TRIBAL_LOCATIONS } from '../../data/tribalLocations.js';

export const DistrictDashboardPage = () => {
  const { language } = useLanguage();
  const { addToast } = useToast();

  const [filters, setFilters] = useState({
    mandal: '',
    phc: '',
    village: '',
    startDate: '',
    endDate: '',
  });

  const [isExporting, setIsExporting] = useState(false);

  // Load aggregates
  const {
    data: aggregates,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['district-aggregates', filters],
    queryFn: () => getDistrictAggregates(filters),
    staleTime: 60000,
  });

  const handleFilterChange = (field, value) => {
    setFilters((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === 'mandal') {
        updated.phc = '';
        updated.village = '';
      }
      return updated;
    });
  };

  const handleResetFilters = () => {
    setFilters({
      mandal: '',
      phc: '',
      village: '',
      startDate: '',
      endDate: '',
    });
  };

  const handleExportCsv = async () => {
    try {
      setIsExporting(true);
      const csvData = await exportDistrictCsv(filters);
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
      const createUrl = window.URL?.createObjectURL || URL.createObjectURL;
      const url = createUrl ? createUrl(blob) : 'blob:district-aggregates';
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `aarogya-district-aggregates-${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (window.URL?.revokeObjectURL) {
        window.URL.revokeObjectURL(url);
      }

      addToast({
        type: 'success',
        title: language === 'te' ? 'ఎగుమతి పూర్తయింది' : 'Export Completed',
        message:
          language === 'te'
            ? 'సమీకృత గణాంకాల CSV విజయవంతంగా డౌన్‌లోడ్ చేయబడింది (వ్యక్తిగత వివరాలు లేవు).'
            : 'District aggregates CSV downloaded successfully (Zero individual PII).',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: language === 'te' ? 'ఎగుమతి విఫలమైంది' : 'Export Failed',
        message:
          language === 'te'
            ? 'CSV ఫైల్‌ను డౌన్‌లోడ్ చేయడం సాధ్యపడలేదు.'
            : 'Unable to export CSV file at this time.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const mandalOptions = Object.keys(TRIBAL_LOCATIONS);
  const selectedMandalData = filters.mandal ? TRIBAL_LOCATIONS[filters.mandal] : null;
  const phcOptions = selectedMandalData ? selectedMandalData.phcs : [];

  const voiceSummaryTe =
    'ఐటీడీఏ పాడేరు జిల్లా ఓరల్ క్యాన్సర్ గణాంకాల డ్యాష్‌బోర్డ్. ఇది పూర్తిగా సమగ్ర గణాంక సమాచారం మాత్రమే. ఇందులో ఎటువంటి వ్యక్తిగత రోగి పేర్లు లేదా గుర్తింపులు ఉండవు. 5 కంటే తక్కువ ఉన్న సమాచారం గోప్యతా చట్టం ప్రకారం నిరోధించబడింది.';
  const voiceSummaryEn =
    'ITDA Paderu District Oral Health Analytics Dashboard. This dashboard displays anonymized aggregate figures only. Zero patient names or identifiers are displayed. Cells with counts less than 5 are suppressed under DPDP privacy regulations.';

  // Render a stat card with small cell suppression support
  const renderStatCard = ({
    titleEn,
    titleTe,
    value,
    icon: Icon,
    colorClasses,
    unit = '',
    testId,
  }) => {
    const isSuppressed = typeof value === 'string' && value.includes('<');

    return (
      <div
        className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between transition-all hover:shadow-xs"
        data-testid={testId}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-bold text-slate-600 tracking-wide">
            {language === 'te' ? titleTe : titleEn}
          </span>
          <div className={`p-2.5 rounded-xl ${colorClasses.bg}`}>
            <Icon className={`w-5 h-5 ${colorClasses.text}`} />
          </div>
        </div>

        <div className="mt-4">
          {isLoading ? (
            <div className="h-8 w-24 bg-slate-100 animate-pulse rounded-lg" />
          ) : isSuppressed ? (
            <div>
              <span className="inline-block text-xs font-bold text-amber-800 bg-amber-100/80 px-2.5 py-1 rounded-lg border border-amber-200">
                {language === 'te' ? 'సమాచారం నిరోధించబడింది (<5)' : 'Data suppressed (<5)'}
              </span>
              <p className="text-[10px] text-amber-700/90 mt-1">
                {language === 'te' ? 'గోప్యత కొరకు 5 లోపు గణనలు దాచబడ్డాయి' : 'Suppressed under DPDP rules'}
              </p>
            </div>
          ) : (
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
                {value !== null && value !== undefined ? value.toLocaleString() : '—'}
              </span>
              {unit && <span className="text-xs font-semibold text-slate-500">{unit}</span>}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header with Title and Voice Guidance */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {language === 'te'
                ? 'జిల్లా స్థాయి ఓరల్ హెల్త్ ఎనలిటిక్స్'
                : 'District Oral Health Analytics Dashboard'}
            </h1>
            <VoiceGuidanceButton
              textTe={voiceSummaryTe}
              textEn={voiceSummaryEn}
              label={language === 'te' ? 'వాయిస్ సారాంశం' : 'Audio Summary'}
            />
          </div>
          <p className="text-sm text-slate-600 mt-1">
            {language === 'te'
              ? 'ఐటీడీఏ పాడేరు పరిధిలోని 11 షెడ్యూల్డ్ మండలాల సమగ్ర స్క్రీనింగ్ & క్లినికల్ గణాంకాలు'
              : 'ITDA Paderu Integrated Tribal Development Agency • Alluri Sitharama Raju (ASR) District'}
          </p>
        </div>

        {/* Export Button */}
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            onClick={handleExportCsv}
            disabled={isExporting || isLoading}
            className="min-h-[44px] border-brand-teal/30 hover:border-brand-teal text-brand-teal font-semibold gap-2"
            data-testid="export-district-csv-btn"
          >
            <Download className="w-4 h-4" />
            <span>
              {isExporting
                ? language === 'te'
                  ? 'ఎగుమతి అవుతోంది...'
                  : 'Exporting CSV...'
                : language === 'te'
                ? 'సమీకృత నివేదిక (CSV)'
                : 'Export Aggregates (CSV)'}
            </span>
          </Button>
        </div>
      </div>

      {/* Mandatory Privacy & Suppression Banner */}
      <div
        className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3.5 shadow-2xs"
        role="region"
        aria-label="Privacy & DPDP Compliance Banner"
      >
        <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-emerald-900 leading-relaxed">
          <span className="font-bold text-emerald-950 uppercase tracking-wide mr-1.5">
            {language === 'te' ? 'కఠినమైన ప్రజా గోప్యతా నియమాలు (DPDP Act):' : 'AGGREGATES ONLY & PRIVACY ASSURANCE:'}
          </span>
          {language === 'te'
            ? 'ఈ డ్యాష్‌బోర్డు మరియు ఎగుమతి చేయబడిన ఫైళ్ళలో ఎటువంటి రోగి పేర్లు, ఫోన్ నంబర్లు లేదా వ్యక్తిగత గుర్తింపులు ఉండవు. గిరిజన పల్లెల్లో రోగిని గుర్తించకుండా నిరోధించడానికి 5 కంటే తక్కువ ఉన్న సంఖ్యలు (< 5) స్వయంచాలకంగా నిరోధించబడతాయి.'
            : 'Zero patient names, phone numbers, or individual identifiers are rendered or exported. In accordance with clinical privacy standards and DPDP regulations, cells with counts strictly less than 5 (< 5) are automatically suppressed to prevent statistical re-identification.'}
        </div>
      </div>

      {/* Geographic & Date Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Filter className="w-4 h-4 text-brand-teal" />
            <span>{language === 'te' ? 'భౌగోళిక & తేదీ ఫిల్టర్లు' : 'Geographic & Temporal Filters'}</span>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-xs font-semibold text-slate-500 hover:text-brand-teal flex items-center gap-1 min-h-[32px] px-2 rounded-lg hover:bg-slate-50"
            data-testid="reset-filters-btn"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{language === 'te' ? 'ఫిల్టర్లు రీసెట్ చేయండి' : 'Reset Filters'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Mandal Filter */}
          <div>
            <label htmlFor="filter-mandal" className="block text-xs font-semibold text-slate-700 mb-1">
              {language === 'te' ? 'మండలం' : 'Mandal'}
            </label>
            <select
              id="filter-mandal"
              value={filters.mandal}
              onChange={(e) => handleFilterChange('mandal', e.target.value)}
              className="w-full text-xs font-medium border border-slate-300 rounded-xl px-3 py-2.5 bg-white text-slate-900 focus:ring-2 focus:ring-brand-teal min-h-[44px]"
              data-testid="filter-mandal-select"
            >
              <option value="">{language === 'te' ? 'అన్ని మండలాలు (మొత్తం జిల్లా)' : 'All Mandals (Entire District)'}</option>
              {mandalOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* PHC Filter */}
          <div>
            <label htmlFor="filter-phc" className="block text-xs font-semibold text-slate-700 mb-1">
              {language === 'te' ? 'ప్రాథమిక ఆరోగ్య కేంద్రం (PHC)' : 'PHC Center'}
            </label>
            <select
              id="filter-phc"
              value={filters.phc}
              onChange={(e) => handleFilterChange('phc', e.target.value)}
              disabled={!filters.mandal}
              className="w-full text-xs font-medium border border-slate-300 rounded-xl px-3 py-2.5 bg-white text-slate-900 focus:ring-2 focus:ring-brand-teal min-h-[44px] disabled:bg-slate-100 disabled:text-slate-400"
              data-testid="filter-phc-select"
            >
              <option value="">{language === 'te' ? 'అన్ని PHCలు' : 'All PHCs in Mandal'}</option>
              {phcOptions.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Village Filter */}
          <div>
            <label htmlFor="filter-village" className="block text-xs font-semibold text-slate-700 mb-1">
              {language === 'te' ? 'గ్రామం / పల్లె' : 'Village / Hamlet'}
            </label>
            <input
              id="filter-village"
              type="text"
              autoComplete="off"
              placeholder={language === 'te' ? 'గ్రామం పేరు నమోదు చేయండి' : 'Filter by village name'}
              value={filters.village}
              onChange={(e) => handleFilterChange('village', e.target.value)}
              className="w-full text-xs font-medium border border-slate-300 rounded-xl px-3 py-2.5 bg-white text-slate-900 focus:ring-2 focus:ring-brand-teal min-h-[44px]"
              data-testid="filter-village-input"
            />
          </div>

          {/* Start Date */}
          <div>
            <label htmlFor="filter-start-date" className="block text-xs font-semibold text-slate-700 mb-1">
              {language === 'te' ? 'ప్రారంభ తేదీ' : 'Start Date'}
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              className="w-full text-xs font-medium border border-slate-300 rounded-xl px-3 py-2 bg-white text-slate-900 focus:ring-2 focus:ring-brand-teal min-h-[44px]"
              data-testid="filter-start-date"
            />
          </div>

          {/* End Date */}
          <div>
            <label htmlFor="filter-end-date" className="block text-xs font-semibold text-slate-700 mb-1">
              {language === 'te' ? 'ముగింపు తేదీ' : 'End Date'}
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              className="w-full text-xs font-medium border border-slate-300 rounded-xl px-3 py-2 bg-white text-slate-900 focus:ring-2 focus:ring-brand-teal min-h-[44px]"
              data-testid="filter-end-date"
            />
          </div>
        </div>
      </div>

      {/* 14 Aggregate Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {renderStatCard({
          titleEn: 'Total Screenings',
          titleTe: 'మొత్తం స్క్రీనింగ్‌లు',
          value: aggregates?.totalScreenings,
          icon: Activity,
          colorClasses: { bg: 'bg-brand-teal/10', text: 'text-brand-teal' },
          testId: 'stat-total-screenings',
        })}

        {renderStatCard({
          titleEn: 'Doctor Reviews (Signed)',
          titleTe: 'వైద్యుల సమీక్షలు (సంతకం చేసినవి)',
          value: aggregates?.doctorReviews,
          icon: FileCheck2,
          colorClasses: { bg: 'bg-emerald-50', text: 'text-emerald-700' },
          testId: 'stat-doctor-reviews',
        })}

        {renderStatCard({
          titleEn: 'Suspicious Findings',
          titleTe: 'అనుమానాస్పద అసాధారణతలు',
          value: aggregates?.suspiciousFindings,
          icon: AlertTriangle,
          colorClasses: { bg: 'bg-amber-50', text: 'text-amber-700' },
          testId: 'stat-suspicious-findings',
        })}

        {renderStatCard({
          titleEn: 'Specialist Referrals',
          titleTe: 'స్పెషలిస్ట్ సిఫార్సులు',
          value: aggregates?.referrals,
          icon: Send,
          colorClasses: { bg: 'bg-blue-50', text: 'text-blue-700' },
          testId: 'stat-referrals',
        })}

        {renderStatCard({
          titleEn: 'Completed Appointments',
          titleTe: 'పూర్తయిన సంప్రదింపులు',
          value: aggregates?.completedAppointments,
          icon: CalendarCheck2,
          colorClasses: { bg: 'bg-teal-50', text: 'text-teal-700' },
          testId: 'stat-completed-appointments',
        })}

        {renderStatCard({
          titleEn: 'Overdue Cases',
          titleTe: 'గడువు దాటిన కేసులు',
          value: aggregates?.overdue,
          icon: Clock,
          colorClasses: { bg: 'bg-red-50', text: 'text-red-700' },
          testId: 'stat-overdue',
        })}

        {renderStatCard({
          titleEn: 'Biopsies Pending',
          titleTe: 'పెండింగ్‌లో ఉన్న బయాప్సీలు',
          value: aggregates?.biopsiesPending,
          icon: TestTube2,
          colorClasses: { bg: 'bg-indigo-50', text: 'text-indigo-700' },
          testId: 'stat-biopsies-pending',
        })}

        {renderStatCard({
          titleEn: 'Pathology Completed',
          titleTe: 'పాథాలజీ పూర్తయినవి',
          value: aggregates?.pathologyCompleted,
          icon: Microscope,
          colorClasses: { bg: 'bg-purple-50', text: 'text-purple-700' },
          testId: 'stat-pathology-completed',
        })}

        {renderStatCard({
          titleEn: 'Confirmed Precancers',
          titleTe: 'ధృవీకరించబడిన ముందస్తు క్యాన్సర్లు',
          value: aggregates?.clinicianConfirmedPrecancer,
          icon: ShieldAlert,
          colorClasses: { bg: 'bg-orange-50', text: 'text-orange-700' },
          testId: 'stat-precancers',
        })}

        {renderStatCard({
          titleEn: 'Confirmed Malignancies',
          titleTe: 'పాథాలజీ ధృవీకరించిన క్యాన్సర్లు',
          value: aggregates?.clinicianConfirmedCancer,
          icon: ShieldAlert,
          colorClasses: { bg: 'bg-rose-50', text: 'text-rose-700' },
          testId: 'stat-cancers',
        })}

        {renderStatCard({
          titleEn: 'Treatment Linkages',
          titleTe: 'చికిత్స అనుసంధానాలు',
          value: aggregates?.treatmentLinkage,
          icon: HeartPulse,
          colorClasses: { bg: 'bg-green-50', text: 'text-green-700' },
          testId: 'stat-treatment-linkages',
        })}

        {renderStatCard({
          titleEn: 'Loss to Follow-up',
          titleTe: 'సంప్రదింపుకు రాని రోగులు',
          value: aggregates?.lossToFollowUp,
          icon: UserX,
          colorClasses: { bg: 'bg-slate-100', text: 'text-slate-700' },
          testId: 'stat-loss-followup',
        })}

        {renderStatCard({
          titleEn: 'Avg Time to Review',
          titleTe: 'సమీక్షకు సగటు సమయం',
          value: aggregates?.avgTimeToReviewHours,
          unit: language === 'te' ? 'గంటలు' : 'Hours',
          icon: Timer,
          colorClasses: { bg: 'bg-cyan-50', text: 'text-cyan-700' },
          testId: 'stat-avg-review-time',
        })}

        {renderStatCard({
          titleEn: 'Avg Time to Diagnosis',
          titleTe: 'నిర్ధారణకు సగటు సమయం',
          value: aggregates?.avgTimeToDiagnosisDays,
          unit: language === 'te' ? 'రోజులు' : 'Days',
          icon: Timer,
          colorClasses: { bg: 'bg-sky-50', text: 'text-sky-700' },
          testId: 'stat-avg-diagnosis-time',
        })}
      </div>

      {/* Visual Chart and Accessible Table Alternative */}
      <CareContinuumFunnel
        steps={aggregates?.funnelSteps || []}
        mandalData={aggregates?.mandalBreakdown || []}
      />
    </div>
  );
};

export default DistrictDashboardPage;
