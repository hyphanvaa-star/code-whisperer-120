// Browser-safe, self-contained: also injected into the original tool document.
export function alternateUnavailable(text: string): boolean {
  const b = text.toUpperCase().replace(/\s+/g, " ");
  return /\b(?:NOT\s+(?:AVBL|AVAILABLE|ALLOWED|PERMITTED|AUTHORI[ZS]ED)|UNAVAILABLE|PROHIBITED)\s+(?:(?:FOR|AS)\s+)?(?:AN?\s+)?(?:ALTN|ALTERNATE)\b/.test(b)
    || /\b(?:ALTN|ALTERNATE)(?:\s+(?:AD|AERODROME|AIRPORT))?\s+(?:(?:IS|USE|USAGE)\s+)?(?:NOT\s+(?:AVBL|AVAILABLE|ALLOWED|PERMITTED|AUTHORI[ZS]ED)|UNAVAILABLE|PROHIBITED)\b/.test(b);
}

export function aerodromeClosed(text: string, subject = "", condition = ""): boolean {
  const b = text.toUpperCase().replace(/\s+/g, " ");
  // Remove only the alternate-qualified clause, never a separate real closure.
  const operational = b
    .replace(/\b(?:AD|AERODROME|AIRPORT|APT)\s+(?:NOT\s+(?:AVBL|AVAILABLE)|UNAVAILABLE|CLSD|CLOSED)\s+(?:FOR|AS)\s+(?:AN?\s+)?(?:ALTN|ALTERNATE)(?:\s+(?:AD|AERODROME|AIRPORT))?\b/g, "")
    .replace(/\b(?:ALTN|ALTERNATE)(?:\s+(?:AD|AERODROME|AIRPORT))?\s+(?:IS\s+)?(?:NOT\s+(?:AVBL|AVAILABLE)|UNAVAILABLE)\b/g, "");
  return (subject === "FA" && ["LC", "CA", "AJ"].includes(condition))
    || /\b(?:AD|AERODROME|AIRPORT|APT)\s+(?:CLSD|CLOSED|NOT\s+(?:AVBL|AVAILABLE)|UNAVAILABLE)\b/.test(operational)
    || /\b(?:CLOSED TO ALL ACFT|DISCONTINUATION OF RECEIVING)\b/.test(operational);
}

export function patchAdAvailabilityPage(html: string): string {
  return html
    .replace('function nmClassifyEffect(n, place){', () => `const nmAlternateUnavailable = ${alternateUnavailable.toString()};\nconst nmAerodromeClosed = ${aerodromeClosed.toString()};\nfunction nmClassifyEffect(n, place){`)
    .replace(/    const isAd = \(subj === "FA"[\s\S]*?\|\| adPhr\.some\(p => nmPhraseIn\(blob, p\)\);/, '    const isAd = nmAerodromeClosed(blob, subj, cond);\n    if(nmAlternateUnavailable(blob)) tags.push("alt_unavailable");');
}