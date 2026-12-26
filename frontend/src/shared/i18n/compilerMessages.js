/**
 * Khmer translations for the messages the C# compiler (Roslyn) reports.
 * Quoted names, types and symbols are kept exactly as the compiler wrote them.
 * Unknown messages stay in English.
 */
const KHMER_MESSAGES = [
  [
    /^The type or namespace name '([^']+)' could not be found \(are you missing a using directive or an assembly reference\?\)$/,
    "ឈ្មោះប្រភេទ ឬ namespace '$1' មិនត្រូវបានរកឃើញទេ (តើអ្នកខ្វះ using directive ឬ assembly reference មែនទេ?)",
  ],
  [
    /^The type or namespace name '([^']+)' does not exist in the namespace '([^']+)' \(are you missing an assembly reference\?\)$/,
    "ឈ្មោះប្រភេទ ឬ namespace '$1' មិនមាននៅក្នុង namespace '$2' ទេ (តើអ្នកខ្វះ assembly reference មែនទេ?)",
  ],
  [
    /^The type or namespace name '([^']+)' could not be found in the global namespace \(are you missing an assembly reference\?\)$/,
    "ឈ្មោះប្រភេទ ឬ namespace '$1' មិនត្រូវបានរកឃើញនៅក្នុង global namespace ទេ (តើអ្នកខ្វះ assembly reference មែនទេ?)",
  ],
  [
    /^The name '([^']+)' does not exist in the current context$/,
    "ឈ្មោះ '$1' មិនមាននៅក្នុងបរិបទបច្ចុប្បន្នទេ",
  ],
  [
    /^'([^']+)' does not contain a definition for '([^']+)'$/,
    "'$1' មិនមាននិយមន័យសម្រាប់ '$2' ទេ",
  ],
  [
    /^Cannot implicitly convert type '([^']+)' to '([^']+)'\. An explicit conversion exists \(are you missing a cast\?\)$/,
    "មិនអាចបម្លែងប្រភេទ '$1' ទៅជា '$2' ដោយស្វ័យប្រវត្តិបានទេ។ មានការបម្លែងច្បាស់លាស់មួយ (តើអ្នកភ្លេច cast មែនទេ?)",
  ],
  [
    /^Cannot implicitly convert type '([^']+)' to '([^']+)'$/,
    "មិនអាចបម្លែងប្រភេទ '$1' ទៅជា '$2' ដោយស្វ័យប្រវត្តិបានទេ",
  ],
  [/^Too many characters in character literal$/, 'មានតួអក្សរច្រើនពេកក្នុង character literal'],
  [
    /^Use of unassigned local variable '([^']+)'$/,
    "ប្រើអថេរមូលដ្ឋាន '$1' ដែលមិនទាន់មានតម្លៃទេ",
  ],
  [/^not all code paths return a value$/, 'មិនមានផ្លូវទាំងអស់ក្នុងកូដដែល return តម្លៃទេ'],
  [/^([;})\],]) expected$/, 'ខ្វះសញ្ញា $1'],
];

/** Translate one compiler message to Khmer, keeping names and symbols in it unchanged. */
export function translateCompilerMessage(message) {
  if (typeof message !== 'string') return message;
  for (const [pattern, khmer] of KHMER_MESSAGES) {
    if (pattern.test(message)) return message.replace(pattern, khmer);
  }
  return message;
}
