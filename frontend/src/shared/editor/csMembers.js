/**
 * What can follow a dot in C#, for the types beginners use: `name(parameters):type of the result`.
 * A group named like a type (Console, Math, int, ...) is what follows the type name itself.
 * The explanations are in i18n, under suggestions.members.<group>.<name>.
 */
const MEMBERS = {
  string:
    'Length:int Trim():string ToUpper():string ToLower():string Substring(start):string Substring(start,length):string Contains(text):bool StartsWith(text):bool EndsWith(text):bool IndexOf(text):int Replace(old,new):string Split(separator):string[] ToCharArray():char[] Equals(other):bool',
  array: 'Length:int',
  Console: 'WriteLine():void Write(value):void ReadLine():string Read():int Clear():void',
  Math: 'Max(a,b):number Min(a,b):number Abs(number):number Pow(base,power):double Sqrt(number):double Round(number):double Floor(number):double Ceiling(number):double Random():double PI:double',
  int: 'Parse(text):int MaxValue:int MinValue:int',
  double: 'Parse(text):double MaxValue:double MinValue:double',
  char: 'IsDigit(c):bool IsLetter(c):bool ToUpper():char ToLower():char',
  List: 'Add(item):void AddRange(items):void Remove(item):bool RemoveAt(index):void Clear():void Contains(item):bool IndexOf(item):int Insert(index,item):void Sort():void ToArray():array Count:int',
  Random: 'Next():int Next(min,max):int NextDouble():double',
  DateTime: 'Now:DateTime Today:DateTime Year:int Month:int Day:int',
};

const members = Object.fromEntries(
  Object.entries(MEMBERS).map(([type, list]) => [
    type,
    list.split(' ').map((member) => {
      const [, name, parameters, result] = member.match(/^(\w+)(?:\((.*)\))?:(.+)$/);
      return { name, result, parameters: parameters?.split(',').filter(Boolean) };
    }),
  ])
);

const ALIASES = { String: 'string', Int32: 'int', Double: 'double', Char: 'char', Boolean: 'bool' };

/** List<int> has the members of List, and every array has those of "array". */
const groupOf = (type) => {
  const plain = type.replace(/\?$/, '');
  if (plain.endsWith('[]')) return 'array';
  const base = plain.replace(/<.*/, '');
  return ALIASES[base] ?? base;
};

/** The members of a type, such as "string" or "Console". `parameters` is missing for a field. */
export function membersOf(type) {
  const group = groupOf(type);
  return (members[group] ?? []).map((member) => ({ ...member, group }));
}

/** The type that a member gives, or undefined. An item of List<string> is a string. */
export function resultOf(type, name) {
  const result = membersOf(type).find((member) => member.name === name)?.result;
  return result === 'item' ? type.match(/<(.+)>/)?.[1] : result;
}
