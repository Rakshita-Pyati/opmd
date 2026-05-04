/**
 * Clinical descriptions and metadata for OPMD categories
 * Used for displaying detailed information about identified disorders
 */

export const OPMD_CATEGORIES = {
  "Oral Leukoplakia": {
    description: "White patches or plaques that cannot be scraped off and cannot be characterized clinically or pathologically as any other disease.",
    clinical_details: "Oral leukoplakia is a potentially malignant disorder with a malignant transformation rate of 0.5-5% annually. Risk factors include tobacco use, alcohol consumption, and areca nut chewing. Regular monitoring and biopsy of suspicious lesions are recommended.",
    icon: "🔍",
    color: "from-blue-50 to-blue-100",
  },
  "Oral Submucous Fibrosis (OSMF)": {
    description: "A chronic condition characterized by progressive fibrosis of the oral mucosa, often associated with areca nut chewing.",
    clinical_details: "OSMF is an irreversible condition with high malignant transformation potential (7-43%). It presents with restricted mouth opening, blanching of mucosa, and palpable fibrous bands. Early intervention and areca nut cessation are critical.",
    icon: "📋",
    color: "from-amber-50 to-amber-100",
  },
  "Oral Lichen Planus": {
    description: "An autoimmune condition presenting as white reticular patterns, erosions, or atrophic lesions in the oral cavity.",
    clinical_details: "Oral lichen planus affects 0.5-2% of the population. The reticular form has low malignant transformation risk, while erosive forms carry higher risk (0.5-5%). Topical corticosteroids are commonly used for symptom management.",
    icon: "🔗",
    color: "from-purple-50 to-purple-100",
  },
  "Erythroplakia": {
    description: "Red patches or plaques that cannot be scraped off and cannot be characterized clinically or pathologically as any other disease.",
    clinical_details: "Erythroplakia is considered more ominous than leukoplakia with malignant transformation rates of 40-50%. It often represents dysplasia or carcinoma in situ. Immediate biopsy and specialist referral are strongly recommended.",
    icon: "🔴",
    color: "from-red-50 to-red-100",
  },
  "Actinic Cheilitis Chronic": {
    description: "A precancerous condition of the lip caused by chronic sun exposure, characterized by atrophy, erosion, and color changes.",
    clinical_details: "Actinic cheilitis results from cumulative UV exposure and has a malignant transformation rate of 5-10%. It presents with lip vermillion atrophy, loss of sharp demarcation, and irregular surface. Sun protection and monitoring are essential preventive measures.",
    icon: "☀️",
    color: "from-orange-50 to-orange-100",
  },
  "Hyperplastic Candidiasis Planus": {
    description: "A chronic fungal infection presenting as white patches, often associated with oral candidiasis and potential malignant transformation.",
    clinical_details: "This condition represents a chronic form of candidiasis with dysplastic changes. It is associated with immunosuppression and poor oral hygiene. Antifungal therapy combined with improved oral hygiene and immune status management is recommended.",
    icon: "🦠",
    color: "from-green-50 to-green-100",
  },
};

export type OPMDCategory = keyof typeof OPMD_CATEGORIES;

export function getOPMDDescription(category: string): (typeof OPMD_CATEGORIES)[OPMDCategory] | null {
  const key = category as OPMDCategory;
  return OPMD_CATEGORIES[key] || null;
}

export function getAllOPMDCategories(): OPMDCategory[] {
  return Object.keys(OPMD_CATEGORIES) as OPMDCategory[];
}
