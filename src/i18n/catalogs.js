/**
 * Bilingual Server Message Catalogs (English & Telugu)
 * Standardized across all error codes, notifications, and status descriptions.
 */

export const ERROR_MESSAGES = {
  INTERNAL_ERROR: {
    en: 'An unexpected internal error occurred.',
    te: 'ఊహించని అంతర్గత లోపం సంభవించింది.',
  },
  VALIDATION_ERROR: {
    en: 'Request validation failed.',
    te: 'అభ్యర్థన డేటా చెల్లుబాటు కావడం లేదు.',
  },
  NOT_FOUND: {
    en: 'Requested resource was not found.',
    te: 'అభ్యర్థించిన వనరు కనుగొనబడలేదు.',
  },
  UNAUTHORIZED: {
    en: 'Authentication is required to access this resource.',
    te: 'ఈ వనరును యాక్సెస్ చేయడానికి ప్రామాణీకరణ అవసరం.',
  },
  FORBIDDEN: {
    en: 'Access denied. You do not have permission to perform this action.',
    te: 'యాక్సెస్ నిరాకరించబడింది. ఈ చర్యను చేయడానికి మీకు అనుమతి లేదు.',
  },
  INSUFFICIENT_PERMISSIONS: {
    en: 'Access denied. Your role is not authorized for this resource.',
    te: 'యాక్సెస్ నిరాకరించబడింది. మీ పాత్రకు ఈ వనరుకు అనుమతి లేదు.',
  },
  ILLEGAL_STATUS_TRANSITION: {
    en: 'The requested status transition is not permitted by the state machine.',
    te: 'కోరిన స్థితి మార్పు నిబంధనల ప్రకారం అనుమతించబడదు.',
  },
  PRIVILEGE_ESCALATION_BLOCKED: {
    en: 'Self-registration is only allowed for patients. Privileged roles must be created by an administrator.',
    te: 'స్వీయ నమోదు రోగులకు మాత్రమే అనుమతించబడుతుంది. ప్రత్యేక పాత్రలను అడ్మినిస్ట్రేటర్ మాత్రమే సృష్టించాలి.',
  },
  DISTRICT_ROLE_NO_PATIENT_ACCESS: {
    en: 'District Administration has access to de-identified aggregates only. Access to individual patient records is prohibited under DPDP Act data minimization.',
    te: 'జిల్లా పరిపాలనకు కేవలం సమగ్ర గణాంకాల యాక్సెస్ మాత్రమే ఉంటుంది. వ్యక్తిగత రోగి రికార్డుల యాక్సెస్ నిషేధించబడింది.',
  },
  BREAK_GLASS_REASON_REQUIRED: {
    en: 'You are not assigned to this patient. Cross-facility emergency access requires break-glass with a mandatory clinical reason.',
    te: 'ఈ రోగికి మీరు కేటాయించబడలేదు. అత్యవసర యాక్సెస్ కోసం బ్రేక్-గ్లాస్ కారణం తప్పనిసరి.',
  },
  PATHOLOGY_REPORT_REQUIRED: {
    en: 'Category pathology_confirmed_malignancy requires a verified biopsy or histopathology report reference.',
    te: 'పాథాలజీ నిర్ధారిత క్యాన్సర్‌కు బయాప్సీ లేదా హిస్టోపాథాలజీ నివేదిక సూచన తప్పనిసరి.',
  },
  AI_CANNOT_CONCLUDE: {
    en: 'AI advisory results alone can never establish a clinical conclusion. Clinician sign-off is mandatory.',
    te: 'AI ఫలితాలు స్వతంత్రంగా రోగ నిర్ధారణ చేయలేవు. వైద్యుని నిర్ధారణ తప్పనిసరి.',
  },
  RESCHEDULE_WINDOW_EXPIRED: {
    en: 'Appointments cannot be rescheduled within 4 hours of the scheduled time. Please contact patient navigation.',
    te: 'అపాయింట్‌మెంట్ సమయానికి 4 గంటల ముందు రీషెడ్యూల్ చేయడం సాధ్యం కాదు. దయచేసి పేషెంట్ నావిగేషన్‌ను సంప్రదించండి.',
  },
  DUPLICATE_ENTRY: {
    en: 'A record with this identifier already exists.',
    te: 'ఈ ఐడెంటిఫైయర్‌తో రికార్డు ఇప్పటికే ఉంది.',
  },
};

export const getLocalizedErrorMessage = (code, lang = 'en') => {
  const entry = ERROR_MESSAGES[code] || ERROR_MESSAGES.INTERNAL_ERROR;
  return lang === 'te' ? entry.te : entry.en;
};

