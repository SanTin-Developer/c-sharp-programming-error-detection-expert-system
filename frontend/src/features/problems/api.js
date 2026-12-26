import { send } from '@/shared/request.js';

export const analyzeCode = async (code, signal, evidence) => {
  const body = evidence && Object.keys(evidence).length ? { code, evidence } : { code };
  return (await send('POST', 'analyze', body, signal)).results;
};
