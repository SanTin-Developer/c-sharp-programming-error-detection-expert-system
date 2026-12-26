import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { lessonName, localCompilerMessage, localText } from '@/shared/i18n';
import Icon from '@/shared/ui/Icon.jsx';
import EvidenceRequest from './EvidenceRequest.jsx';
import { problemName } from './problemName.js';
import Reasoning from './Reasoning.jsx';

/**
 * The diagnosis panel. `state` is one of: empty, loading, clean, results, offline, error.
 * `items` is listItems(analysis.results), `current` is the selected item.
 */
export default function DiagnosisPanel({
  state,
  items,
  current,
  error,
  checking,
  onSelect,
  onApplyFix,
  onOpenLesson,
  onEvidence,
  onRetry,
}) {
  const { t } = useTranslation();
  const count = state === 'results' || state === 'clean' ? items.length : null;
  return (
    <section className="card diagnosis" aria-label={t('diagnosis.title')}>
      <header className="diagnosis-head">
        <div className="diagnosis-title">
          <span className="head-icon" aria-hidden="true">
            <Icon name="analyze" />
          </span>
          <div>
            <p className="eyebrow">{t('diagnosis.eyebrow')}</p>
            <h2>{t('diagnosis.title')}</h2>
          </div>
        </div>
        {count !== null && (
          <span
            className={count > 0 ? 'count-pill error' : 'count-pill success'}
            aria-live="polite">
            {t('diagnosis.count', { count })}
          </span>
        )}
      </header>
      <div className="diagnosis-body">
        {state === 'empty' && <EmptyState />}
        {state === 'loading' && <LoadingState />}
        {state === 'clean' && <CleanState />}
        {state === 'offline' && <OfflineState onRetry={onRetry} />}
        {state === 'error' && <ErrorState error={error} onRetry={onRetry} />}
        {state === 'results' && current && (
          <Results
            items={items}
            current={current}
            checking={checking}
            onSelect={onSelect}
            onApplyFix={onApplyFix}
            onOpenLesson={onOpenLesson}
            onEvidence={onEvidence}
          />
        )}
      </div>
    </section>
  );
}

function EmptyState() {
  const { t } = useTranslation();
  const steps = ['write', 'analyze', 'learn'];
  return (
    <div className="state-panel">
      <div className="state-icon accent" aria-hidden="true">
        <Icon name="code" />
      </div>
      <h3>{t('diagnosis.emptyTitle')}</h3>
      <ol className="howto">
        {steps.map((step, index) => (
          <li key={step}>
            <span className="howto-num" aria-hidden="true">
              {index + 1}
            </span>
            <div>
              <strong>{t(`diagnosis.steps.${step}.title`)}</strong>
              <p>{t(`diagnosis.steps.${step}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function LoadingState() {
  const { t } = useTranslation();
  return (
    <div className="state-panel" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <h3>{t('diagnosis.loading')}</h3>
      <div className="skeleton-lines" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

function CleanState() {
  const { t } = useTranslation();
  return (
    <div className="state-panel" role="status">
      <div className="state-icon success" aria-hidden="true">
        <Icon name="check" />
      </div>
      <h3>{t('diagnosis.cleanTitle')}</h3>
      <p>{t('diagnosis.cleanText')}</p>
    </div>
  );
}

function OfflineState({ onRetry }) {
  const { t } = useTranslation();
  return (
    <div className="state-panel wide" role="alert">
      <div className="state-head">
        <div className="state-icon danger" aria-hidden="true">
          <Icon name="alert" />
        </div>
        <h3>{t('offline.title')}</h3>
      </div>
      <p>{t('offline.text')}</p>
      <div className="help-steps">
        <p className="help-label">{t('offline.howToFix')}</p>
        <ol>
          <li>
            {t('offline.step1')}
            <pre className="command">
              <code>cd backend</code>
              <code>.venv\Scripts\python app.py</code>
            </pre>
            <p>{t('offline.step1Note')}</p>
          </li>
          <li>
            {t('offline.step2')}
            <pre className="command">
              <code>dotnet --version</code>
            </pre>
            <p>{t('offline.step2Note')}</p>
          </li>
        </ol>
      </div>
      <button type="button" className="primary" onClick={onRetry}>
        <Icon name="refresh" />
        {t('offline.retry')}
      </button>
    </div>
  );
}

function ErrorState({ error, onRetry }) {
  const { t } = useTranslation();
  return (
    <div className="state-panel wide" role="alert">
      <div className="state-head">
        <div className="state-icon danger" aria-hidden="true">
          <Icon name="alert" />
        </div>
        <h3>{t('diagnosis.errorTitle')}</h3>
      </div>
      <p>{t(`errors.${error}`)}</p>
      <button type="button" className="primary" onClick={onRetry}>
        <Icon name="refresh" />
        {t('offline.retry')}
      </button>
    </div>
  );
}

function Results({ items, current, checking, onSelect, onApplyFix, onOpenLesson, onEvidence }) {
  const { t } = useTranslation();
  const others = items.filter((item) => item.id !== current.id);
  return (
    <>
      <ErrorCard
        key={current.id}
        item={current}
        checking={checking}
        onApplyFix={onApplyFix}
        onOpenLesson={onOpenLesson}
        onEvidence={onEvidence}
      />
      {others.length > 0 && (
        <div className="other-errors">
          <h3 className="section-label">{t('diagnosis.otherErrors', { count: others.length })}</h3>
          <ul className="error-rows">
            {others.map((item) => (
              <li key={item.id}>
                <button type="button" className="error-row" onClick={() => onSelect(item)}>
                  <span className="row-num">{item.number}</span>
                  <span className="row-code">{item.result.facts.error_code}</span>
                  <span className="row-title">{problemName(item.result)}</span>
                  <span className="row-line">
                    {t('diagnosis.line', { line: item.result.line })}
                  </span>
                  <Icon name="right" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function ErrorCard({ item, checking, onApplyFix, onOpenLesson, onEvidence }) {
  const { t } = useTranslation();
  const { result, number } = item;
  const { diagnosis, facts, trace, fix, message, line, request } = result;
  const code = facts.error_code ?? diagnosis?.id ?? '';
  const title = diagnosis ? localText(diagnosis, 'name') : t('noRule');
  const canApply = Boolean(fix?.edits?.length);
  return (
    <article className="error-card appear" aria-label={title}>
      <header className="error-card-head">
        <span className="code-chip">{code}</span>
        {diagnosis?.category && (
          <span className="tag category">{localText(diagnosis.category, 'name')}</span>
        )}
        <span className="tag line">{t('diagnosis.line', { line })}</span>
        <span className="error-number">
          {t('diagnosis.errorNumber', { number })}
        </span>
      </header>
      <h3 className="error-title">{title}</h3>
      {message && (
        <div className="compiler-box">
          <span className="label">{t('diagnosis.compilerMessage')}</span>
          <pre>{localCompilerMessage(message)}</pre>
        </div>
      )}
      {diagnosis ? (
        <>
          <section className="dx-section dx-cause">
            <h4>{t('diagnosis.cause')}</h4>
            <p>{localText(diagnosis, 'cause')}</p>
          </section>
          <section className="dx-section dx-fix">
            <h4>{t('diagnosis.fix')}</h4>
            <p>{localText(diagnosis, 'fix')}</p>
            {fix?.edits?.length > 0 && (
              <div className="diff" role="group" aria-label={t('diagnosis.diffLabel')}>
                <pre className="diff-line removed">
                  <span className="diff-sign" aria-hidden="true">
                    −
                  </span>
                  <code>{fix.before}</code>
                </pre>
                <pre className="diff-line added">
                  <span className="diff-sign" aria-hidden="true">
                    +
                  </span>
                  <code>{fix.after}</code>
                </pre>
              </div>
            )}
            <div className="actions">
              <button
                type="button"
                className="primary"
                onClick={() => onApplyFix(result)}
                disabled={!canApply}
                title={canApply ? undefined : t('diagnosis.noAutoFix')}>
                <Icon name="check" />
                {t('diagnosis.applyFix')}
              </button>
              <button
                type="button"
                onClick={() => onOpenLesson(diagnosis)}>
                <Icon name="book" />
                {t('diagnosis.viewLesson')}
              </button>
            </div>
            {!canApply && <p className="muted hint">{t('diagnosis.noAutoFix')}</p>}
          </section>
          {trace.length > 0 && (
            <section className="dx-section dx-rules">
              <h4>{t('diagnosis.rules')}</h4>
              <div className="rule-chain">
                {trace.map((step, index) => (
                  <Fragment key={step.rule_id}>
                    {index > 0 && <Icon name="right" />}
                    <code className="rule-id">{step.rule_id}</code>
                  </Fragment>
                ))}
              </div>
            </section>
          )}
          <Reasoning facts={facts} trace={trace} />
          <p className="muted meta">
            {lessonName(t, diagnosis.lesson)}
            {diagnosis.entry_status === 'draft' && ` · ${t('draft')}`}
          </p>
        </>
      ) : (
        <>
          <div className="notice no-rule">{t('diagnosis.noRule')}</div>
          <EvidenceRequest request={request} checking={checking} onSubmit={onEvidence} />
          <div className="actions">
            <button type="button" className="primary" disabled>
              <Icon name="check" />
              {t('diagnosis.applyFix')}
            </button>
            <button type="button" disabled>
              <Icon name="book" />
              {t('diagnosis.viewLesson')}
            </button>
          </div>
        </>
      )}
    </article>
  );
}
