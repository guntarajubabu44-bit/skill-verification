import React, { useState } from 'react';
import { Bus, Phone, MapPin, Clock, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import Card from '../common/Card.jsx';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { useToast } from '../common/Toast.jsx';

export const TransportSupportCard = ({ patient }) => {
  const { addToast } = useToast();
  const [requested, setRequested] = useState(false);

  const handleBookTransport = () => {
    setRequested(true);
    addToast('ITDA Tribal Feeder vehicle reservation request sent.', 'success');
  };

  return (
    <Card className="p-5 space-y-4 bg-white border-slate-200" data-testid="transport-support-card">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <Bus className="w-5 h-5 text-teal-600" />
          <h3 className="text-sm font-bold text-slate-800">
            Tribal Transport & Escort Logistics
          </h3>
        </div>
        <Badge variant="primary" size="sm">
          Cashless YSR Aarogyasri
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            <span>Transit Route:</span>
          </div>
          <p className="font-bold text-slate-900">
            {patient?.village || 'Village'}, {patient?.mandal || 'Mandal'} ➔ KGH Visakhapatnam
          </p>
          <span className="text-[11px] text-slate-500">
            Distance: ~95 km • Travel Time: ~3.5 hrs (Ghat Road)
          </span>
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
            <Phone className="w-3.5 h-3.5 text-slate-400" />
            <span>Emergency Fleet & Escort:</span>
          </div>
          <p className="font-bold text-slate-900">108 / ITDA Feeder Ambulance</p>
          <span className="text-[11px] text-teal-800 font-medium">
            ASHA Worker: Kumari Lakshmi (Escort Assigned)
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs pt-1">
        <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
          <ShieldCheck className="w-4 h-4 text-teal-600" />
          <span>Patient & 1 Attendant Travel Stipend Covered</span>
        </div>

        <Button
          size="sm"
          variant={requested ? 'outline' : 'secondary'}
          onClick={handleBookTransport}
          disabled={requested}
          className="min-h-[40px] text-xs"
          data-testid="book-transport-btn"
        >
          {requested ? 'Reservation Logged' : 'Request Feeder Transit'}
        </Button>
      </div>
    </Card>
  );
};

export default TransportSupportCard;
