import {
  type CommunityReport,
  type DistrictId,
  type DuplicateFlag,
  type PrivacyScreeningResult,
  ReportCategory,
} from '../types/safetrace.ts';

/**
 * Screens user-submitted text for accidental identifying details before AI categorization.
 * Replaces detected patterns with explicit [REDACTED] tokens so no PII enters analytics.
 */
export function screenAndRedactText(input: string): PrivacyScreeningResult {
  let redacted = input;
  const detectedTypes = new Set<string>();

  // 1. Phone numbers (various international and local formats)
  const phoneRegex = /(\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g;
  if (phoneRegex.test(redacted)) {
    detectedTypes.add('Phone Number');
    redacted = redacted.replace(phoneRegex, '[REDACTED_PHONE]');
  }

  // 2. Email addresses
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  if (emailRegex.test(redacted)) {
    detectedTypes.add('Email Address');
    redacted = redacted.replace(emailRegex, '[REDACTED_EMAIL]');
  }

  // 3. Social media handles
  const handleRegex = /@[a-zA-Z0-9_]{2,30}/g;
  if (handleRegex.test(redacted)) {
    detectedTypes.add('Social Handle');
    redacted = redacted.replace(handleRegex, '[REDACTED_HANDLE]');
  }

  // 4. Street addresses / unit numbers
  const addressRegex =
    /\b\d{1,5}\s+(?:[A-Z][a-zA-Z0-9]+\s?){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Apartment|Apt|Suite|Ste)\b\.?/gi;
  if (addressRegex.test(redacted)) {
    detectedTypes.add('Street Address');
    redacted = redacted.replace(addressRegex, '[REDACTED_ADDRESS]');
  }

  // 5. Explicit titled names or "named X Y" patterns
  const titledNameRegex = /\b(?:Mr\.|Mrs\.|Ms\.|Dr\.)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/g;
  if (titledNameRegex.test(redacted)) {
    detectedTypes.add('Personal Name');
    redacted = redacted.replace(titledNameRegex, '[REDACTED_NAME]');
  }

  // 6. License plate patterns (e.g., ABC-1234 or 7XYZ123)
  const plateRegex = /\b(?:[A-Z]{2,3}[-\s]?\d{3,4}|\d[A-Z]{3}\d{3})\b/g;
  if (plateRegex.test(redacted)) {
    detectedTypes.add('Vehicle Identifier');
    redacted = redacted.replace(plateRegex, '[REDACTED_VEHICLE_ID]');
  }

  return {
    redactedText: redacted,
    hasFlags: detectedTypes.size > 0,
    detectedTypes: Array.from(detectedTypes),
  };
}

/**
 * Provides non-accusatory, keyword-based AI category suggestions for human review.
 * Never diagnoses addiction or assigns individual guilt.
 */
export function suggestReportCategory(
  redactedText: string,
  selectedCategory: ReportCategory
): {
  suggestedCategory: ReportCategory;
  confidenceLabel: 'High Match' | 'Moderate Match' | 'Review Recommended';
  rationale: string;
} {
  const text = redactedText.toLowerCase();

  const rules: Array<{
    category: ReportCategory;
    keywords: string[];
    rationale: string;
  }> = [
    {
      category: ReportCategory.SCHOOL_ZONE_CONCERN,
      keywords: ['school', 'campus', 'playground', 'youth', 'students', 'high school', 'middle school'],
      rationale: 'Mentions educational or youth-oriented public space requiring priority prevention review.',
    },
    {
      category: ReportCategory.ABANDONED_PARAPHERNALIA,
      keywords: ['syringe', 'needle', 'vial', 'discarded', 'paraphernalia', 'wrappers', 'foil', 'litter'],
      rationale: 'Describes discarded materials in a public area suitable for municipal sanitation outreach.',
    },
    {
      category: ReportCategory.NEED_FOR_OUTREACH,
      keywords: ['outreach', 'help', 'unhoused', 'distress', 'shelter', 'support', 'overdose', 'naloxone', 'medical'],
      rationale: 'Indicates community members may benefit from mobile health or recovery outreach services.',
    },
    {
      category: ReportCategory.SUSPECTED_DISTRIBUTION,
      keywords: ['exchange', 'hand-off', 'handoff', 'distribution', 'packages', 'alley', 'loitering', 'transactions'],
      rationale: 'Describes recurring exchange patterns in a public corridor for aggregated pattern monitoring.',
    },
    {
      category: ReportCategory.PUBLIC_CONSUMPTION,
      keywords: ['bench', 'underpass', 'station', 'park', 'smoking', 'open use', 'public consumption'],
      rationale: 'Notes visible substance consumption in shared civic spaces.',
    },
  ];

  let bestCategory = selectedCategory;
  let bestMatches = 0;
  let bestRationale = 'Aligned with submitter-selected observation category; queued for human verification.';

  for (const rule of rules) {
    const matches = rule.keywords.filter((kw) => text.includes(kw)).length;
    if (matches > bestMatches) {
      bestMatches = matches;
      bestCategory = rule.category;
      bestRationale = rule.rationale;
    }
  }

  const confidenceLabel =
    bestMatches >= 2 ? 'High Match' : bestMatches === 1 ? 'Moderate Match' : 'Review Recommended';

  return {
    suggestedCategory: bestCategory,
    confidenceLabel,
    rationale: bestRationale,
  };
}

/**
 * Checks whether a newly submitted report closely mirrors an existing report
 * in the same general district within 14 days and same category.
 */
export function detectPotentialDuplicate(
  districtId: DistrictId,
  category: ReportCategory,
  observedDate: string,
  redactedText: string,
  existingReports: CommunityReport[]
): DuplicateFlag {
  const newTime = new Date(observedDate).getTime();
  const wordsA = new Set(
    redactedText
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 4)
  );

  for (const existing of existingReports) {
    if (existing.districtId !== districtId) continue;

    const existingTime = new Date(existing.observedDate).getTime();
    const daysDiff = Math.abs(newTime - existingTime) / (1000 * 60 * 60 * 24);
    if (daysDiff > 14) continue;

    const wordsB = existing.redactedDescription
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 4);
    const overlap = wordsB.filter((w) => wordsA.has(w)).length;

    if (existing.category === category && (daysDiff <= 3 || overlap >= 3)) {
      return {
        isDuplicate: true,
        similarToId: existing.id,
        reason: `Matches ${existing.id} in ${existing.districtName} within ${Math.round(daysDiff)} days (${category}).`,
      };
    }
  }

  return { isDuplicate: false };
}
