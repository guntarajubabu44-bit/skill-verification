import { Screening } from '../models/Screening.js';
import { Patient } from '../models/Patient.js';
import { Consent } from '../models/Consent.js';
import { createAuditEntry } from './auditService.js';

export const processBatchSync = async (items, vhwUser) => {
  const results = [];
  let appliedCount = 0;
  let conflictCount = 0;
  let rejectedCount = 0;

  for (const item of items) {
    const { idempotencyKey, clientId, action, clientVersion = 1, recordId, payload = {} } = item;

    try {
      // 1. Idempotency Check (Duplicate sync replay prevention)
      if (idempotencyKey) {
        const existingRecord = await Screening.findOne({
          $or: [{ clientRef: idempotencyKey }, { clientId: idempotencyKey }],
        });

        if (existingRecord) {
          results.push({
            clientId,
            idempotencyKey,
            status: 'applied',
            recordId: existingRecord._id,
            version: existingRecord.version,
            isReplay: true,
            message: 'Idempotent replay: Record already applied.',
          });
          appliedCount++;
          continue;
        }
      }

      // 2. Action: Create Screening
      if (action === 'create_screening') {
        const patient = await Patient.findById(payload.patientId);
        if (!patient) {
          results.push({
            clientId,
            idempotencyKey,
            status: 'rejected',
            error: {
              code: 'PATIENT_NOT_FOUND',
              messageEn: `Patient ${payload.patientId} not found on server.`,
              messageTe: 'రోగి సర్వర్‌లో కనుగొనబడలేదు.',
            },
          });
          rejectedCount++;
          continue;
        }

        // Active consent verification
        const hasConsent = await Consent.hasActiveConsent(patient._id, 'examination');
        if (!hasConsent) {
          results.push({
            clientId,
            idempotencyKey,
            status: 'rejected',
            error: {
              code: 'ACTIVE_CONSENT_REQUIRED',
              messageEn: 'No active consent found for this patient.',
              messageTe: 'ఈ రోగికి చురుకైన సమ్మతి లేదు.',
            },
          });
          rejectedCount++;
          continue;
        }

        const screening = await Screening.create({
          patientId: patient._id,
          vhwId: vhwUser._id,
          phcId: patient.address?.phc || vhwUser.phcId,
          symptomsSnapshot: payload.symptomsSnapshot || [],
          exposureSnapshot: payload.exposureSnapshot || [],
          priorityHint: payload.priorityHint || 'routine',
          clientRef: idempotencyKey,
          clientId,
          notes: payload.notes,
          status: 'submitted',
          submittedAt: new Date(), // Always server timestamp!
          version: 1,
        });

        await createAuditEntry({
          actorId: vhwUser._id,
          actorRole: vhwUser.role,
          action: 'OFFLINE_SCREENING_SYNCED',
          resourceType: 'Screening',
          resourceId: screening._id,
          patientId: patient._id,
          version: 1,
          afterState: {
            clientRef: idempotencyKey,
            clientId,
          },
        });

        results.push({
          clientId,
          idempotencyKey,
          status: 'applied',
          recordId: screening._id,
          version: 1,
        });
        appliedCount++;
      } else if (action === 'update_screening') {
        // 3. Action: Update Screening with Conflict Detection
        const screening = await Screening.findById(recordId || payload.screeningId);
        if (!screening) {
          results.push({
            clientId,
            idempotencyKey,
            status: 'rejected',
            error: {
              code: 'SCREENING_NOT_FOUND',
              messageEn: `Screening not found: ${recordId}`,
              messageTe: 'స్క్రీనింగ్ రికార్డు కనుగొనబడలేదు.',
            },
          });
          rejectedCount++;
          continue;
        }

        // Conflict check: server version vs client version
        if (screening.version > clientVersion) {
          results.push({
            clientId,
            idempotencyKey,
            status: 'conflict',
            serverVersion: screening.version,
            clientVersion,
            message: 'Server version is newer than client version. Conflict detected.',
          });
          conflictCount++;
          continue;
        }

        const beforeState = screening.toObject();

        if (payload.notes) screening.notes = payload.notes;
        if (payload.status) screening.status = payload.status;
        if (payload.priorityHint) screening.priorityHint = payload.priorityHint;

        screening.version = (screening.version || 1) + 1;
        await screening.save();

        await createAuditEntry({
          actorId: vhwUser._id,
          actorRole: vhwUser.role,
          action: 'OFFLINE_SCREENING_UPDATED',
          resourceType: 'Screening',
          resourceId: screening._id,
          patientId: screening.patientId,
          beforeState,
          afterState: screening.toObject(),
          version: screening.version,
        });

        results.push({
          clientId,
          idempotencyKey,
          status: 'applied',
          recordId: screening._id,
          version: screening.version,
        });
        appliedCount++;
      } else {
        results.push({
          clientId,
          idempotencyKey,
          status: 'rejected',
          error: {
            code: 'UNSUPPORTED_SYNC_ACTION',
            messageEn: `Unsupported sync action: ${action}`,
            messageTe: 'మద్దతు లేని చర్య.',
          },
        });
        rejectedCount++;
      }
    } catch (err) {
      results.push({
        clientId,
        idempotencyKey,
        status: 'rejected',
        error: {
          code: 'SYNC_ITEM_ERROR',
          messageEn: err.message || 'Error processing sync item.',
          messageTe: 'సింక్ ప్రాసెస్ చేయడంలో లోపం ఏర్పడింది.',
        },
      });
      rejectedCount++;
    }
  }

  return {
    totalItems: items.length,
    applied: appliedCount,
    conflicts: conflictCount,
    rejected: rejectedCount,
    results,
  };
};
