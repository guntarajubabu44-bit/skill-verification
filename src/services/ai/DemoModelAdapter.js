import { InferenceProvider } from './InferenceProvider.js';

export class DemoModelAdapter extends InferenceProvider {
  constructor() {
    super();
    this.modelName = 'aarogya-drishti-demo-oral-v1';
    this.modelVersion = '2026.1-hackathon-demo';
    this.provider = 'demo';
  }

  /**
   * Deterministic inference simulation for offline demo and test suites.
   */
  async analyze({ images = [], screening = {}, options = {} }) {
    const startTime = Date.now();

    // 1. Check if caller forced a state (useful for deterministic integration tests)
    if (options.forcedState) {
      return this._buildStateResponse(options.forcedState, images, startTime);
    }

    // 2. Deterministic outcome based on clinical symptoms & high-risk exposures
    const symptoms = screening.symptomsSnapshot || [];
    let symptomsList = [];

    if (Array.isArray(symptoms)) {
      for (const item of symptoms) {
        if (typeof item === 'string') {
          symptomsList.push(item);
        } else if (item && typeof item === 'object') {
          if (Array.isArray(item.symptomsList)) {
            symptomsList.push(...item.symptomsList);
          } else if (item.symptom) {
            symptomsList.push(item.symptom);
          }
        }
      }
    } else if (symptoms && typeof symptoms === 'object') {
      symptomsList = symptoms.symptomsList || [];
    }

    const hasHighRiskSymptoms = symptomsList.some((s) =>
      ['ulcers', 'red_patch', 'white_patch', 'visible_growth', 'restricted_mouth_opening', 'bleeding'].includes(s)
    );

    const exposures = screening.exposureSnapshot || [];
    let hasExposures = false;
    if (Array.isArray(exposures)) {
      hasExposures = exposures.some((e) =>
        typeof e === 'string'
          ? ['tobacco', 'gutkha', 'areca_nut', 'smoking'].includes(e)
          : e?.tobaccoUse || e?.gutkhaUse || e?.arecaNutUse || e?.smoking
      );
    } else if (exposures && typeof exposures === 'object') {
      hasExposures =
        Boolean(exposures.tobaccoUse || exposures.gutkhaUse || exposures.arecaNutUse || exposures.smoking);
    }

    let state;
    if (hasHighRiskSymptoms || (hasExposures && symptomsList.length > 0) || screening.priorityHint === 'urgent') {
      state = 'SUSPICIOUS_FOR_CLINICAL_REVIEW';
    } else {
      state = 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL';
    }

    return this._buildStateResponse(state, images, startTime, {
      hasHighRiskSymptoms,
      symptomsList,
      hasExposures,
    });
  }

  _buildStateResponse(state, images, startTime, context = {}) {
    const latencyMs = Math.max(1, Date.now() - startTime);
    const sites = images.map((img) => img.siteTag).filter(Boolean);

    if (state === 'IMAGE_INSUFFICIENT') {
      return {
        state: 'IMAGE_INSUFFICIENT',
        structuredFindings: {
          lesionObserved: false,
          mucosalSites: sites,
          morphology: [],
          qualityGatePassed: false,
          qualityNotes: 'Image quality insufficient for automated feature evaluation.',
          bannedPhrasesDetected: [],
          summaryNotes:
            'Advisory: One or more clinical oral images failed quality checks (excess blur, low illumination, or excessive flash glare). Recapture requested.',
        },
        confidence: null,
        localization: null, // Strictly null when not supported or insufficient
        modelName: this.modelName,
        modelVersion: this.modelVersion,
        latencyMs,
      };
    }

    if (state === 'SUSPICIOUS_FOR_CLINICAL_REVIEW') {
      return {
        state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
        structuredFindings: {
          lesionObserved: true,
          mucosalSites: sites.length > 0 ? sites : ['tongue', 'cheek'],
          morphology: ['erythroplakic_patch', 'hyperkeratosis', 'mucosal_erythema'],
          qualityGatePassed: true,
          qualityNotes: 'Image quality acceptable for preliminary triage review.',
          bannedPhrasesDetected: [],
          summaryNotes:
            'Advisory finding: Potential mucosal alteration detected warranting in-person visual and tactile evaluation by PHC Medical Officer.',
        },
        confidence: 0.84, // Calibrated demo metric
        localization: null, // STRICT RULE: null unless genuinely localized by object detector
        modelName: this.modelName,
        modelVersion: this.modelVersion,
        latencyMs,
      };
    }

    // Default: NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL
    return {
      state: 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL',
      structuredFindings: {
        lesionObserved: false,
        mucosalSites: sites,
        morphology: ['healthy_appearing_mucosa'],
        qualityGatePassed: true,
        qualityNotes: 'Image quality acceptable.',
        bannedPhrasesDetected: [],
        summaryNotes:
          'Advisory: No gross mucosal abnormalities detected by automated preliminary screening. Routine clinical follow-up as indicated.',
      },
      confidence: 0.91,
      localization: null, // Strictly null
      modelName: this.modelName,
      modelVersion: this.modelVersion,
      latencyMs,
    };
  }

  getProvenance() {
    return {
      modelName: this.modelName,
      modelVersion: this.modelVersion,
      provider: this.provider,
      description:
        'Deterministic demonstration model calibrated for offline rural screening simulations (ITDA Paderu trial).',
      intendedUse:
        'Preliminary advisory triage for village health workers (VHW). Aids in prioritizing PHC Medical Officer reviews.',
      limitations: [
        'NOT FOR CLINICAL USE or definitive diagnosis.',
        'Does not confirm or rule out oral cancer.',
        'Does not stage lesions.',
        'Requires clear, well-illuminated images meeting quality thresholds.',
        'All findings must be confirmed by a licensed medical practitioner.',
      ],
      regulatoryNotice: 'NOT FOR CLINICAL USE - RESEARCH/HACKATHON ADVISORY PROTOTYPE ONLY',
    };
  }
}
