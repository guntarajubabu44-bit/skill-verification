import { Notification } from '../models/Notification.js';
import { logger } from '../utils/logger.js';

let ioInstance = null;

export const setSocketIOInstance = (io) => {
  ioInstance = io;
};

/**
 * Filter out sensitive clinical PII from outbound notification channels (SMS / WhatsApp)
 */
export const sanitizeNotificationContent = (content = '') => {
  if (typeof content !== 'string') return '';

  // Redact potential 12-digit Aadhaar, phone numbers, or biopsy/malignancy specifics
  return content
    .replace(/\b\d{4}\s?\d{4}\s?\d{4}\b/g, '[REDACTED_ID]')
    .replace(/\b(?:malignant|carcinoma|cancer|stage\s*[1-4iv]+)\b/gi, 'clinical consultation');
};

/**
 * Dispatches bilingual notifications across in-app, SMS, and WhatsApp channels
 */
export const sendNotification = async ({
  recipientId,
  recipientRole,
  channel = 'in_app',
  title,
  messageEn,
  messageTe,
  priority = 'routine',
  metadata = {},
}) => {
  // Non-sensitive PII guardrail for outbound notifications
  const cleanMessageEn = channel === 'in_app' ? messageEn : sanitizeNotificationContent(messageEn);
  const cleanMessageTe = channel === 'in_app' ? messageTe : sanitizeNotificationContent(messageTe);

  // 1. Persist notification
  const notification = await Notification.create({
    recipientId,
    recipientRole,
    channel,
    title,
    messageEn: cleanMessageEn,
    messageTe: cleanMessageTe,
    priority,
    metadata,
    isDispatched: true,
    dispatchedAt: new Date(),
  });

  // 2. In-App delivery via Socket.IO if active
  if (channel === 'in_app' && ioInstance) {
    try {
      ioInstance.to(`user:${recipientId}`).emit('notification', {
        id: notification._id,
        title,
        messageEn: cleanMessageEn,
        messageTe: cleanMessageTe,
        priority,
        timestamp: notification.dispatchedAt,
      });
    } catch (err) {
      logger.warn('Socket.IO notification emission skipped or failed', { err: err.message });
    }
  }

  // 3. Adapter stub for SMS & WhatsApp Gateway (e.g., C-DAC / NIC SMS Seva / WhatsApp Business API)
  if (channel === 'sms' || channel === 'whatsapp') {
    logger.info(`[TELEMEDICINE GATEWAY STUB] Dispatched ${channel.toUpperCase()} to recipient ${recipientId}`, {
      title,
      sampleText: cleanMessageEn,
    });
  }

  return notification;
};
