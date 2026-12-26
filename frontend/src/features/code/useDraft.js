import { useCallback, useEffect, useState } from 'react';
import { saveAnalysis } from '@/features/history';
import { useAnalysis } from '@/features/problems';
import { readStored, store } from '@/shared/storage.js';

const NOT_SAVED = { code: null, name: '' };
const NO_EVIDENCE = {};

/** The code the student is working on, its analysis, and what it was last saved as. */
export function useDraft() {
  const [code, setCode] = useState(() => readStored('draft', ''));
  const [session, setSession] = useState(0); // Changes when other code is opened.
  const [saved, setSaved] = useState(NOT_SAVED);
  const [evidence, setEvidence] = useState(NO_EVIDENCE); // Facts the student told us about this code.
  const [analysis, recheck] = useAnalysis(code, session, evidence);

  useEffect(() => store('draft', code), [code]);

  const edit = useCallback((newCode) => {
    setEvidence((current) => (Object.keys(current).length ? NO_EVIDENCE : current));
    setCode(newCode);
  }, []);

  const addEvidence = useCallback((facts) => {
    if (!facts || !Object.keys(facts).length) return;
    setEvidence((current) => ({ ...current, ...facts }));
  }, []);

  function open(newCode, savedAs = NOT_SAVED) {
    setEvidence(NO_EVIDENCE);
    setCode(newCode);
    setSaved(savedAs);
    setSession((number) => number + 1);
  }

  /** Opens other code. Returns a way back when that replaced something the student wrote. */
  function replace(newCode) {
    open(newCode);
    const hadCode = code.trim() !== '' && code !== newCode;
    return hadCode ? () => open(code, saved) : null;
  }

  async function save(name) {
    await saveAnalysis(code, name, evidence);
    setSaved({ code, name });
  }

  return {
    code,
    edit,
    addEvidence,
    analysis,
    recheck,
    isEmpty: !code.trim(),
    isSaved: saved.code === code,
    savedName: saved.name,
    save,
    open,
    replace,
    startNew: () => open(''),
    reopen: ({ code: savedCode, name }) => open(savedCode, { code: savedCode, name }),
  };
}
