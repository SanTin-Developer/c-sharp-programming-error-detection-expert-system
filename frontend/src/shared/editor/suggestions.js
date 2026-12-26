import { snippet } from '@codemirror/autocomplete';
import i18n from '@/shared/i18n';
import { declaredAt } from './declared.js';
import { membersOf, resultOf } from './csMembers.js';

const shortcuts = [
  ['cw', 'Console.WriteLine(${});', 'print'],
  ['fori', 'for (int ${i} = 0; ${i} < ${count}; ${i}++) {\n\t${}\n}', 'loop'],
  ['foreach', 'foreach (var ${item} in ${items}) {\n\t${}\n}', 'loop'],
  ['while', 'while (${condition}) {\n\t${}\n}', 'loop'],
  ['if', 'if (${condition}) {\n\t${}\n}', 'condition'],
  ['ifelse', 'if (${condition}) {\n\t${}\n} else {\n\t${}\n}', 'condition'],
  ['read', 'Console.ReadLine()', 'input'],
];

const words =
  'abstract as async await base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using var virtual void volatile while Console Math Convert Random List DateTime TimeSpan StringBuilder Environment';

const WORD = /^\w*$/;

const TYPE =
  '(?:bool|byte|char|decimal|double|float|int|long|object|sbyte|short|string|uint|ulong|ushort|var|void|[A-Z]\\w*(?:<[^>]*>)?(?:\\[\\])?\\??)';

/** A type and then the start of a name, as in "int ag" or "string[] na". */
const NAMING = new RegExp(`(?:^|[\\s(,<])${TYPE}\\s+\\w*$`);

/** The line up to the cursor. What is inside " " is blanked out, so only code is matched. */
function lineBefore({ state, pos }) {
  const { from } = state.doc.lineAt(pos);
  return state
    .sliceDoc(from, pos)
    .replace(/@"(?:[^"]|"")*"|"(?:[^"\\]|\\.)*"/g, (part) => `"${'_'.repeat(Math.max(0, part.length - 2))}"`);
}

/** True when the cursor is inside a text, a character or a comment, where no code suggestion belongs. */
function inTextOrComment(state, pos) {
  const { from } = state.doc.lineAt(pos);
  const line = state.sliceDoc(from, pos);
  let quote = '';
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quote) {
      if (char === '\\') i++;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") quote = char;
    else if (char === '/' && line[i + 1] === '/') return true;
  }
  if (quote) return true;
  const documentBefore = state.sliceDoc(0, pos);
  // A block comment can start on an earlier line and end after the cursor.
  return documentBefore.lastIndexOf('/*') > documentBefore.lastIndexOf('*/');
}

/** A field, or a method with places to fill in. Keeps the parentheses that are already there. */
function member({ name, parameters }, detail, boost) {
  const places = (parameters ?? []).map((parameter) => `\${${parameter}}`).join(', ');
  const inside = places || (name.startsWith('Write') ? '${}' : '');
  return {
    label: parameters ? `${name}(${parameters.join(', ')})` : name,
    detail,
    boost,
    apply(view, completion, from, to) {
      const isCall = view.state.sliceDoc(to, to + 1) === '(';
      const template = parameters && !isCall ? `${name}(${inside})\${}` : `${name}\${}`;
      snippet(template)(view, completion, from, to);
    },
  };
}

/** The place of the bracket that opens what the last character of `text` closes. */
function openingOf(text) {
  let depth = 0;
  for (let i = text.length - 1; i >= 0; i--) {
    if (')]'.includes(text[i])) depth++;
    if ('(['.includes(text[i]) && --depth === 0) return i;
  }
  return -1;
}

/** The type of the expression that `text` ends with: "string", "int[]", "List<int>" or undefined. */
function typeOf(text, declared) {
  text = text.trimEnd();
  if (text.endsWith('"')) return 'string';
  if (text.endsWith("'")) return 'char';
  if (text.endsWith(']')) {
    const open = openingOf(text);
    const before = text.slice(0, Math.max(open, 0)).trimEnd();
    if (/\bnew\s+[^[\]]+$/.test(before)) {
      const base = typeOf(before, declared);
      return base ? (base.endsWith('[]') ? base : `${base}[]`) : undefined;
    }
    const array = typeOf(before, declared);
    return array === 'string' ? 'char' : array?.endsWith('[]') ? array.slice(0, -2) : undefined;
  }
  const isCall = text.endsWith(')');
  const start = isCall ? text.slice(0, Math.max(openingOf(text), 0)) : text;
  const [, before, name] = start.match(/^(.*?)([A-Za-z_]\w*(?:<[\w<>, ]*>)?)\s*$/) ?? [];
  if (!name) return undefined;
  if (before.trimEnd().endsWith('.')) {
    const owner = typeOf(before.trimEnd().slice(0, -1).trimEnd(), declared);
    return owner && resultOf(owner, name);
  }
  if (isCall && /\bnew\s+$/.test(before)) return name;
  const kind = isCall ? 'method' : 'variable';
  const own = declared.find((one) => one.name === name && one.kind === kind);
  if (own?.type) return own.type;
  if (isCall) return undefined;
  // Types such as Console, Math, int or List have members of their own.
  return membersOf(name).length > 0 ? name : undefined;
}

/** What can follow the dot before the cursor, or null when the cursor is not after a dot. */
function afterDot(context) {
  const text = lineBefore(context);
  const [, owner, typed] = text.match(/^(.*\S)\s*\.\s*(\w*)$/) ?? [];
  if (owner === undefined) return null;
  const type = typeOf(owner, declaredAt(context.state, context.pos)) ?? '';
  return {
    from: context.pos - typed.length,
    validFor: WORD,
    options: membersOf(type).map((one, index) =>
      member(one, i18n.t(`suggestions.members.${one.group}.${one.name}`), -index)
    ),
  };
}

const NAMESPACES = ['System', 'System.Collections.Generic', 'System.Text', 'System.IO', 'System.Linq', 'System.Globalization'];

/** The namespaces to write after `using`. */
function inUsing(context) {
  const typed = context.matchBefore(/^\s*using\s+[\w.]*/);
  if (!typed) return null;
  return {
    from: context.pos - typed.text.match(/[\w.]*$/)[0].length,
    validFor: /^[\w.]*$/,
    options: NAMESPACES.map((name) => ({ label: `${name};`, type: 'keyword' })),
  };
}

/** The student's own names first, then short names that expand into code, then C# words. */
function names(context) {
  const word = context.matchBefore(/\w*/);
  const isNumber = /^\d/.test(word.text);
  // While a new name is being chosen, a suggestion would only be in the way.
  const isNaming = NAMING.test(lineBefore(context));
  if (isNumber || (!context.explicit && (word.text === '' || isNaming))) return null;
  return {
    from: word.from,
    validFor: WORD,
    options: [
      ...declaredAt(context.state, word.from).map((one, index) => {
        const boost = Math.max(50 - index, 2);
        return one.kind === 'method'
          ? member(one, one.type, boost)
          : { label: one.name, detail: one.type || one.kind, boost };
      }),
      ...shortcuts.map(([label, template, detail]) => ({
        label,
        detail: i18n.t(`suggestions.${detail}`),
        boost: 1,
        apply: snippet(template),
      })),
      ...words.split(' ').map((label) => ({ label })),
    ],
  };
}

export const suggestions = [
  (context) => {
    if (inTextOrComment(context.state, context.pos)) return null;
    return inUsing(context) ?? afterDot(context) ?? names(context);
  },
];
