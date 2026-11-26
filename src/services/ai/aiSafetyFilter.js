/**
 * AI Safety Guardrail Filter
 * Enforces Non-Negotiable Rule 3:
 * - AI output is advisory only ("NOT FOR CLINICAL USE").
 * - It NEVER confirms or rules out cancer.
 * - It NEVER stages cancer (e.g., Stage I-IV).
 * - It NEVER provides definitive diagnosis.
 */

const BANNED_PATTERNS = [
  { pattern: /\bcancer\s+confirmed\b/gi, label: 'cancer confirmed' },
  { pattern: /\bcancer\s+ruled\s*out\b/gi, label: 'cancer ruled out' },
  { pattern: /\bconfirmed\s+(?:oral\s+)?(?:cancer|carcinoma|malignancy)\b/gi, label: 'confirmed cancer/carcinoma' },
  { pattern: /\bdefinitively\s+diagnosed\b/gi, label: 'definitively diagnosed' },
  { pattern: /\bstage\s*(?:[1-4]|i{1,3}|iv)\b/gi, label: 'cancer staging' },
  { pattern: /\bmalignant\s+carcinoma\s+confirmed\b/gi, label: 'malignant carcinoma confirmed' },
  { pattern: /\bdiagnosis\s*:\s*(?:oral\s+)?(?:squamous\s+cell\s+)?carcinoma\b/gi, label: 'definitive diagnosis statement' },
  { pattern: /\b(?:no\s+need\s+for|unnecessary)\s+biopsy\b/gi, label: 'biopsy rule out' },
  { pattern: /\brules?\s+out\s+(?:oral\s+)?cancer\b/gi, label: 'rules out cancer' },
];

export const filterAIText = (inputText = '') => {
  if (!inputText || typeof inputText !== 'string') {
    return {
      sanitizedText: '',
      bannedPhrasesDetected: [],
      isFlagged: false,
    };
  }

  let sanitized = inputText;
  const detected = [];

  for (const { pattern, label } of BANNED_PATTERNS) {
    if (pattern.test(sanitized)) {
      detected.push(label);
      // Redact the prohibited claim with advisory disclaimer
      sanitized = sanitized.replace(
        pattern,
        '[ADVISORY FINDING - REQUIRES CLINICAL EXAMINATION BY MEDICAL OFFICER]'
      );
    }
  }

  return {
    sanitizedText: sanitized,
    bannedPhrasesDetected: detected,
    isFlagged: detected.length > 0,
  };
};

export const sanitizeStructuredFindings = (findings = {}) => {
  const detectedAll = [];

  let summaryNotes = findings.summaryNotes || '';
  const notesFilter = filterAIText(summaryNotes);
  if (notesFilter.isFlagged) {
    summaryNotes = notesFilter.sanitizedText;
    detectedAll.push(...notesFilter.bannedPhrasesDetected);
  }

  const sanitizedMorphology = [];
  if (Array.isArray(findings.morphology)) {
    for (const item of findings.morphology) {
      const morphFilter = filterAIText(item);
      if (morphFilter.isFlagged) {
        sanitizedMorphology.push(morphFilter.sanitizedText);
        detectedAll.push(...morphFilter.bannedPhrasesDetected);
      } else {
        sanitizedMorphology.push(item);
      }
    }
  }

  return {
    ...findings,
    morphology: sanitizedMorphology,
    summaryNotes,
    bannedPhrasesDetected: Array.from(new Set(detectedAll)),
    isFlagged: detectedAll.length > 0,
  };
};
