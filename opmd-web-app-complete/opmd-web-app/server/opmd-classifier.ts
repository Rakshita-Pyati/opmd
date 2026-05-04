/**
 * OPMD Classification using LLM Vision Model
 * Analyzes clinical oral images and returns OPMD classification with confidence scores
 */

import { invokeLLM } from "./_core/llm";
import { getAllOPMDCategories } from "../shared/opmd-descriptions";

export interface ClassificationResult {
  predicted_class: string;
  confidence: number;
  all_probabilities: Record<string, number>;
  raw_analysis: string;
}

const OPMD_CATEGORIES = getAllOPMDCategories();

const CLASSIFICATION_PROMPT = `You are an expert oral pathologist analyzing clinical oral images for potentially malignant disorders (OPMD).

Analyze the provided clinical oral image and classify it into one of these 6 OPMD categories:
1. Oral Leukoplakia - White patches/plaques that cannot be scraped off
2. Oral Submucous Fibrosis (OSMF) - Progressive fibrosis with restricted mouth opening
3. Oral Lichen Planus - Autoimmune condition with reticular or erosive patterns
4. Erythroplakia - Red patches/plaques that cannot be scraped off
5. Actinic Cheilitis Chronic - Sun-exposed lip with atrophy and color changes
6. Hyperplastic Candidiasis Planus - Chronic fungal infection with white patches

Provide your analysis in the following JSON format:
{
  "predicted_class": "One of the 6 categories above",
  "confidence": 0.0-1.0,
  "probabilities": {
    "Oral Leukoplakia": 0.0-1.0,
    "Oral Submucous Fibrosis (OSMF)": 0.0-1.0,
    "Oral Lichen Planus": 0.0-1.0,
    "Erythroplakia": 0.0-1.0,
    "Actinic Cheilitis Chronic": 0.0-1.0,
    "Hyperplastic Candidiasis Planus": 0.0-1.0
  },
  "clinical_observations": "Brief clinical observations from the image",
  "confidence_rationale": "Why you are confident in this classification"
}

Important: All probabilities must sum to 1.0. Be conservative with confidence scores - only assign high confidence (>0.8) when you are very certain.`;

export async function classifyOPMDImage(imageUrl: string): Promise<ClassificationResult> {
  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: CLASSIFICATION_PROMPT,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Please analyze this clinical oral image and classify it according to the OPMD categories.",
            },
            {
              type: "image_url",
              image_url: {
                url: imageUrl,
                detail: "high",
              },
            },
          ],
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "opmd_classification",
          strict: true,
          schema: {
            type: "object",
            properties: {
              predicted_class: {
                type: "string",
                description: "The predicted OPMD category",
              },
              confidence: {
                type: "number",
                description: "Confidence score between 0 and 1",
              },
              probabilities: {
                type: "object",
                properties: {
                  "Oral Leukoplakia": { type: "number" },
                  "Oral Submucous Fibrosis (OSMF)": { type: "number" },
                  "Oral Lichen Planus": { type: "number" },
                  "Erythroplakia": { type: "number" },
                  "Actinic Cheilitis Chronic": { type: "number" },
                  "Hyperplastic Candidiasis Planus": { type: "number" },
                },
                required: [
                  "Oral Leukoplakia",
                  "Oral Submucous Fibrosis (OSMF)",
                  "Oral Lichen Planus",
                  "Erythroplakia",
                  "Actinic Cheilitis Chronic",
                  "Hyperplastic Candidiasis Planus",
                ],
              },
              clinical_observations: {
                type: "string",
              },
              confidence_rationale: {
                type: "string",
              },
            },
            required: [
              "predicted_class",
              "confidence",
              "probabilities",
              "clinical_observations",
              "confidence_rationale",
            ],
            additionalProperties: false,
          },
        },
      },
    });

    const content = response.choices[0]?.message.content;
    if (!content) {
      throw new Error("No response from LLM");
    }

    const contentStr = typeof content === 'string' ? content : JSON.stringify(content);
    const parsed = JSON.parse(contentStr);

    // Validate the predicted class is one of our categories
    if (!OPMD_CATEGORIES.includes(parsed.predicted_class)) {
      throw new Error(`Invalid predicted class: ${parsed.predicted_class}`);
    }

    // Ensure probabilities sum to approximately 1.0
    const probSum = Object.values(parsed.probabilities).reduce((a: number, b: any) => a + (typeof b === 'number' ? b : 0), 0);
    if (Math.abs(probSum - 1.0) > 0.01) {
      console.warn(`Probabilities sum to ${probSum}, normalizing...`);
      const normalized: Record<string, number> = {};
      Object.entries(parsed.probabilities).forEach(([key, value]: [string, any]) => {
        const numValue = typeof value === 'number' ? value : 0;
        normalized[key] = numValue / probSum;
      });
      parsed.probabilities = normalized;
    }

    return {
      predicted_class: parsed.predicted_class,
      confidence: parsed.confidence,
      all_probabilities: parsed.probabilities,
      raw_analysis: parsed.clinical_observations,
    };
  } catch (error) {
    console.error("[OPMD Classifier] Classification failed:", error);
    throw new Error(`Failed to classify image: ${error instanceof Error ? error.message : String(error)}`);
  }
}
