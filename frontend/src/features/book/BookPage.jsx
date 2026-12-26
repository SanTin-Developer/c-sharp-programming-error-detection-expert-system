import { useTranslation } from 'react-i18next';
import Icon from '@/shared/ui/Icon.jsx';
import PdfViewer from './PdfViewer.jsx';
import './book.css';

const PDF_URL = '/CSharpNotesForProfessionals.pdf';

/** C# Lesson: the course PDF, read in the app. */
export default function BookPage() {
  const { t } = useTranslation();
  return (
    <main className="book-page">
      <section className="card book-shell" aria-labelledby="book-title">
        <header className="book-head">
          <div className="book-name">
            <span className="book-mark" aria-hidden="true">
              <Icon name="file" />
            </span>
            <div>
              <h1 id="book-title">{t('book.title')}</h1>
              <small>{t('book.subtitle')}</small>
            </div>
          </div>
          <div className="book-actions">
            <a className="book-open" href={PDF_URL} target="_blank" rel="noreferrer">
              <Icon name="external" />
              {t('book.open')}
            </a>
          </div>
        </header>
        <PdfViewer url={PDF_URL} />
      </section>
    </main>
  );
}
