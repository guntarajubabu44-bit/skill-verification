import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CalendarCheck,
  MapPin,
  Clock,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  PhoneCall,
  UserCheck,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import { useToast } from '../../components/common/Toast.jsx';

export const VhwTasksPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [tasks, setTasks] = useState([
    {
      id: 'task-001',
      patientCode: 'AD-GMAD-2026-0042',
      patientName: 'Korra Devudu',
      village: 'Nurmati',
      type: 'Post-Biopsy Wound Inspection',
      dueDate: 'Today (2026-03-28)',
      priority: 'high',
      notes: 'Check right buccal mucosa punch biopsy site for erythema or infection. Ensure antibiotic compliance.',
      completed: false,
    },
    {
      id: 'task-002',
      patientCode: 'AD-GMAD-2026-0043',
      patientName: 'Pangi Somamma',
      village: 'G. Madugula',
      type: 'Tobacco Cessation Counseling',
      dueDate: 'Tomorrow',
      priority: 'normal',
      notes: 'Second home visit for behavioral support to eliminate reverse chutta smoking.',
      completed: false,
    },
    {
      id: 'task-003',
      patientCode: 'AD-GMAD-2026-0035',
      patientName: 'Killo Ramu',
      village: 'Solabham',
      type: 'Missed KGH Consultation Follow-up',
      dueDate: 'Overdue (2 Days)',
      priority: 'urgent',
      notes: 'Missed scheduled tele-oncology session. Verify transport availability and assist with reschedule.',
      completed: false,
    },
  ]);

  const handleCompleteTask = (id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: true } : t))
    );
    addToast('Task marked as completed.', 'success');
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
              Frontline Follow-up Tasks
            </h1>
            <p className="text-xs text-slate-500 font-telugu">
              గ్రామంలో రోగుల ఫాలో-అప్ మరియు గృహ సందర్శన బాధ్యతలు
            </p>
          </div>
        </div>
      </div>

      {/* Task Cards Grid */}
      <div className="space-y-4">
        {tasks.map((task) => (
          <Card
            key={task.id}
            className={`p-6 space-y-4 border transition-all ${
              task.completed
                ? 'bg-slate-50 border-slate-200 opacity-70'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-brand-teal-50 text-brand-teal border border-brand-teal-200">
                    {task.patientCode}
                  </span>
                  <span className="text-sm font-extrabold text-slate-900">
                    {task.patientName}
                  </span>
                  <span className="text-xs text-slate-500">
                    • {task.village}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  {task.type}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    task.priority === 'urgent'
                      ? 'danger'
                      : task.priority === 'high'
                      ? 'warning'
                      : 'neutral'
                  }
                >
                  {task.dueDate}
                </Badge>
              </div>
            </div>

            <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
              {task.notes}
            </p>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500 font-medium">
                Cluster: Nurmati GP • PHC G. Madugula
              </span>

              {task.completed ? (
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" /> Completed
                </span>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => handleCompleteTask(task.id)}
                  leftIcon={<UserCheck className="w-4 h-4" />}
                  className="min-h-[44px]"
                >
                  Mark Completed / పూర్తి అయ్యింది
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default VhwTasksPage;
