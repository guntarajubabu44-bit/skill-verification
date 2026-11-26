import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Stethoscope,
  Calendar,
  MapPin,
  Search,
  Filter,
  Star,
  ShieldCheck,
  Video,
  Award,
  Building2,
  Clock,
  ArrowRight,
  UserCheck,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import VoiceGuidanceButton from '../../components/common/VoiceGuidanceButton.jsx';
import { DOCTORS_DATA } from '../../data/doctorsData.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

export const DoctorsPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { language } = useLanguage();

  const isTelugu = language === 'te';
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all'); // 'all', 'primary_care', 'surgical_oncology', 'pathology'

  const categories = [
    { id: 'all', labelEn: 'All Clinicians', labelTe: 'అన్ని విభాగాల వైద్యులు' },
    { id: 'primary_care', labelEn: 'PHC Medical Officers', labelTe: 'PHC వైద్యాధికారులు' },
    { id: 'surgical_oncology', labelEn: 'Surgical Oncology', labelTe: 'సర్జికల్ ఆంకాలజీ' },
    { id: 'pathology', labelEn: 'Oral Pathology', labelTe: 'ఓరల్ పాథాలజీ' },
  ];

  const filteredDoctors = DOCTORS_DATA.filter((doc) => {
    const matchesCategory = categoryFilter === 'all' || doc.category === categoryFilter;
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      doc.nameEn.toLowerCase().includes(query) ||
      doc.nameTe.toLowerCase().includes(query) ||
      doc.specialtyEn.toLowerCase().includes(query) ||
      doc.facilityEn.toLowerCase().includes(query) ||
      doc.mandal.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8" data-testid="doctors-page">
      <DisclaimerBanner variant="demo" />

      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-50 text-brand-teal border border-teal-200">
          <Stethoscope className="w-3.5 h-3.5" />
          <span>{isTelugu ? 'ధృవీకరించబడిన వైద్యులు & ఆంకాలజిస్టులు' : 'Empaneled Clinicians & Oncologists'}</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {isTelugu ? 'వైద్యుల జాబితా & టెలిమెడిసిన్ కన్సల్టేషన్' : 'Participating Doctors & Oncologists'}
        </h1>

        <p className="text-sm text-slate-600 leading-relaxed">
          {isTelugu
            ? 'పాడేరు ఐటిడిఎ పరిధిలోని ప్రాథమిక ఆరోగ్య కేంద్ర వైద్యులు మరియు విశాఖపట్నం KGH రీజినల్ క్యాన్సర్ సెంటర్ స్పెషలిస్టుల ద్వారా టెలిమెడిసిన్ సంప్రదింపులు.'
            : 'Primary Health Centre medical officers and tertiary oncologists providing digital screening reviews, tissue biopsy coordination, and tele-oncology across ITDA Paderu.'}
        </p>

        <div className="pt-2 flex justify-center">
          <VoiceGuidanceButton
            text="Participating doctors and oncologists. Search by name, specialty, or hospital, and book tele-consultations."
            language={language}
            label={isTelugu ? 'వినండి' : 'Listen'}
          />
        </div>
      </div>

      {/* Search and Filters Bar */}
      <Card className="p-4 sm:p-5 space-y-4 bg-slate-50 border-slate-200">
        <div className="flex flex-col sm:flex-row gap-3 items-center">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={isTelugu ? 'వైద్యుల పేరు, విభాగం లేదా ఆసుపత్రి ద్వారా వెతకండి...' : 'Search by clinician name, specialty, hospital, or mandal...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
              data-testid="doctor-search-input"
            />
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-200/60">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                categoryFilter === cat.id
                  ? 'bg-brand-teal text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
              }`}
              data-testid={`filter-${cat.id}`}
            >
              {isTelugu ? cat.labelTe : cat.labelEn}
            </button>
          ))}
        </div>
      </Card>

      {/* Doctors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDoctors.map((doc) => {
          const docName = isTelugu ? doc.nameTe : doc.nameEn;
          const docRole = isTelugu ? doc.roleTe : doc.roleEn;
          const docFacility = isTelugu ? doc.facilityTe : doc.facilityEn;
          const docSpecialty = isTelugu ? doc.specialtyTe : doc.specialtyEn;

          return (
            <Card
              key={doc.id}
              className="p-6 flex flex-col justify-between hover:border-brand-teal transition-all hover:shadow-md space-y-5"
              data-testid={`doctor-card-${doc.id}`}
            >
              <div className="space-y-4">
                {/* Doctor Avatar + Badges */}
                <div className="flex items-start gap-4">
                  <div className="relative shrink-0">
                    <img
                      src={doc.avatar}
                      alt={doc.nameEn}
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-brand-teal/40 shadow-xs"
                    />
                    <span
                      className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full"
                      title="Available for Telemedicine"
                    />
                  </div>

                  <div className="space-y-1 min-w-0">
                    <Badge variant={doc.category === 'primary_care' ? 'teal' : 'amber'} size="sm">
                      {docRole}
                    </Badge>
                    <h3 className="font-extrabold text-slate-900 text-base leading-snug line-clamp-1">
                      {docName}
                    </h3>
                    <p className="text-xs font-semibold text-brand-teal-700 line-clamp-1">
                      {docSpecialty}
                    </p>
                  </div>
                </div>

                {/* Rating & Reg Info */}
                <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                  <span className="flex items-center gap-1 font-mono text-[11px] text-slate-600">
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    {doc.registrationNumber}
                  </span>
                  <span className="flex items-center gap-1 text-amber-600 font-semibold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {doc.rating} ({doc.experienceYears}y exp)
                  </span>
                </div>

                {/* Location & Next Availability */}
                <div className="space-y-2 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <Building2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{docFacility}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <span className="text-emerald-700 font-medium">
                      {doc.schedule.teleconsultationHours}
                    </span>
                  </div>
                </div>
              </div>

              {/* CTAs */}
              <div className="pt-4 border-t border-slate-100 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 text-xs justify-center"
                  onClick={() => navigate(`/doctors/${doc.id}`)}
                  data-testid={`view-details-${doc.id}`}
                >
                  <span>{isTelugu ? 'వివరాలు & స్లాట్లు' : 'View Profile'}</span>
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  className="flex-1 text-xs justify-center gap-1"
                  onClick={() => navigate(`/doctors/${doc.id}`)}
                  data-testid={`book-doc-${doc.id}`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>{isTelugu ? 'బుక్ చేయండి' : 'Book Call'}</span>
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {filteredDoctors.length === 0 && (
        <div className="text-center py-12 space-y-3">
          <Stethoscope className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="text-sm text-slate-500">
            {isTelugu ? 'ఎంచుకున్న ప్రమాణాలకు సరిపోలే వైద్యులు కనుగొనబడలేదు' : 'No doctors matched your search criteria.'}
          </p>
          <Button variant="outline" size="sm" onClick={() => { setSearchQuery(''); setCategoryFilter('all'); }}>
            {isTelugu ? 'ఫిల్టర్లు రీసెట్ చేయండి' : 'Reset Filters'}
          </Button>
        </div>
      )}
    </div>
  );
};

export default DoctorsPage;
