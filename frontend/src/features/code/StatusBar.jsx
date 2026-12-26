import { useTranslation } from 'react-i18next';

/** Under the editor: line and column, the C# runtime, whether checking, and the real backend state. */
export default function StatusBar({ cursor, checking, connection }) {
  const { t } = useTranslation();
  const key = connection === 'online' ? 'connected' : connection === 'offline' ? 'offline' : 'connecting';
  return (
    <footer className="statusbar">
      <span className="status-item position">{t('editor.position', cursor)}</span>
      <span className="status-item runtime">.NET / C#</span>
      <span className="status-right">
        {checking && (
          <span className="status-item checking" aria-live="polite">
            <span className="spinner tiny" aria-hidden="true" />
            {t('editor.checking')}
          </span>
        )}
        <span className={`status-item connection ${connection}`} role="status" aria-live="polite">
          <span className="dot" aria-hidden="true" />
          {t(`status.${key}`)}
        </span>
      </span>
    </footer>
  );
}
