/**
 * Native, lightweight PDF 1.4 document generator for clinical referral slips.
 * Operates without external binary or native dependencies.
 */

export const generateReferralSlipPdf = (slipData) => {
  const patient = slipData.patient || {};
  const address = patient.address || {};
  const hospital = slipData.hospital || {};

  const lines = [
    'AAROGYA DRISHTI - GOVERNMENT OF ANDHRA PRADESH',
    'DEPARTMENT OF HEALTH, MEDICAL AND FAMILY WELFARE',
    'ITDA PADERU TRIBAL ORAL CANCER SCREENING AND REFERRAL NETWORK',
    '================================================================================',
    `OFFICIAL REFERRAL SLIP | CODE: ${slipData.referralCode || 'N/A'}`,
    `ISSUE DATE: ${new Date(slipData.referralDate || Date.now()).toLocaleDateString('en-IN')}`,
    `CLINICAL PRIORITY: ${(slipData.priority || 'ROUTINE').toUpperCase()}`,
    '--------------------------------------------------------------------------------',
    '1. PATIENT DEMOGRAPHIC DETAILS:',
    `  Patient ID:   ${patient.patientCode || 'N/A'}`,
    `  Full Name:    ${patient.name || 'N/A'}`,
    `  Age / Sex:    ${patient.approxAgeYears || '--'} Years / ${(patient.sex || '--').toUpperCase()}`,
    `  Location:     Village: ${address.village || 'N/A'}, Mandal: ${address.mandal || 'N/A'}`,
    `  Assigned PHC: ${address.phc || 'N/A'}`,
    '--------------------------------------------------------------------------------',
    '2. CLINICAL REFERRAL SPECIFICATION:',
    `  Designated Hospital: ${hospital.name || 'District Tertiary Cancer Center'}`,
    `  District / Location: ${hospital.district || 'Alluri Sitharama Raju'} (${hospital.mandal || ''})`,
    `  Target Specialty:    ${slipData.specialty || 'Head & Neck Oncology'}`,
    `  Clinical Reason:     ${slipData.reason || 'Mucosal lesion requiring specialist evaluation and biopsy'}`,
    '--------------------------------------------------------------------------------',
    '3. PATIENT INSTRUCTIONS & ENTITLEMENTS:',
    '  * Please present this referral slip at the Hospital Registration Counter.',
    '  * Consultations, biopsies, and surgeries are covered under Dr. YSR Aarogyasri.',
    '  * Telugu Instruction: Dhyachesi ee referral slip mariyu Aadhaar card teesukellandi.',
    '  * For Patient Navigator or 108/104 assistance, contact your local ASHA/VHW.',
    '================================================================================',
    'CONFIDENTIAL CLINICAL DOCUMENT - ISSUED BY PRIMARY HEALTH CENTRE MEDICAL OFFICER',
  ];

  let textStream = 'BT\n/F1 10 Tf\n40 780 Td\n18 TL\n';
  for (const line of lines) {
    const escaped = line
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
    textStream += `(${escaped}) '\n`;
  }
  textStream += 'ET\n';

  const streamLength = Buffer.byteLength(textStream, 'latin1');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n`,
    `4 0 obj\n<< /Length ${streamLength} >>\nstream\n${textStream}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [];

  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += objects[i];
  }

  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += 'xref\n0 6\n0000000000 65535 f \n';
  for (const offset of offsets) {
    pdf += `${offset.toString().padStart(10, '0')} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'latin1');
};
