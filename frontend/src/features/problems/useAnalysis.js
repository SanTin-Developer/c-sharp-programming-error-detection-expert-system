import { useCallback, useEffect, useRef, useState } from 'react';
import { analyzeCode } from './api.js';

const TYPING_PAUSE = 600; // ms after the student stops typing

const EMPTY = { code: null, results: null, session: null, error: '', checking: false };
const NO_EVIDENCE = {};

/**
 * Checks the code with the Flask backend whenever the student stops typing, and immediately when
 * `recheck()` is called or new code is opened (`session` changes).
 *
 * `evidence` holds extra facts the student confirmed in the app. When it changes, the code is
 * checked again with those facts.
 *
 * Returns [analysis, recheck]. `analysis` is {code, results, session, error, checking}:
 * `code` is the code the results belong to, `results` is null until a check finishes,
 * `error` is an error code such as 'unreachable', and `checking` is true while waiting or checking.
 */
export function useAnalysis(code, session, evidence = NO_EVIDENCE) {
  const [analysis, setAnalysis] = useState(EMPTY);
  const [nonce, setNonce] = useState(0);
  const checkedSession = useRef(null);
  const lastNonce = useRef(0);

  useEffect(() => {
    if (!code.trim()) {
      // An empty editor has nothing to check.
      // eslint-disable-next-line react/set-state-in-effect
      setAnalysis({ code: '', results: [], session, error: '', checking: false });
      return undefined;
    }
    const controller = new AbortController();
    const forced = checkedSession.current !== session || lastNonce.current !== nonce;
    const wait = forced ? 0 : TYPING_PAUSE;
    // Show the loading state at once; the request itself runs in the timer below.
    // eslint-disable-next-line react/set-state-in-effect
    setAnalysis((previous) => ({ ...previous, checking: true, error: '' }));
    const timer = setTimeout(async () => {
      checkedSession.current = session;
      lastNonce.current = nonce;
      try {
        const results = await analyzeCode(code, controller.signal, evidence);
        setAnalysis({ code, results, session, error: '', checking: false });
      } catch (error) {
        if (controller.signal.aborted) return;
        setAnalysis((previous) => ({ ...previous, checking: false, error: error.message }));
      }
    }, wait);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [code, session, nonce, evidence]);

  const recheck = useCallback(() => setNonce((value) => value + 1), []);
  return [analysis, recheck];
}
