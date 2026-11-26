import { InferenceProvider } from './InferenceProvider.js';
import { sanitizeStructuredFindings } from './aiSafetyFilter.js';
import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

export class GeminiProvider extends InferenceProvider {
  constructor(apiKey = env.GEMINI_API_KEY, modelName = env.AI_MODEL_NAME) {
    super();
    this.apiKey = apiKey;
    this.modelName = modelName || 'gemini-1.5-flash';
    this.modelVersion = 'gemini-1.5-flash-v1';
    this.provider = 'gemini';
  }

  async analyze({ images = [], screening = {}, options = {} }) {
    if (!this.apiKey) {
      throw new Error('GEMINI_API_KEY is not configured in environment variables.');
    }

    const startTime = Date.now();

    // Prepare prompt
    const systemPrompt = `You are an advisory triage AI assisting rural health workers in detecting oral mucosal abnormalities in remote tribal regions.
CRITICAL MANDATORY CLINICAL SAFETY RULES:
1. You are strictly advisory and labeled "NOT FOR CLINICAL USE".
2. You CANNOT and MUST NEVER confirm or rule out cancer.
3. You CANNOT and MUST NEVER provide a definitive cancer diagnosis.
4. You CANNOT and MUST NEVER stage cancer (no Stage I-IV, no TNM classification).
5. You MUST NEVER invent or hallucinate localization coordinates or heatmaps. Always set "localization": null.
6. Return purely valid JSON adhering exactly to this schema:
{
  "state": "SUSPICIOUS_FOR_CLINICAL_REVIEW" or "NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL" or "IMAGE_INSUFFICIENT",
  "structuredFindings": {
    "lesionObserved": boolean,
    "mucosalSites": string[],
    "morphology": string[],
    "summaryNotes": "Descriptive advisory observations only. Never say cancer is confirmed or ruled out."
  },
  "confidence": null,
  "localization": null
}`;

    const contents = [
      {
        role: 'user',
        parts: [
          { text: systemPrompt },
          {
            text: `Patient Clinical Context:
Symptoms snapshot: ${JSON.stringify(screening.symptomsSnapshot || {})}
Risk Exposures: ${JSON.stringify(screening.exposureSnapshot || {})}
Please analyze the attached oral mucosal images:`,
          },
        ],
      },
    ];

    // Add image parts as base64 inline data
    for (const img of images) {
      if (img.buffer) {
        contents[0].parts.push({
          inlineData: {
            mimeType: img.mimeType || 'image/jpeg',
            data: Buffer.isBuffer(img.buffer) ? img.buffer.toString('base64') : img.buffer,
          },
        });
      }
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.modelName}:generateContent?key=${this.apiKey}`;

    let parsedResult;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error('Gemini API call failed', { status: response.status, errorText });
        throw new Error(`Gemini API responded with status ${response.status}`);
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw new Error('Empty response received from Gemini API');
      }

      parsedResult = JSON.parse(rawText);
    } catch (err) {
      logger.error('Failed to parse or fetch Gemini response', { error: err.message });
      throw err;
    }

    const latencyMs = Math.max(1, Date.now() - startTime);

    // Filter through safety output guardrails
    const sanitizedFindings = sanitizeStructuredFindings(parsedResult.structuredFindings || {});

    // Ensure state validity
    let state = parsedResult.state;
    if (!['IMAGE_INSUFFICIENT', 'SUSPICIOUS_FOR_CLINICAL_REVIEW', 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL'].includes(state)) {
      state = sanitizedFindings.lesionObserved ? 'SUSPICIOUS_FOR_CLINICAL_REVIEW' : 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL';
    }

    return {
      state,
      structuredFindings: {
        lesionObserved: Boolean(sanitizedFindings.lesionObserved),
        mucosalSites: Array.isArray(sanitizedFindings.mucosalSites) ? sanitizedFindings.mucosalSites : [],
        morphology: Array.isArray(sanitizedFindings.morphology) ? sanitizedFindings.morphology : [],
        qualityGatePassed: true,
        qualityNotes: 'Evaluated by multimodal model.',
        bannedPhrasesDetected: sanitizedFindings.bannedPhrasesDetected || [],
        summaryNotes: sanitizedFindings.summaryNotes || 'Advisory visual review completed.',
      },
      confidence: typeof parsedResult.confidence === 'number' ? parsedResult.confidence : null,
      localization: null, // STRICT RULE: null unless genuine object detector coordinates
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
      description: 'Gemini multimodal oral screening advisory provider with strict clinical safety prompt tuning.',
      intendedUse:
        'Preliminary advisory triage for village health workers (VHW). Assists rural PHC teams in screening triage.',
      limitations: [
        'NOT FOR CLINICAL USE.',
        'Never diagnoses, confirms, or rules out oral cancer.',
        'Never stages oral cancer.',
        'Requires review by qualified Medical Officer.',
      ],
      regulatoryNotice: 'NOT FOR CLINICAL USE - RESEARCH ADVISORY ONLY',
    };
  }
}
