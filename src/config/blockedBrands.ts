/**
 * §65.3 blocklist: brand/company/team/sponsor names that must never
 * appear in any dress-up item name, label or image file name.
 * The validator scans every user-facing dress-up string against this
 * list and fails the build on a match.
 */
export const BLOCKED_BRANDS: string[] = [
  'nike',
  'adidas',
  'real madrid',
  'barcelona',
  'manchester united',
  'jeep',
  'spotify',
  'snapdragon',
  'qatar airways',
  'etihad',
  'emirates',
  'argentina',
  'ארגנטינה',
  'אמירויות',
  'ריאל מדריד',
  'ברצלונה',
  'מנצ׳סטר יונייטד',
  'נייקי',
  'אדידס',
];

export function containsBlockedBrand(text: string): string | null {
  const lower = text.toLowerCase();
  for (const brand of BLOCKED_BRANDS) {
    if (lower.includes(brand.toLowerCase())) return brand;
  }
  return null;
}
