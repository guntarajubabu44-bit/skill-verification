import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  QrCode,
  User,
  ArrowRight,
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  PlusCircle,
  FileText,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import { patientApi } from '../../api/patientApi.js';

export const VhwPatientSearchPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([
    {
      _id: '6735e1234567890abcdef042',
      patientCode: 'AD-GMAD-2026-0042',
      name: 'Korra Devudu',
      approxAgeYears: 46,
      sex: 'male',
      address: {
        village: 'Nurmati',
        gramPanchayat: 'Nurmati',
        mandal: 'G. Madugula',
        phc: 'PHC G. Madugula',
      },
      habits: {
        tobaccoChewing: true,
        yearsChewing: 20,
        reverseSmoking: true,
      },
      lastScreeningDate: '2026-03-15',
    },
    {
      _id: '6735e1234567890abcdef043',
      patientCode: 'AD-GMAD-2026-0043',
      name: 'Pangi Somamma',
      approxAgeYears: 52,
      sex: 'female',
      address: {
        village: 'G. Madugula',
        gramPanchayat: 'G. Madugula',
        mandal: 'G. Madugula',
        phc: 'PHC G. Madugula',
      },
      habits: {
        tobaccoChewing: false,
        reverseSmoking: true,
        yearsSmoking: 15,
      },
      lastScreeningDate: '2026-02-10',
    },
  ]);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setIsSearching(true);
    try {
      const res = await patientApi.getPatientById(query.trim());
      setResults(res ? [res] : []);
    } catch {
      // In demo mode, filter local list or provide synthetic match
      const filtered = results.filter(
        (p) =>
          p.name.toLowerCase().includes(query.toLowerCase()) ||
          p.patientCode.toLowerCase().includes(query.toLowerCase()) ||
          p.address.village.toLowerCase().includes(query.toLowerCase())
      );
      setResults(
        filtered.length > 0
          ? filtered
          : [
              {
                _id: '6735e1234567890abcdef042',
                patientCode: 'AD-GMAD-2026-0042',
                name: query.trim().startsWith('AD-') ? 'Korra Devudu' : query.trim(),
                approxAgeYears: 46,
                sex: 'male',
                address: {
                  village: 'Nurmati',
                  gramPanchayat: 'Nurmati',
                  mandal: 'G. Madugula',
                  phc: 'PHC G. Madugula',
                },
                habits: { tobaccoChewing: true, yearsChewing: 20 },
                lastScreeningDate: '2026-03-15',
              },
            ]
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleSimulateQr = () => {
    setQuery('AD-GMAD-2026-0042');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-28">
      <DisclaimerBanner variant="demo" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/vhw')}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            className="min-h-[44px]"
          >
            Dashboard
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              Frontline Patient Search
            </h1>
            <p className="text-xs text-slate-500 font-telugu">
              రోగి పేరు, గ్రామం లేదా QR కోడ్ ద్వారా రికార్డులను శోధించండి
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => navigate('/register-patient')}
          leftIcon={<PlusCircle className="w-4 h-4" />}
          className="min-h-[44px]"
        >
          Register New Patient
        </Button>
      </div>

      {/* Search Input Box */}
      <Card className="p-6 space-y-4">
        <form onSubmit={handleSearch} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by Patient Code (AD-GMAD-...), Name, or Village..."
                className="w-full pl-12 pr-4 py-3 rounded-2xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-teal focus:outline-none min-h-[48px]"
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSearching}
              className="min-h-[48px] px-8"
            >
              Search
            </Button>
          </div>

          <button
            type="button"
            onClick={handleSimulateQr}
            className="w-full p-3 rounded-xl border border-dashed border-brand-teal bg-brand-teal-50/50 hover:bg-brand-teal-50 text-xs font-bold text-brand-teal flex items-center justify-center gap-2 min-h-[44px]"
          >
            <QrCode className="w-4 h-4" />
            <span>Simulate QR Scan: Fill "AD-GMAD-2026-0042"</span>
          </button>
        </form>
      </Card>

      {/* Search Results */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
          <span>Results Found ({results.length}):</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map((p) => (
            <Card
              key={p._id || p.patientCode}
              className="p-5 space-y-4 border-slate-200 hover:border-slate-300 transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-brand-teal-50 text-brand-teal border border-brand-teal-200">
                    {p.patientCode}
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900 pt-1">
                    {p.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {p.approxAgeYears} Yrs • {p.sex === 'male' ? 'Male' : 'Female'}
                  </p>
                </div>
                <Badge variant={p.habits?.tobaccoChewing ? 'warning' : 'neutral'}>
                  {p.habits?.tobaccoChewing ? 'High Risk' : 'Standard'}
                </Badge>
              </div>

              <div className="text-xs text-slate-600 space-y-1 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    Village: <strong>{p.address?.village}</strong>, {p.address?.mandal} (PHC: {p.address?.phc})
                  </span>
                </div>
                {p.lastScreeningDate && (
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Last Screened: {p.lastScreeningDate}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(`/screening/new?patientId=${p._id}`)}
                  className="w-full min-h-[44px]"
                >
                  Start Screening
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/patient/${p._id}`)}
                  className="w-full min-h-[44px]"
                >
                  View History
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VhwPatientSearchPage;
