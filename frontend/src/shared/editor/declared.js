/**
 * The variables, methods and classes that the code at `position` can use, nearest first:
 * {name, kind, type, parameters}. `kind` is 'variable', 'method' or 'class'.
 *
 * The C# highlighter is a stream tokenizer and has no syntax tree, so declarations are read
 * with patterns. It is a helper for suggestions, not a second compiler.
 */

const RESERVED = new Set(
  'abstract as async await base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using var virtual void volatile while'.split(
    ' '
  )
);

const TYPE =
  '(?:void|var|bool|byte|char|decimal|double|float|int|long|object|sbyte|short|string|uint|ulong|ushort|[A-Z][\\w.]*(?:<[^;{}()=]*>)?)';
const MODIFIERS =
  '(?:(?:public|private|protected|internal|static|virtual|override|async|sealed|new|extern|unsafe|partial|readonly|const)\\s+)*';
const CLASSES =
  /\b(?:(?:public|private|protected|internal|static|sealed|abstract|partial|readonly)\s+)*(?:class|struct|interface|record|enum)\s+([A-Za-z_]\w*)/g;
const METHODS = new RegExp(
  `(?:^|[;{}\\n])\\s*${MODIFIERS}(${TYPE}(?:\\[\\])*\\??)\\s+([A-Za-z_]\\w*)\\s*\\(([^)]*)\\)\\s*(?:\\{|=>)`,
  'g'
);
const VARIABLES = new RegExp(
  `(?:^|[;{(\\n])\\s*${MODIFIERS}(${TYPE}(?:\\[\\])*\\??)\\s+([A-Za-z_]\\w*)\\s*(?:=|;|,|\\bin\\b)`,
  'g'
);
const PARAMETER = new RegExp(`^(${TYPE}(?:\\[\\])*\\??)\\s+@?([A-Za-z_]\\w*)$`);

const MASK =
  /("""[\s\S]*?""")|(@"(?:[^"]|"")*")|(\$?"(?:[^"\\\n]|\\.)*")|('(?:[^'\\\n]|\\.)*')|\/\/[^\n]*|\/\*[\s\S]*?\*\//g;

/** The code with texts and comments blanked out, so only declarations are matched. */
const mask = (text) => text.replace(MASK, (part) => part.replace(/[^\n]/g, ' '));

/** For `var name = ...`, guess the type from the value that follows the = sign. */
function varType(original, index) {
  const value = original.slice(index).split(/[;\n]/)[0].trimStart();
  const created = value.match(/^new\s+([A-Za-z_][\w.]*(?:<[^>]*>)?)\s*(\[|\()/);
  if (created) return created[2] === '[' ? `${created[1]}[]` : created[1];
  if (/^[@$]*"/.test(value)) return 'string';
  if (/^'/.test(value)) return 'char';
  if (/^(true|false)\b/.test(value)) return 'bool';
  if (/^-?\d+(\.\d+)?[fFmM]\b/.test(value)) return 'float';
  if (/^-?\d+\.\d*[dD]?\b/.test(value)) return 'double';
  if (/^-?\d+[lL]?\b/.test(value)) return 'int';
  if (/^Console\.ReadLine\s*\(/.test(value)) return 'string';
  if (/^Console\.Read\s*\(/.test(value)) return 'int';
  if (/^[^;]*\.ToString\s*\(/.test(value)) return 'string';
  return '';
}

function parametersOf(list) {
  return list
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => part.replace(/^(?:this|params|ref|out|in)\s+/, '').replace(/\s*=.*$/, '').trim())
    .map((part) => {
      const match = part.match(PARAMETER);
      return match ? { name: match[2], type: match[1].replace(/\?$/, '') } : null;
    })
    .filter(Boolean);
}

export function declaredAt(state, position) {
  const original = state.doc.toString();
  const masked = mask(original);
  const found = [];

  for (const match of masked.matchAll(CLASSES)) {
    found.push({ index: match.index, name: match[1], kind: 'class', type: '' });
  }
  for (const match of masked.matchAll(METHODS)) {
    const name = match[2];
    if (RESERVED.has(name)) continue;
    const parameters = parametersOf(match[3]);
    const index = match.index;
    found.push({
      index,
      name,
      kind: 'method',
      type: match[1].replace(/\?$/, ''),
      parameters: parameters.map((parameter) => parameter.name),
    });
    for (const parameter of parameters) {
      found.push({ index, name: parameter.name, kind: 'variable', type: parameter.type });
    }
  }
  for (const match of masked.matchAll(VARIABLES)) {
    const name = match[2];
    if (RESERVED.has(name)) continue;
    const index = match.index;
    // A variable can be used only after the place that declares it.
    if (index + match[0].length > position) continue;
    const written = match[1].replace(/\?$/, '');
    const type = written === 'var' ? varType(original, index + match[0].length) : written;
    found.push({ index, name, kind: 'variable', type });
  }

  found.sort((a, b) => a.index - b.index);
  const nearest = new Map();
  for (const item of found.reverse()) {
    if (!nearest.has(item.name)) nearest.set(item.name, item);
  }
  return [...nearest.values()];
}
