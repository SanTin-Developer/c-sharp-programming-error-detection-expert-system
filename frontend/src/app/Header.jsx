import { useTranslation } from 'react-i18next';
import i18n, { LANGUAGES } from '@/shared/i18n';
import Dropdown from '@/shared/ui/Dropdown.jsx';
import Icon from '@/shared/ui/Icon.jsx';
import { PAGES } from './usePage.js';

/** Top bar: app name, the page tabs, the light/dark theme switch and the language switcher. */
export default function Header({ page, theme, onTheme }) {
  const { t } = useTranslation();
  return (
    <header className="topbar">
      <a className="brand" href="#/" aria-label="C# Error Expert">
        <span className="brand-mark" aria-hidden="true">
          C#
        </span>
        <span className="brand-text">
          <strong>C# Error Expert</strong>
          <small>{t('tagline')}</small>
        </span>
      </a>
      <nav aria-label={t('menu')}>
        {Object.entries(PAGES).map(([address, { name, icon }]) => (
          <a key={address} href={address} aria-current={address === page ? 'page' : undefined}>
            <Icon name={icon} />
            {t(`nav.${name}`)}
          </a>
        ))}
      </nav>
      <div className="topbar-actions">
        <div className="theme-switch" role="group" aria-label={t('theme.label')}>
          <button
            type="button"
            aria-pressed={theme === 'light'}
            onClick={() => onTheme('light')}
            title={t('theme.light')}>
            <Icon name="sun" />
            {t('theme.light')}
          </button>
          <button
            type="button"
            aria-pressed={theme === 'dark'}
            onClick={() => onTheme('dark')}
            title={t('theme.dark')}>
            <Icon name="moon" />
            {t('theme.dark')}
          </button>
        </div>
        <div className="language-switch">
          <Dropdown
            label={t('language')}
            icon="globe"
            align="right"
            value={i18n.language}
            options={Object.entries(LANGUAGES).map(([value, label]) => ({ value, label }))}
            onChange={(language) => i18n.changeLanguage(language)}
          />
        </div>
      </div>
    </header>
  );
}
