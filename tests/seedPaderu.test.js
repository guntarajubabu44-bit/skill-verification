import { seedPaderuData, EVALUATOR_CREDENTIALS } from '../scripts/seedPaderu.js';
import { User } from '../src/models/User.js';
import { Patient } from '../src/models/Patient.js';
import { Facility } from '../src/models/Facility.js';
import { Screening } from '../src/models/Screening.js';
import { ClinicalReview } from '../src/models/ClinicalReview.js';
import { Referral } from '../src/models/Referral.js';
import { Investigation } from '../src/models/Investigation.js';
import { ClinicalConclusion } from '../src/models/ClinicalConclusion.js';
import { TreatmentLinkage } from '../src/models/TreatmentLinkage.js';
import bcrypt from 'bcryptjs';

describe('Phase 14: ITDA Paderu Synthetic Seed Verification', () => {
  it('should seed complete synthetic clinical dataset for ITDA Paderu without errors', async () => {
    const result = await seedPaderuData();

    expect(result.patientCode).toBe('AD-GMD-00461');
    expect(result.facilities).toContain('PHC-GMADUGULA');
    expect(result.facilities).toContain('FAC-KGH-VIZAG');

    // 1. Verify 8 Evaluator Test Accounts
    for (const cred of EVALUATOR_CREDENTIALS) {
      const user = await User.findOne({ email: cred.email }).select('+passwordHash');
      expect(user).toBeDefined();
      expect(user.role).toBe(cred.role);
      const isPasswordValid = await bcrypt.compare('Pass@12345', user.passwordHash);
      expect(isPasswordValid).toBe(true);
    }

    // 2. Verify 46-year-old Patient from G. Madugula
    const patient = await Patient.findOne({ patientCode: 'AD-GMD-00461' });
    expect(patient).toBeDefined();
    expect(patient.approxAgeYears).toBe(46);
    expect(patient.sex).toBe('male');
    expect(patient.address.mandal).toBe('G. Madugula');
    expect(patient.address.village).toBe('Nurmati');
    expect(patient.exposures.some((e) => e.type === 'chewing_tobacco')).toBe(true);
    expect(patient.symptoms.some((s) => s.type === 'white_patch')).toBe(true);

    // 3. Verify Clinical Review & Decision
    const review = await ClinicalReview.findOne({ patientId: patient._id });
    expect(review).toBeDefined();
    expect(review.status).toBe('signed');
    expect(review.action).toBe('agree');
    expect(review.decision).toBe('urgent_referral');

    // 4. Verify Investigation & Simulated Pathology Report
    const inv = await Investigation.findOne({ patientId: patient._id });
    expect(inv).toBeDefined();
    expect(inv.type).toBe('biopsy');
    expect(inv.status).toBe('report_received');
    expect(inv.report.summaryText).toContain('NOT FOR CLINICAL USE');
    expect(inv.report.isSimulated).toBe(true);

    // 5. Verify Clinical Conclusion & Treatment Linkage
    const conclusion = await ClinicalConclusion.findOne({ patientId: patient._id });
    expect(conclusion).toBeDefined();
    expect(conclusion.category).toBe('precancer');

    const treatment = await TreatmentLinkage.findOne({ patientId: patient._id });
    expect(treatment).toBeDefined();
    expect(treatment.status).toBe('initiated');
  });
});
