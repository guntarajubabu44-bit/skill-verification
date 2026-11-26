import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, ShieldCheck, HeartHandshake, MapPin, Phone, Mail } from 'lucide-react';

export const Footer = () => {
  const { t } = useTranslation();

  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-teal flex items-center justify-center text-white">
                <Activity className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-xl text-white tracking-tight">
                {t('brand.name')}
              </span>
            </Link>
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              {t('footer.desc')}
            </p>
            <div className="pt-2 flex flex-col gap-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand-teal shrink-0" />
                <span>ITDA Paderu, Alluri Sitharama Raju District, Andhra Pradesh</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-brand-teal shrink-0" />
                <span>Tribal Health Toll-Free: 104 / 108 Emergency</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-brand-teal shrink-0" />
                <span>aarohan-pilot@aarogya-drishti.local</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Navigation
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-brand-teal transition-colors">
                  {t('nav.home')}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-brand-teal transition-colors">
                  {t('nav.about')}
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-brand-teal transition-colors">
                  {t('nav.services')}
                </Link>
              </li>
              <li>
                <Link to="/health-workers" className="hover:text-brand-teal transition-colors">
                  {t('footer.workerSupport')}
                </Link>
              </li>
              <li>
                <Link to="/hospitals" className="hover:text-brand-teal transition-colors">
                  {t('footer.hospitalInfo')}
                </Link>
              </li>
              <li>
                <Link to="/doctors" className="hover:text-brand-teal transition-colors">
                  {t('nav.doctors')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Support Portals */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Care & Guidance
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/services" className="hover:text-brand-teal transition-colors">
                  Oral Screening Workflow
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-brand-teal transition-colors">
                  {t('footer.patientSupport')}
                </Link>
              </li>
              <li>
                <Link to="/hospitals" className="hover:text-brand-teal transition-colors">
                  King George Hospital (RCC)
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-brand-teal transition-colors">
                  Tribal Navigator Program
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-brand-teal transition-colors flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-brand-teal" />
                  <span>DPDP Compliance</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Governance */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Legal & Policies
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/privacy" className="hover:text-brand-teal transition-colors">
                  {t('footer.privacy')}
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-brand-teal transition-colors">
                  {t('footer.terms')}
                </Link>
              </li>
              <li>
                <Link
                  to="/docs"
                  className="hover:text-brand-teal transition-colors"
                >
                  API Sandbox &amp; Docs
                </Link>
              </li>
            </ul>

            <div className="mt-6 p-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
              <span className="text-[11px] text-amber-300 font-semibold uppercase block mb-1">
                Notice:
              </span>
              <p className="text-[11px] text-slate-400 leading-normal">
                Investigational decision-support prototype. All demo records are synthetic.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Sub-Footer */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>{t('footer.copyright')}</p>
          <div className="flex gap-6">
            <Link to="/privacy" className="hover:text-slate-400 transition-colors">
              DPDP Act 2023
            </Link>
            <Link to="/terms" className="hover:text-slate-400 transition-colors">
              Medical Device Disclaimer
            </Link>
            <Link to="/contact" className="hover:text-slate-400 transition-colors">
              {t('nav.contact')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
