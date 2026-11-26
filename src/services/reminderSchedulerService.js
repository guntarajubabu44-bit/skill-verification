import { Appointment } from '../models/Appointment.js';
import { Referral } from '../models/Referral.js';
import { FollowUpTask } from '../models/FollowUpTask.js';
import { User } from '../models/User.js';
import { sendNotification } from './notificationService.js';
import { recordAuditEntry } from './auditService.js';
import { logger } from '../utils/logger.js';

// Sensitive clinical terms strictly prohibited from outbound SMS/WhatsApp/In-app patient messages
export const BANNED_CLINICAL_PATTERNS = [
  /\bcancer\b/i,
  /\bcarcinoma\b/i,
  /\bmalignan(?:t|cy)\b/i,
  /\btumou?r\b/i,
  /\boncology\b/i,
  /\bbiopsy\s+positive\b/i,
  /\bstage\s*[0-4ivx]+\b/i,
  /\bmetastasis\b/i,
  /క్యాన్సర్/u,
  /కణితి/u,
];

/**
 * Sanitizes outbound communication text to ensure zero clinical diagnosis/sensitive leakage
 */
export const sanitizeOutboundMessage = (message = '') => {
  if (typeof message !== 'string') return '';
  let sanitized = message;

  for (const pattern of BANNED_CLINICAL_PATTERNS) {
    const globalPattern = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g');
    sanitized = sanitized.replace(globalPattern, (match) => {
      return match.includes('క్యాన్సర్') || match.includes('కణితి')
        ? 'ఆరోగ్య పరీక్ష'
        : 'health consultation';
    });
  }

  return sanitized;
};

/**
 * Validates that outbound text contains zero sensitive terms
 */
export const hasSensitiveClinicalTerms = (message = '') => {
  if (typeof message !== 'string') return false;
  return BANNED_CLINICAL_PATTERNS.some((pattern) => {
    const cleanPattern = new RegExp(pattern.source, pattern.flags.replace('g', ''));
    return cleanPattern.test(message);
  });
};

/**
 * Multi-lingual message templates for patient navigation
 */
export const REMINDER_TEMPLATES = {
  upcoming_appointment: {
    en: (data) =>
      `Reminder from Aarogya Drishti: You have a scheduled health consultation at ${data.facilityName || 'your designated health center'} on ${data.dateStr} at ${data.timeStr}. Transport support is available. Call 104 or your local ASHA for assistance.`,
    te: (data) =>
      `ఆరోగ్య దృష్టి నుండి రిమైండర్: మీకు ${data.facilityName || 'ఆరోగ్య కేంద్రం'} వద్ద ${data.dateStr}న సమయం ${data.timeStr}కు వైద్య సంప్రదింపు షెడ్యూల్ చేయబడింది. రవాణా సదుపాయం అందుబాటులో ఉంది. సహాయం కోసం మీ ఆశా కార్యకర్తను లేదా 104ను సంప్రదించండి.`,
  },
  missed_appointment: {
    en: (data) =>
      `Aarogya Drishti Alert: You missed your scheduled health visit at ${data.facilityName || 'the medical facility'}. Your health checkup is important. Please connect with your patient navigator or ASHA worker to reschedule easily.`,
    te: (data) =>
      `ఆరోగ్య దృష్టి హెచ్చరిక: మీరు షెడ్యూల్ చేసిన వైద్య సందర్శనకు హాజరు కాలేదు. మీ ఆరోగ్య పరీక్ష చాలా ముఖ్యం. సులభంగా రీషెడ్యూల్ చేయడానికి మీ పేషెంట్ నేవిగేటర్ లేదా ఆశా కార్యకర్తను సంప్రదించండి.`,
  },
  escalation_level_1: {
    en: (data) =>
      `MO ESCALATION: Patient [${data.patientCode}] has missed overdue follow-up for $> 48$ hours. Immediate medical officer review advised.`,
    te: (data) =>
      `వైద్యాధికారి హెచ్చరిక: రోగి [${data.patientCode}] గడువు దాటిన ఫాలో-అప్‌కు 48 గంటలకు పైగా హాజరు కాలేదు. తక్షణ సమీక్ష అవసరం.`,
  },
  escalation_level_2: {
    en: (data) =>
      `DISTRICT ADMIN ESCALATION: Patient [${data.patientCode}] remains uncontacted for $> 72$ hours after multiple navigator attempts. District intervention required.`,
    te: (data) =>
      `జిల్లా అడ్మిన్ హెచ్చరిక: రోగి [${data.patientCode}] 72 గంటలకు పైగా సంప్రదింపులలో అందుబాటులో లేరు. జిల్లా స్థాయి జోక్యం అవసరం.`,
  },
};

/**
 * Format template message ensuring non-sensitive sanitization
 */
export const formatReminder = (templateKey, lang = 'te', data = {}) => {
  const templateGroup = REMINDER_TEMPLATES[templateKey] || REMINDER_TEMPLATES.upcoming_appointment;
  const templateFn = templateGroup[lang] || templateGroup.te;
  const rawText = templateFn(data);
  return sanitizeOutboundMessage(rawText);
};

/**
 * Automated reminder and escalation ladder execution
 */
export const runReminderAndEscalationEngine = async () => {
  const now = new Date();
  const next48Hours = new Date(now.getTime() + 48 * 3600 * 1000);

  let remindersSent = 0;
  let escalationsTriggered = 0;

  // 1. Send reminders for upcoming appointments (next 24-48 hours)
  const upcomingAppointments = await Appointment.find({
    status: 'scheduled',
    scheduledStart: { $gte: now, $lte: next48Hours },
    isDeleted: false,
  }).populate('patientId');

  for (const appt of upcomingAppointments) {
    const patient = appt.patientId;
    if (!patient) continue;

    const lang = patient.preferredLanguage || 'te';
    const dateStr = new Date(appt.scheduledStart).toLocaleDateString('en-IN');
    const timeStr = new Date(appt.scheduledStart).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const msgEn = formatReminder('upcoming_appointment', 'en', { dateStr, timeStr });
    const msgTe = formatReminder('upcoming_appointment', 'te', { dateStr, timeStr });

    await sendNotification({
      recipientId: patient._id,
      recipientRole: 'patient',
      channel: 'sms',
      title: 'Health Checkup Reminder / ఆరోగ్య పరీక్ష రిమైండర్',
      messageEn: msgEn,
      messageTe: msgTe,
      priority: 'routine',
      metadata: {
        appointmentId: appt._id,
        scheduledStart: appt.scheduledStart,
      },
    });

    remindersSent += 1;
  }

  // 2. Overdue Escalation Ladder: Scan pending FollowUpTasks
  const overdueTasks = await FollowUpTask.find({
    status: { $in: ['pending', 'in_progress', 'escalated'] },
    dueDate: { $lt: now },
    isDeleted: false,
  }).populate('patientId');

  for (const task of overdueTasks) {
    const elapsedHours = (now.getTime() - new Date(task.dueDate).getTime()) / (3600 * 1000);
    const patient = task.patientId;
    const patientCode = patient?.patientCode || 'PATIENT';

    // Level 0: 0 - 24 hours overdue -> Navigator attention
    if (elapsedHours < 24 && task.escalationLevel === 0) {
      task.status = 'escalated';
      task.escalationLevel = 1;
      task.escalatedAt = now;
      await task.save();

      // Alert MO (Level 1)
      const msgEn = formatReminder('escalation_level_1', 'en', { patientCode });
      const msgTe = formatReminder('escalation_level_1', 'te', { patientCode });

      await sendNotification({
        recipientId: task.navigatorId,
        recipientRole: 'mo',
        channel: 'in_app',
        title: `OVERDUE ESCALATION (LEVEL 1) - ${patientCode}`,
        messageEn: msgEn,
        messageTe: msgTe,
        priority: 'urgent',
        metadata: { taskId: task._id, patientId: patient?._id, level: 1 },
      });

      await recordAuditEntry({
        entityType: 'FollowUpTask',
        entityId: task._id,
        action: 'TASK_ESCALATED_LEVEL_1',
        actorId: 'SYSTEM_SCHEDULER',
        actorRole: 'system',
        patientId: patient?._id,
        metadata: { level: 1, elapsedHours: Math.round(elapsedHours) },
      });

      escalationsTriggered += 1;
    }
    // Level 1: > 48 hours overdue -> Escalate to District Admin (Level 2)
    else if (elapsedHours >= 48 && task.escalationLevel < 2) {
      task.escalationLevel = 2;
      task.escalatedAt = now;
      await task.save();

      const districtAdmin = await User.findOne({ role: 'district_admin', status: 'active' });
      const recipientId = districtAdmin ? districtAdmin._id : task.navigatorId;

      const msgEn = formatReminder('escalation_level_2', 'en', { patientCode });
      const msgTe = formatReminder('escalation_level_2', 'te', { patientCode });

      await sendNotification({
        recipientId,
        recipientRole: 'district_admin',
        channel: 'in_app',
        title: `DISTRICT OVERDUE ESCALATION (LEVEL 2) - ${patientCode}`,
        messageEn: msgEn,
        messageTe: msgTe,
        priority: 'emergency',
        metadata: { taskId: task._id, patientId: patient?._id, level: 2 },
      });

      await recordAuditEntry({
        entityType: 'FollowUpTask',
        entityId: task._id,
        action: 'TASK_ESCALATED_LEVEL_2',
        actorId: 'SYSTEM_SCHEDULER',
        actorRole: 'system',
        patientId: patient?._id,
        metadata: { level: 2, elapsedHours: Math.round(elapsedHours) },
      });

      escalationsTriggered += 1;
    }
  }

  logger.info(`Reminder engine cycle finished: ${remindersSent} reminders, ${escalationsTriggered} escalations.`);
  return { remindersSent, escalationsTriggered, executedAt: now.toISOString() };
};
