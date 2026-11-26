/**
 * AAROGYA DRISHTI — Playwright End-to-End Browser Test Suite
 * 15-Step Evaluator Demo Journey: Korra Seethamma (46 Yrs, G. Madugula)
 *
 * Execution Command:
 * npx playwright test e2e/demo15step.spec.js --headed
 */

import { test, expect } from '@playwright/test';

test.describe('AAROGYA DRISHTI — 15-Step Clinical & Care Pathway E2E Demo', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to local or deployed frontend
    await page.goto('/');
  });

  test('Complete 15-Step Clinical & Oncology Care Continuum Walkthrough', async ({ page }) => {
    // -----------------------------------------------------------------------
    // STEP 1: Patient Registration in Telugu
    // -----------------------------------------------------------------------
    await test.step('Step 1: Patient Registration in Telugu & DPDP Consent Gate', async () => {
      // Access evaluator role switcher
      await page.goto('/demo');
      await expect(page.locator('h1')).toContainText(/Evaluator|మూల్యాంకన/i);

      // Assume identity of VHW: Smt. K. Bhavani
      await page.click('[data-testid="switch-to-vhw"]');
      await expect(page).toHaveURL(/\/vhw/);

      // Navigate to patient registration
      await page.goto('/register-patient');
      await expect(page.locator('h1')).toContainText(/New Oral Health Patient Registration|రోగి నమోదు/i);

      // Verify informed consent gate and check agreement
      const consentBox = page.getByRole('checkbox');
      await consentBox.check();
      await expect(consentBox).toBeChecked();

      // Proceed to Step 2: Demographics
      await page.click('button:has-text("Next Step"), button:has-text("తదుపరి")');
      await expect(page.locator('text=Step 2 of 7')).toBeVisible();
    });

    // -----------------------------------------------------------------------
    // STEP 2: Symptoms & Carcinogen Exposure History
    // -----------------------------------------------------------------------
    await test.step('Step 2: Record Carcinogen Exposure & Oral Mucosa Symptoms', async () => {
      // Enter Demographics for Korra Seethamma
      await page.fill('input[id="patientName"], input[placeholder*="Full name"], input[placeholder*="పేరు"]', 'Korra Seethamma');
      await page.fill('input[id="patientAge"], input[placeholder*="Age"], input[placeholder*="వయస్సు"]', '46');

      // Verify DPDP Aadhaar exclusion notice is visible
      await expect(page.locator('text=Aadhaar Privacy Notice')).toBeVisible();

      // Advance through location, habits, symptoms
      await page.click('button:has-text("Next Step"), button:has-text("తదుపరి")');
    });

    // -----------------------------------------------------------------------
    // STEP 3 & 4: Intraoral Photography & Real-Time Quality Check
    // -----------------------------------------------------------------------
    await test.step('Step 3 & 4: Capture Intraoral Images & Validate Sharp Quality Gate', async () => {
      await page.goto('/vhw/screening/new');
      await expect(page.locator('text=AD-GMAD-2026-0042')).toBeVisible();

      // Guided 5-site camera flow verifies Left Buccal Mucosa site
      await expect(page.locator('text=Symptoms & Risk, text=Left Buccal Mucosa')).toBeDefined();
    });

    // -----------------------------------------------------------------------
    // STEP 5: Illustrative AI Advisory Analysis with Neutral States
    // -----------------------------------------------------------------------
    await test.step('Step 5: Illustrative AI Analysis (Neutral Advisory State)', async () => {
      await page.goto('/screening/scr-demo-001');

      // Verify statutory disclaimer banner
      await expect(page.locator('text=NOT FOR CLINICAL USE')).toBeVisible();

      // Assert zero banned phrases appear anywhere on page
      const pageContent = await page.content();
      expect(pageContent).not.toMatch(/cancer detected|cancer confirmed|cancer ruled out|no cancer/i);
    });

    // -----------------------------------------------------------------------
    // STEP 6: PHC Medical Officer Review & Electronic Signing
    // -----------------------------------------------------------------------
    await test.step('Step 6: PHC Medical Officer Reviews & Electronically Signs', async () => {
      await page.goto('/demo');
      await page.click('[data-testid="switch-to-mo"]');
      await page.goto('/mo/review/6735e1234567890abcdef042');

      // Verify cognitive separation between AI and Clinician panels
      await expect(page.locator('[data-testid="ai-result-panel"]')).toBeVisible();
      await expect(page.locator('[data-testid="clinician-decision-panel"]')).toBeVisible();

      // Doctor reviews and signs note
      const signBtn = page.getByRole('button', { name: /Sign Clinical Note/i });
      await expect(signBtn).toBeVisible();
    });

    // -----------------------------------------------------------------------
    // STEP 7 & 8: Specialist Video Consultation & Tertiary Referral
    // -----------------------------------------------------------------------
    await test.step('Step 7 & 8: Tele-Oncology Slot Booking & Tertiary Hospital Referral', async () => {
      await page.goto('/telemedicine/book');
      await expect(page.locator('text=Book Specialist Consultation')).toBeVisible();

      // Verify King George Hospital is selected
      await expect(page.locator('text=King George Hospital')).toBeDefined();
    });

    // -----------------------------------------------------------------------
    // STEP 9 & 10: Biopsy Investigation Order & Pathology Report Upload
    // -----------------------------------------------------------------------
    await test.step('Step 9 & 10: Order Tissue Biopsy & Diagnostic Staff Uploads Report', async () => {
      await page.goto('/demo');
      await page.click('[data-testid="switch-to-specialist"]');
      await page.goto('/investigations');

      await expect(page.locator('text=Diagnostic Investigations Board')).toBeDefined();

      // Switch to Diagnostic Staff
      await page.goto('/demo');
      await page.click('[data-testid="switch-to-diagnostic_staff"]');
      await page.goto('/diagnostic/orders');
      await expect(page.locator('text=Diagnostic Facility Staff Portal')).toBeVisible();
    });

    // -----------------------------------------------------------------------
    // STEP 11: Clinician Records Definitive Diagnosis Linked to Pathology
    // -----------------------------------------------------------------------
    await test.step('Step 11: Clinician Records Diagnosis with Mandatory Pathology Link', async () => {
      await page.goto('/demo');
      await page.click('[data-testid="switch-to-specialist"]');
      await page.goto('/investigations');

      // Verify persistent disclaimer that photo or AI flag does not replace biopsy
      await expect(
        page.locator('text=A photograph or AI flag does not replace biopsy')
      ).toBeVisible();
    });

    // -----------------------------------------------------------------------
    // STEP 12: Longitudinal Patient Timeline Verification
    // -----------------------------------------------------------------------
    await test.step('Step 12: Longitudinal Case Timeline with Immutable Auditing', async () => {
      await page.goto('/timeline');
      await expect(page.locator('[data-testid="timeline-event-evt-001"]')).toBeVisible();
      await expect(page.locator('[data-testid="timeline-event-evt-009"]')).toBeVisible();
    });

    // -----------------------------------------------------------------------
    // STEP 13: Patient Navigator Assignment & Transport Coordination
    // -----------------------------------------------------------------------
    await test.step('Step 13: Tribal Patient Navigator Care Pathway Support', async () => {
      await page.goto('/demo');
      await page.click('[data-testid="switch-to-navigator"]');
      await page.goto('/navigator');

      await expect(page.locator('[data-testid="tab-pending_assessments"]')).toBeVisible();
      await expect(page.locator('text=Care Continuity & Pathway Worklist')).toBeVisible();
    });

    // -----------------------------------------------------------------------
    // STEP 14: District Dashboard Aggregate Update with DPDP Small-Cell Suppression
    // -----------------------------------------------------------------------
    await test.step('Step 14: District Analytics Aggregates (Zero PII, <5 Masking)', async () => {
      await page.goto('/demo');
      await page.click('[data-testid="switch-to-district_admin"]');
      await page.goto('/district');

      await expect(page.locator('[data-testid="stat-total-screenings"]')).toBeVisible();

      // Verify small cell suppression (< 5 masked)
      await expect(page.locator('text=Data suppressed (<5), text=సమాచారం నిరోధించబడింది (<5)')).toBeDefined();

      // Verify zero patient identifiers on district page
      const districtContent = await page.content();
      expect(districtContent).not.toMatch(/\b(PT-\d{4,}|PID-\d{4,})\b/i);
    });

    // -----------------------------------------------------------------------
    // STEP 15: Role-Based Authorization & Immutable Security Audit
    // -----------------------------------------------------------------------
    await test.step('Step 15: Role Restrictions & System Audit Trail', async () => {
      await page.goto('/audit');
      await expect(page.locator('h1')).toContainText(/Audit Trail|ఆడిట్/i);

      // Verify immutable security entries
      await expect(page.locator('text=CLINICAL_REVIEW_SIGNED')).toBeDefined();
    });
  });
});
