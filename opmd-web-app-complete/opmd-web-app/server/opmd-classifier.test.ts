import { describe, it, expect, vi } from "vitest";
import { classifyOPMDImage } from "./opmd-classifier";

// Mock the LLM invocation
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn(),
}));

describe("OPMD Classifier", () => {
  it("should classify an oral image correctly", async () => {
    const { invokeLLM } = await import("./_core/llm");
    
    (invokeLLM as any).mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              predicted_class: "Oral Leukoplakia",
              confidence: 0.92,
              probabilities: {
                "Oral Leukoplakia": 0.92,
                "Oral Submucous Fibrosis (OSMF)": 0.05,
                "Oral Lichen Planus": 0.02,
                "Erythroplakia": 0.01,
                "Actinic Cheilitis Chronic": 0.0,
                "Hyperplastic Candidiasis Planus": 0.0,
              },
              clinical_observations: "White patches visible on buccal mucosa",
              confidence_rationale: "Clear white patches consistent with oral leukoplakia",
            }),
          },
        },
      ],
    });

    const result = await classifyOPMDImage("https://example.com/image.jpg");

    expect(result.predicted_class).toBe("Oral Leukoplakia");
    expect(result.confidence).toBe(0.92);
    expect(result.all_probabilities["Oral Leukoplakia"]).toBe(0.92);
    expect(Object.values(result.all_probabilities).reduce((a, b) => a + b, 0)).toBeCloseTo(1.0, 2);
  });

  it("should normalize probabilities if they don't sum to 1.0", async () => {
    const { invokeLLM } = await import("./_core/llm");
    
    (invokeLLM as any).mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              predicted_class: "Erythroplakia",
              confidence: 0.85,
              probabilities: {
                "Oral Leukoplakia": 0.5,
                "Oral Submucous Fibrosis (OSMF)": 0.1,
                "Oral Lichen Planus": 0.1,
                "Erythroplakia": 0.15,
                "Actinic Cheilitis Chronic": 0.05,
                "Hyperplastic Candidiasis Planus": 0.05,
              },
              clinical_observations: "Red patches",
              confidence_rationale: "Erythroplakia identified",
            }),
          },
        },
      ],
    });

    const result = await classifyOPMDImage("https://example.com/image.jpg");

    const probSum = Object.values(result.all_probabilities).reduce((a, b) => a + b, 0);
    expect(probSum).toBeCloseTo(1.0, 2);
  });

  it("should throw error for invalid predicted class", async () => {
    const { invokeLLM } = await import("./_core/llm");
    
    (invokeLLM as any).mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              predicted_class: "Invalid Category",
              confidence: 0.5,
              probabilities: {
                "Oral Leukoplakia": 0.2,
                "Oral Submucous Fibrosis (OSMF)": 0.2,
                "Oral Lichen Planus": 0.2,
                "Erythroplakia": 0.2,
                "Actinic Cheilitis Chronic": 0.1,
                "Hyperplastic Candidiasis Planus": 0.1,
              },
              clinical_observations: "Unknown",
              confidence_rationale: "Unknown",
            }),
          },
        },
      ],
    });

    await expect(classifyOPMDImage("https://example.com/image.jpg")).rejects.toThrow(
      "Invalid predicted class"
    );
  });

  it("should throw error when LLM returns no content", async () => {
    const { invokeLLM } = await import("./_core/llm");
    
    (invokeLLM as any).mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: null,
          },
        },
      ],
    });

    await expect(classifyOPMDImage("https://example.com/image.jpg")).rejects.toThrow(
      "No response from LLM"
    );
  });
});
