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
  [/^A const field requires a value to be provided$/, 'const ត្រូវតែមានតម្លៃ។'],
  [
    /^A local variable or function named '([^']+)' is already defined in this scope$/,
    "អថេរ ឬ function មូលដ្ឋានឈ្មោះ '$1' ត្រូវបានកំណត់រួចហើយក្នុងវិសាលភាពនេះ។",
  ],
  [/^Division by constant zero$/, 'ចែកលេខដោយសូន្យថេរ។'],
  [
    /^Operator '([^']+)' cannot be applied to operands of type '([^']+)' and '([^']+)'$/,
    "សញ្ញា '$1' មិនអាចប្រើជាមួយប្រភេទ '$2' និង '$3' បានទេ។",
  ],
  [
    /^Operator '([^']+)' cannot be applied to operand of type '([^']+)'$/,
    "សញ្ញា '$1' មិនអាចប្រើជាមួយប្រភេទ '$2' បានទេ។",
  ],
  [
    /^Only assignment, call, increment, decrement, await, and new object expressions can be used as a statement$/,
    'មានតែការដាក់តម្លៃ ការហៅ method ការបូក/ដកមួយ await ឬ new ប៉ុណ្ណោះដែលអាចប្រើជាប្រយោគបាន។',
  ],
  [
    /^The left-hand side of an assignment must be a variable, property or indexer$/,
    'ខាងឆ្វេងនៃការដាក់តម្លៃត្រូវតែជាអថេរ property ឬ indexer។',
  ],
  [
    /^The switch statement contains multiple cases with the label value '([^']+)'$/,
    "switch មាន case ច្រើនដែលមានតម្លៃ '$1' ដូចគ្នា។",
  ],
  [
    /^Control cannot fall through from one case label \('([^']+)'\) to another$/,
    "ការគ្រប់គ្រងមិនអាចធ្លាក់ពី case label '$1' ទៅ case ផ្សេងបានទេ។",
  ],
  [/^No enclosing loop out of which to break or continue$/, 'គ្មានរង្វិលជុំព័ទ្ធជុំវិញដែលអាច break ឬ continue បានទេ។'],
  [
    /^foreach statement cannot operate on variables of type '([^']+)' because '[^']+' does not contain a public instance or extension definition for 'GetEnumerator'$/,
    "foreach មិនអាចដំណើរការលើអថេរប្រភេទ '$1' បានទេ ព្រោះវាគ្មាន GetEnumerator។",
  ],
  [
    /^Cannot assign to '([^']+)' because it is a 'foreach iteration variable'$/,
    "មិនអាចដាក់តម្លៃឲ្យ '$1' បានទេ ព្រោះវាជា 'foreach iteration variable'។",
  ],
  [/^Cannot convert type '([^']+)' to '([^']+)'$/, "មិនអាចបម្លែងប្រភេទ '$1' ទៅជា '$2' បានទេ។"],
  [
    /^A local or parameter named '([^']+)' cannot be declared in this scope because that name is used in an enclosing local scope to define a local or parameter$/,
    "អថេរ ឬ parameter ឈ្មោះ '$1' មិនអាចប្រកាសក្នុងវិសាលភាពនេះបានទេ ព្រោះឈ្មោះនោះកំពុងប្រើនៅវិសាលភាពខាងក្រៅ។",
  ],
  [/^No such label '([^']+)' within the scope of the goto statement$/, "គ្មាន label '$1' ក្នុងវិសាលភាពនៃ goto ទេ។"],
  [/^An array initializer of length '([^']+)' is expected$/, "រំពឹង array initializer ដែលមានប្រវែង '$1'។"],
  [
    /^Property or indexer '([^']+)' cannot be assigned to -- it is read only$/,
    "Property ឬ indexer '$1' មិនអាចដាក់តម្លៃបានទេ ព្រោះវាអានបានតែប៉ុណ្ណោះ។",
  ],
  [
    /^Non-invocable member '([^']+)' cannot be used like a method\.$/,
    "សមាជិក '$1' មិនមែនជា method ទេ ដូច្នេះមិនអាចហៅដូច method បានទេ។",
  ],
  [/^Array creation must have array size or array initializer$/, 'ការបង្កើតអារេត្រូវមានទំហំ ឬ array initializer។'],
  [
    /^Use of unassigned local variable '([^']+)'$/,
    "ប្រើអថេរមូលដ្ឋាន '$1' ដែលមិនទាន់មានតម្លៃទេ",
  ],
  [
    /^'([^']+)': not all code paths return a value$/,
    "'$1': មិនមានផ្លូវទាំងអស់ក្នុងកូដដែល return តម្លៃទេ",
  ],
  [/^not all code paths return a value$/, 'មិនមានផ្លូវទាំងអស់ក្នុងកូដដែល return តម្លៃទេ'],
  [
    /^Since '([^']+)' returns void, a return keyword must not be followed by an object expression$/,
    "ដោយសារ '$1' return void ពាក្យ return មិនអាចមានតម្លៃនៅពីក្រោយបានទេ។",
  ],
  [
    /^There is no argument given that corresponds to the required parameter '([^']+)' of '([^']+)'$/,
    "មិនមាន argument សម្រាប់ parameter ចាំបាច់ '$1' របស់ '$2' ទេ។",
  ],
  [
    /^Argument (\d+): cannot convert from '([^']+)' to '([^']+)'$/,
    "Argument $1: មិនអាចបម្លែងពី '$2' ទៅ '$3' បានទេ។",
  ],
  [/^An object of a type convertible to '([^']+)' is required$/, "ត្រូវការតម្លៃដែលអាចបម្លែងទៅជា '$1'។"],
  [
    /^Optional parameters must appear after all required parameters$/,
    'Parameter ស្រេចចិត្តត្រូវនៅក្រោយ parameter ចាំបាច់ទាំងអស់។',
  ],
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
