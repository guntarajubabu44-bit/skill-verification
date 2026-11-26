import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Stethoscope,
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  Award,
  ShieldCheck,
  Star,
  CheckCircle2,
  Video,
  Building2,
  ArrowLeft,
  ChevronRight,
  UserCheck,
  AlertCircle,
  Share2,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import VoiceGuidanceButton from '../../components/common/VoiceGuidanceButton.jsx';
import { getDoctorById, DOCTORS_DATA } from '../../data/doctorsData.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';

export const DoctorDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { addToast } = useToast();

  const doctor = getDoctorById(id) || DOCTORS_DATA[0];
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingMode, setBookingMode] = useState('telemedicine');

  const isTelugu = language === 'te';
  const docName = isTelugu ? doctor.nameTe : doctor.nameEn;
  const docRole = isTelugu ? doctor.roleTe : doctor.roleEn;
  const docFacility = isTelugu ? doctor.facilityTe : doctor.facilityEn;
  const docSpecialty = isTelugu ? doctor.specialtyTe : doctor.specialtyEn;
  const docBio = isTelugu ? doctor.bioTe : doctor.bioEn;

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      addToast(
        isTelugu
          ? 'వైద్యుల ప్రొఫైల్ లింక్ కాపీ చేయబడింది'
          : 'Doctor profile link copied to clipboard',
        'success'
      );
    }
  };

  const handleBookSlot = (slot) => {
    setSelectedSlot(slot);
    setBookingMode(slot.type);
    setShowBookingModal(true);
  };

  const confirmBooking = () => {
    setShowBookingModal(false);
    addToast(
      isTelugu
        ? `అపాయింట్‌మెంట్ విజయవంతంగా నమోదు చేయబడింది (${selectedSlot.day} ${selectedSlot.time})`
        : `Consultation confirmed with ${doctor.nameEn} on ${selectedSlot.day} at ${selectedSlot.time}`,
      'success'
    );
    navigate(`/telemedicine/consultations/apt-001?doctor=${doctor.id}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8" data-testid="doctor-details-page">
      <DisclaimerBanner variant="demo" />

      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs sm:text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-brand-teal transition-colors">
          {isTelugu ? 'హోమ్' : 'Home'}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link to="/doctors" className="hover:text-brand-teal transition-colors">
          {isTelugu ? 'వైద్యులు' : 'Doctors'}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-slate-900 truncate">{docName}</span>
      </nav>

      {/* Main Profile Header Card */}
      <Card className="p-6 sm:p-8 relative overflow-hidden border-slate-200">
        <div className="flex flex-col md:flex-row gap-6 lg:gap-8 items-start md:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
            {/* Avatar with Status Indicator */}
            <div className="relative shrink-0">
              <img
                src={doctor.avatar}
                alt={doctor.nameEn}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-2 border-brand-teal shadow-md"
              />
              <span
                className="absolute bottom-1 right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full"
                title={isTelugu ? 'ఆన్‌లైన్ / అందుబాటులో ఉన్నారు' : 'Online / Available'}
              />
            </div>

            {/* Doctor Titles & Reg Info */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="teal" size="sm" className="font-bold">
                  {docRole}
                </Badge>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {isTelugu ? 'ధృవీకరించబడిన వైద్యులు' : 'Verified APMC Practitioner'}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {docName}
              </h1>

              <p className="text-sm font-semibold text-brand-teal-700">
                {docSpecialty}
              </p>

              <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-500 pt-1">
                <span className="flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  {docFacility}
                </span>
                <span className="flex items-center gap-1 font-mono text-slate-600">
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  {doctor.registrationNumber}
                </span>
                <span className="flex items-center gap-1 text-amber-600 font-semibold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {doctor.rating} ({doctor.reviewsCount} {isTelugu ? 'సమీక్షలు' : 'reviews'})
                </span>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap sm:flex-col gap-2.5 w-full md:w-auto shrink-0">
            <Button
              variant="primary"
              size="md"
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 shadow-sm"
              onClick={() => handleBookSlot(doctor.weeklySlots[0])}
              data-testid="book-telemedicine-btn"
            >
              <Video className="w-4 h-4" />
              <span>{isTelugu ? 'వీడియో సంప్రదింపు బుక్ చేయండి' : 'Book Tele-Consultation'}</span>
            </Button>

            <div className="flex items-center gap-2 w-full">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 flex items-center justify-center gap-1.5 text-xs"
                onClick={() => navigate('/appointments/book')}
              >
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span>{isTelugu ? 'OPD అపాయింట్‌మెంట్' : 'In-Person OPD'}</span>
              </Button>

              <VoiceGuidanceButton
                text={`${docName}. ${docRole}. ${docSpecialty}. ${docFacility}.`}
                language={language}
                label={isTelugu ? 'వినండి' : 'Listen'}
              />

              <button
                type="button"
                onClick={handleShare}
                className="p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-100 border border-slate-200 transition-colors"
                title={isTelugu ? 'షేర్ చేయండి' : 'Share Profile'}
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Clinical Stats Ribbon */}
        <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="text-xl sm:text-2xl font-black text-slate-900">
              {doctor.experienceYears}+
            </div>
            <div className="text-xs text-slate-500 font-medium">
              {isTelugu ? 'సంవత్సరాల అనుభవం' : 'Years Experience'}
            </div>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="text-xl sm:text-2xl font-black text-brand-teal">
              {doctor.stats.screeningsReviewed}
            </div>
            <div className="text-xs text-slate-500 font-medium">
              {isTelugu ? 'పరిశీలించిన స్క్రీనింగ్‌లు' : 'Screenings Reviewed'}
            </div>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="text-xl sm:text-2xl font-black text-emerald-600">
              {doctor.stats.teleConsultations}
            </div>
            <div className="text-xs text-slate-500 font-medium">
              {isTelugu ? 'టెలిమెడిసిన్ కన్సల్టేషన్లు' : 'Tele-Consultations'}
            </div>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="text-xl sm:text-2xl font-black text-amber-600">
              &lt; {doctor.stats.avgTurnaroundHours}h
            </div>
            <div className="text-xs text-slate-500 font-medium">
              {isTelugu ? 'సగటు నిర్ణయ సమయం' : 'Avg Turnaround'}
            </div>
          </div>
        </div>
      </Card>

      {/* Grid: 2 Columns (Details & Schedule) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Bio, Expertise, Facility (2 Cols) */}
        <div className="lg:col-span-2 space-y-8">
          {/* Biography Card */}
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-brand-teal" />
              <span>{isTelugu ? 'వైద్యుల పరిచయం' : 'Doctor Overview & Background'}</span>
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {docBio}
            </p>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-4 text-xs text-slate-600">
              <div>
                <span className="font-semibold text-slate-900 block">
                  {isTelugu ? 'మాట్లాడే భాషలు:' : 'Languages Spoken:'}
                </span>
                <span>{doctor.languages.join(', ')}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-900 block">
                  {isTelugu ? 'కన్సల్టేషన్ విధానాలు:' : 'Consultation Modes:'}
                </span>
                <span>Telemedicine Video & Physical Facility OPD</span>
              </div>
            </div>
          </Card>

          {/* Clinical Focus & Sub-Specialties */}
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-brand-teal" />
              <span>{isTelugu ? 'క్లినికల్ నైపుణ్యాలు & ప్రత్యేకతలు' : 'Clinical Specialties & Core Focus'}</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {doctor.subSpecialties.map((sub, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-teal-50/60 border border-teal-100 text-slate-800 text-xs font-medium"
                >
                  <CheckCircle2 className="w-4 h-4 text-brand-teal shrink-0 mt-0.5" />
                  <span>{sub}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Hospital & Facility Card */}
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-brand-teal" />
              <span>{isTelugu ? 'ఆసుపత్రి / ఆరోగ్య కేంద్రం వివరాలు' : 'Hospital & Practice Location'}</span>
            </h2>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs sm:text-sm">
              <div className="font-bold text-slate-900 text-base">{docFacility}</div>
              <div className="flex items-start gap-2 text-slate-600">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>{isTelugu ? doctor.addressTe : doctor.addressEn}</span>
              </div>
              <div className="flex items-center gap-4 text-slate-600 pt-1">
                <span className="flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <span>{doctor.contactPhone}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <span>{doctor.email}</span>
                </span>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Weekly Schedule & Slot Booking */}
        <div className="space-y-6">
          <Card className="p-6 space-y-5 sticky top-24">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-brand-teal" />
                <span>{isTelugu ? 'వారపు సమయాలు & స్లాట్లు' : 'Weekly Availability'}</span>
              </h2>
              <p className="text-xs text-slate-500">
                {isTelugu
                  ? 'వీడియో లేదా ప్రత్యక్ష సంప్రదింపు కొరకు స్లాట్ ఎంచుకోండి'
                  : 'Select an active slot to schedule an appointment'}
              </p>
            </div>

            {/* Schedule Highlights */}
            <div className="space-y-2 text-xs">
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-amber-900 flex items-start gap-2">
                <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block">{isTelugu ? 'టెలిమెడిసిన్ సమయాలు:' : 'Tele-Oncology Hours:'}</span>
                  <span>{doctor.schedule.teleconsultationHours}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 flex items-start gap-2">
                <Building2 className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block">{isTelugu ? 'ప్రత్యక్ష OPD సమయాలు:' : 'Physical OPD Schedule:'}</span>
                  <span>{doctor.schedule.opdHours}</span>
                </div>
              </div>
            </div>

            {/* Interactive Slot List */}
            <div className="space-y-2.5 pt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isTelugu ? 'రాబోయే అందుబాటు స్లాట్లు' : 'Available Consultation Slots'}
              </h3>

              <div className="space-y-2">
                {doctor.weeklySlots.map((slot, index) => {
                  const isAvailable = slot.available;
                  return (
                    <div
                      key={index}
                      className={`p-3 rounded-xl border transition-all flex items-center justify-between text-xs ${
                        isAvailable
                          ? 'border-slate-200 hover:border-brand-teal hover:bg-teal-50/30 cursor-pointer'
                          : 'border-slate-100 bg-slate-50 opacity-60 cursor-not-allowed'
                      }`}
                      onClick={() => isAvailable && handleBookSlot(slot)}
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          {slot.type === 'telemedicine' ? (
                            <Video className="w-3.5 h-3.5 text-brand-teal" />
                          ) : (
                            <Building2 className="w-3.5 h-3.5 text-slate-500" />
                          )}
                          <span>{slot.day}</span>
                        </div>
                        <div className="text-slate-500">{slot.time}</div>
                      </div>

                      <div>
                        {isAvailable ? (
                          <Badge variant="teal" size="sm">
                            {isTelugu ? 'బుక్ చేయండి' : 'Available'}
                          </Badge>
                        ) : (
                          <Badge variant="neutral" size="sm">
                            {isTelugu ? 'పూర్తయింది' : 'Full'}
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs justify-center"
                onClick={() => navigate('/doctors')}
              >
                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                <span>{isTelugu ? 'అన్ని వైద్యుల జాబితా' : 'View All Doctors'}</span>
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Booking Confirmation Dialog Modal */}
      {showBookingModal && selectedSlot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          data-testid="booking-modal"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-brand-teal flex items-center justify-center shrink-0">
                <Video className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-lg">
                  {isTelugu ? 'సంప్రదింపు నిర్ధారణ' : 'Confirm Consultation Booking'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isTelugu ? 'టెలిమెడిసిన్ వీడియో సంప్రదింపు స్లాట్' : 'Tele-oncology consultation slot reservation'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-700">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">{isTelugu ? 'వైద్యులు:' : 'Clinician:'}</span>
                <span className="font-bold text-slate-900">{docName}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">{isTelugu ? 'రోజు & సమయం:' : 'Schedule:'}</span>
                <span className="font-bold text-brand-teal">{selectedSlot.day}, {selectedSlot.time}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">{isTelugu ? 'విధానం:' : 'Consultation Mode:'}</span>
                <span className="font-bold uppercase text-slate-800">{selectedSlot.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">{isTelugu ? 'ఆసుపత్రి:' : 'Facility:'}</span>
                <span className="font-bold text-slate-800">{docFacility}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                {isTelugu
                  ? 'కాల్ ప్రారంభానికి ముందు SMS లేదా సిస్టమ్ ద్వారా సంప్రదింపు టోకెన్ విడుదల చేయబడుతుంది.'
                  : 'A secure short-lived consultation link will be dispatched before the scheduled session.'}
              </span>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setShowBookingModal(false)}
              >
                {isTelugu ? 'రద్దు చేయండి' : 'Cancel'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="flex-1 font-bold"
                onClick={confirmBooking}
                data-testid="confirm-booking-btn"
              >
                {isTelugu ? 'ఖరారు చేయండి' : 'Confirm Booking'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorDetailsPage;
