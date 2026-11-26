import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  UserPlus,
  Search,
  Camera,
  Share2,
  CalendarCheck,
  RefreshCw,
  QrCode,
  MapPin,
  Clock,
  Sparkles,
  AlertCircle,
  X,
  User,
  ArrowRight,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import VhwTile from '../../components/vhw/VhwTile.jsx';
import { useOnlineStatus } from '../../context/OnlineStatusContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { screeningApi } from '../../api/screeningApi.js';
import { patientApi } from '../../api/patientApi.js';

export const VhwDashboardPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isOnline, pendingCount } = useOnlineStatus();

  // Search Modal State
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  // Fetch VHW Tasks Count
  const { data: vhwTasks } = useQuery({
    queryKey: ['vhwTasks'],
    queryFn: screeningApi.getVhwTasks,
    enabled: isOnline,
    retry: 1,
  });

  const tasksCount = vhwTasks?.dueFollowUps?.length || 0;

  // Search Patients handler
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setSearchError(null);

    try {
      // Lookup patient by ID or code
      const result = await patientApi.getPatientById(searchQuery.trim());
      setSearchResults(result ? [result] : []);
    } catch (err) {
      // In demo mode, if query is general, show synthetic match
      setSearchResults([
        {
          _id: '6735e1234567890abcdef042',
          patientCode: 'AD-GMAD-2026-0042',
          name: searchQuery.trim().startsWith('AD-') ? 'Korra Devudu' : searchQuery.trim(),
          approxAgeYears: 46,
          sex: 'male',
          address: { village: 'Nurmati', mandal: 'G. Madugula', phc: 'PHC G. Madugula' },
        },
      ]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleQrScanSimulate = () => {
    setSearchQuery('AD-GMAD-2026-0042');
    setSearchResults([
      {
        _id: '6735e1234567890abcdef042',
        patientCode: 'AD-GMAD-2026-0042',
        name: 'Korra Devudu',
        approxAgeYears: 46,
        sex: 'male',
        address: { village: 'Nurmati', mandal: 'G. Madugula', phc: 'PHC G. Madugula' },
      },
    ]);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-24">
      {/* Top Protocol Notice */}
      <DisclaimerBanner variant="demo" />

      {/* VHW Profile Hero Header */}
      <div className="bg-gradient-to-br from-brand-teal-800 to-brand-teal-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-brand-teal-700/60">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold uppercase tracking-wider backdrop-blur-sm border border-white/20">
              Frontline Health Worker Hub
            </span>
            <span className="text-brand-teal-300 font-telugu text-xs">
              ఆరోగ్య కార్యకర్త పోర్టల్
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Namaste, {user?.fullName || 'Kumari Lakshmi (ASHA)'}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-brand-teal-100">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-brand-orange-300 shrink-0" />
              <span>Assigned Cluster: <strong>Nurmati & G. Madugula Hamlets</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-brand-teal-300 shrink-0" />
              <span>Supervising PHC: <strong>G. Madugula</strong></span>
            </div>
          </div>
        </div>

        {/* Quick QR Search Trigger Button */}
        <Button
          type="button"
          variant="accent"
          size="lg"
          onClick={() => setSearchModalOpen(true)}
          leftIcon={<Search className="w-5 h-5" />}
          className="shadow-lg min-h-[48px] shrink-0"
        >
          Search / Scan Patient QR
        </Button>
      </div>

      {/* 6 Large Mobile-First Action Tiles Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
            Essential Frontline Health Workflows
          </h2>
          <span className="text-xs text-slate-500 font-telugu">
            ముఖ్యమైన ఆరోగ్య విధులు
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Tile 1: Register Patient */}
          <VhwTile
            title="Register Patient"
            titleTe="కొత్త రోగి నమోదు"
            descTe="గ్రామంలో నూతన రోగి వివరాలు మరియు సమ్మతి తీసుకుని డిజిటల్ హెల్త్ ఐడీ కార్డు ఇవ్వండి."
            icon={<UserPlus className="w-6 h-6" />}
            to="/register-patient"
            color="teal"
          />

          {/* Tile 2: Search Patient */}
          <VhwTile
            title="Search Patient"
            titleTe="రోగి వివరాల శోధన"
            descTe="పేరు, గ్రామం లేదా QR కోడ్ స్కాన్ చేసి రోగి మునుపటి స్క్రీనింగ్ చరిత్రను తనిఖీ చేయండి."
            icon={<Search className="w-6 h-6" />}
            to="/vhw/search"
            color="teal"
          />

          {/* Tile 3: New Screening */}
          <VhwTile
            title="New Oral Screening"
            titleTe="నోటి క్యాన్సర్ స్క్రీనింగ్"
            descTe="నాలుక, బుగ్గలు, అంగిలి తదితర 5 భాగాలను కెమెరాతో ఫోటో తీసి నాణ్యత తనిఖీ చేయండి."
            icon={<Camera className="w-6 h-6" />}
            to="/screening/new"
            color="orange"
          />

          {/* Tile 4: My Referrals */}
          <VhwTile
            title="My Referrals"
            titleTe="ఆసుపత్రి రిఫరల్స్"
            descTe="PHC లేదా కేజీహెచ్ ఆసుపత్రికి పంపిన రోగుల స్థితి మరియు టెలిమెడిసిన్ సమాచారం."
            icon={<Share2 className="w-6 h-6" />}
            to="/vhw/referrals"
            color="purple"
          />

          {/* Tile 5: Follow-up Tasks */}
          <VhwTile
            title="Follow-up Tasks"
            titleTe="ఫాలో-అప్ విధులు"
            descTe="ఈ రోజు గ్రామంలో కలవవలసిన అనుమానిత రోగులు మరియు మిస్డ్ అపాయింట్‌మెంట్లు."
            icon={<CalendarCheck className="w-6 h-6" />}
            to="/vhw/tasks"
            badge={tasksCount > 0 ? `${tasksCount} Tasks` : null}
            color="slate"
          />

          {/* Tile 6: Sync Status */}
          <VhwTile
            title="Sync & Offline Queue"
            titleTe="ఆఫ్‌లైన్ డేటా సింక్"
            descTe="ఇంటర్నెట్ లేనప్పుడు సేకరించిన రికార్డులను సురక్షితంగా సర్వర్‌కు పంపండి."
            icon={<RefreshCw className="w-6 h-6" />}
            to="/vhw/sync"
            badge={pendingCount > 0 ? `${pendingCount} Queued` : 'Synced ✓'}
            color={pendingCount > 0 ? 'orange' : 'teal'}
          />
        </div>
      </div>

      {/* Patient Search & QR Scan Modal */}
      {searchModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in"
        >
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Find Patient by ID, Name or QR
                </h3>
                <span className="text-xs text-slate-500 font-telugu">
                  రోగిని వెతకండి లేదా QR స్కాన్ చేయండి
                </span>
              </div>
              <button
                onClick={() => setSearchModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search Input Bar */}
            <form onSubmit={handleSearch} className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Enter Patient ID (AD-...) or Name"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSearching}
                  leftIcon={<Search className="w-4 h-4" />}
                >
                  Search
                </Button>
              </div>

              {/* QR Scan Button */}
              <button
                type="button"
                onClick={handleQrScanSimulate}
                className="w-full p-3 rounded-xl border border-dashed border-brand-teal bg-brand-teal-50/50 hover:bg-brand-teal-50 text-xs font-bold text-brand-teal flex items-center justify-center gap-2 min-h-[44px]"
              >
                <QrCode className="w-4 h-4" />
                <span>Simulate Scanning Patient QR Code (AD-GMAD-2026-0042)</span>
              </button>
            </form>

            {/* Search Results Display */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide block">
                Search Matches ({searchResults.length}):
              </span>

              {searchResults.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">
                  Search by patient code (e.g. AD-GMAD-2026-0042) or patient name.
                </p>
              ) : (
                <div className="space-y-2">
                  {searchResults.map((p) => (
                    <div
                      key={p._id || p.patientCode}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{p.name}</span>
                          <span className="font-mono text-xs font-bold text-brand-teal">
                            ({p.patientCode})
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          ~{p.approxAgeYears} yrs • {p.sex} • Village: {p.address?.village || 'Nurmati'}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSearchModalOpen(false);
                            navigate(`/patient/${p._id || p.patientCode}`);
                          }}
                        >
                          View History
                        </Button>
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            setSearchModalOpen(false);
                            navigate(`/screening/new?patientId=${p._id || p.patientCode}&code=${p.patientCode}`);
                          }}
                          leftIcon={<Camera className="w-4 h-4" />}
                        >
                          Screen
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VhwDashboardPage;
