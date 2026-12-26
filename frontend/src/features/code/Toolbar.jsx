import { useTranslation } from 'react-i18next';
import Icon from '@/shared/ui/Icon.jsx';

/** The file name and the buttons above the code. `examples` is an element. */
export default function Toolbar({ isSaved, isEmpty, checking, onAnalyze, onSave, examples }) {
  const { t } = useTranslation();
  return (
    <div className="toolbar">
      <div className="file">
        <span className="file-icon" aria-hidden="true">
          <Icon name="code" />
        </span>
        <span className="file-name">Program.cs</span>
        {!isSaved && (
          <span
            className="unsaved"
            role="img"
            aria-label={t('editor.unsaved')}
            title={t('editor.unsaved')}
          />
        )}
      </div>
      <div className="toolbar-actions">
        {examples}
        <button type="button" onClick={onSave} disabled={isEmpty || isSaved}>
          <Icon name={isSaved ? 'check' : 'save'} />
          <span>{t('editor.save')}</span>
        </button>
        <button
          type="button"
          className="primary analyze-button"
          onClick={onAnalyze}
          disabled={isEmpty}
          aria-busy={checking}>
          {checking ? (
            <span className="spinner small" aria-hidden="true" />
          ) : (
            <Icon name="analyze" />
          )}
          <span>{t('editor.analyze')}</span>
        </button>
      </div>
    </div>
  );
}
