const kindOf = (result) =>
  `${result.diagnosis?.id ?? result.facts.error_code}:${result.facts.name ?? ''}`;

/** Gives each result a stable id for selection, and its number in the list. */
export function listItems(results) {
  const seen = {};
  return results.map((result, index) => {
    const kind = kindOf(result);
    seen[kind] = (seen[kind] ?? 0) + 1;
    return { id: `${kind}#${seen[kind]}`, number: index + 1, result };
  });
}
