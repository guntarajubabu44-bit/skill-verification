import React from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import { User, Mail, Shield, MapPin } from 'lucide-react';

export const ProfilePage = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">User Profile</h1>

      <Card className="space-y-6 p-8">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-brand-teal-100 text-brand-teal flex items-center justify-center font-bold text-2xl">
            {user?.fullName?.charAt(0) || 'U'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{user?.fullName || 'Active User'}</h2>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="teal" size="sm">
                Role: {user?.role?.toUpperCase() || 'PATIENT'}
              </Badge>
              <span className="text-xs text-slate-500">Authenticated Session</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-sm">
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-slate-400" />
            <div>
              <span className="text-xs text-slate-500 block">Email Address</span>
              <span className="font-medium text-slate-900">{user?.email || 'user@aarogya.gov.in'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-slate-400" />
            <div>
              <span className="text-xs text-slate-500 block">Security Status</span>
              <span className="font-medium text-emerald-600">Active / DPDP Governed</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ProfilePage;
