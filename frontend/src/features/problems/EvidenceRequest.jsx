import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { localText } from '@/shared/i18n';
import Icon from '@/shared/ui/Icon.jsx';

const NO_ANSWERS = {};

/**
 * When no rule explains an error, asks the student for the missing evidence and shows
 * examples of common mistakes to compare with their code.
 */
export default function EvidenceRequest({ request, checking, onSubmit }) {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState(NO_ANSWERS);
  const [chosen, setChosen] = useState(null);

  if (!request) return null;
  const questions = request.questions ?? [];
  const symptoms = request.symptoms ?? [];
  if (questions.length === 0 && symptoms.length === 0) return null;

  const answered = Object.keys(answers).length > 0;
  const selected = symptoms.find((symptom) => symptom.id === chosen) ?? null;

  function setAnswer(fact, value) {
    setAnswers((current) => {
      if (value === '') {
        const rest = { ...current };
        delete rest[fact];
        return rest;
      }
      return { ...current, [fact]: value };
    });
  }

  function submitAnswers(event) {
    event.preventDefault();
    if (!answered || checking) return;
    const evidence = {};
    for (const [fact, value] of Object.entries(answers)) {
      const clean = typeof value === 'string' ? value.trim() : value;
      if (clean !== '') evidence[fact] = clean;
    }
    if (Object.keys(evidence).length === 0) return;
    setAnswers(NO_ANSWERS);
    onSubmit(evidence);
  }

  function submitSymptom() {
    if (!selected || checking) return;
    setChosen(null);
    onSubmit(selected.evidence);
  }

  return (
    <section className="evidence" aria-label={t('evidence.title')}>
      <header className="evidence-head">
        <span className="evidence-icon" aria-hidden="true">
          <Icon name="help" />
        </span>
        <div>
          <h4>{t('evidence.title')}</h4>
          <p>{t('evidence.intro')}</p>
        </div>
      </header>

      {questions.length > 0 && (
        <form className="evidence-form" onSubmit={submitAnswers}>
          {questions.map((question) => (
            <fieldset key={question.fact} className="evidence-question">
              <legend>{localText(question, 'question')}</legend>
              <p className="evidence-example">{localText(question, 'example')}</p>
              {question.options?.length ? (
                <div className="evidence-options">
                  {question.options.map((option, index) => (
                    <label key={`${question.fact}-${index}`} className="evidence-option">
                      <input
                        type="radio"
                        name={`evidence-${question.fact}`}
                        checked={Object.is(answers[question.fact], option.value)}
                        disabled={checking}
                        onChange={() => setAnswer(question.fact, option.value)}
                      />
                      <span>{localText(option, 'label')}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <input
                  className="evidence-text"
                  type="text"
                  value={typeof answers[question.fact] === 'string' ? answers[question.fact] : ''}
                  placeholder={localText(question, 'example')}
                  disabled={checking}
                  onChange={(event) => setAnswer(question.fact, event.target.value)}
                />
              )}
            </fieldset>
          ))}
          <button
            type="submit"
            className="primary"
            disabled={!answered || checking}>
            {checking ? (
              <span className="spinner small" aria-hidden="true" />
            ) : (
              <Icon name="refresh" />
            )}
            {t('evidence.check')}
          </button>
        </form>
      )}

      {symptoms.length > 0 && (
        <div className="evidence-symptoms">
          <h4>{questions.length > 0 ? t('evidence.orExamples') : t('evidence.examplesTitle')}</h4>
          <p className="muted">{t('evidence.examplesText')}</p>
          <ul className="symptom-list">
            {symptoms.map((symptom) => (
              <li key={symptom.id}>
                <button
                  type="button"
                  className="symptom-option"
                  aria-pressed={chosen === symptom.id}
                  disabled={checking}
                  onClick={() => setChosen(chosen === symptom.id ? null : symptom.id)}>
                  <span className="symptom-radio" aria-hidden="true" />
                  <span className="symptom-text">
                    <strong>{localText(symptom, 'name')}</strong>
                    <code>{symptom.sample}</code>
                  </span>
                </button>
                {selected?.id === symptom.id && (
                  <div className="symptom-example appear">
                    <div>
                      <h5 className="symptom-wrong">{t('evidence.broken')}</h5>
                      <pre>
                        <code>{selected.broken_code}</code>
                      </pre>
                    </div>
                    <div>
                      <h5 className="symptom-right">{t('evidence.corrected')}</h5>
                      <pre>
                        <code>{selected.corrected_code}</code>
                      </pre>
                    </div>
                    <button
                      type="button"
                      className="primary"
                      disabled={checking}
                      onClick={submitSymptom}>
                      {checking ? (
                        <span className="spinner small" aria-hidden="true" />
                      ) : (
                        <Icon name="check" />
                      )}
                      {t('evidence.useExample')}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
