import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import Icon from '@/shared/ui/Icon.jsx';

GlobalWorkerOptions.workerSrc = workerUrl;

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.15;
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/** Reads a PDF in the app: one page at a time, with page, zoom and a loading state. */
export default function PdfViewer({ url }) {
  const { t } = useTranslation();
  const [pdf, setPdf] = useState(null);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('loading');
  const [page, setPage] = useState(1);
  const [draftPage, setDraftPage] = useState('1');
  const [zoom, setZoom] = useState(1);
  const [frameWidth, setFrameWidth] = useState(0);
  const [rendering, setRendering] = useState(false);
  const viewportRef = useRef(null);
  const canvasRef = useRef(null);

  // Open the document once. The worker keeps the main thread responsive while it parses.
  useEffect(() => {
    let cancelled = false;
    const loading = getDocument({ url });
    loading.promise
      .then((document) => {
        if (cancelled) return;
        setPdf(document);
        setTotal(document.numPages);
        setPage(1);
        setDraftPage('1');
        setStatus('ready');
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('Could not open the C# lesson PDF', error);
        setStatus('error');
      });
    return () => {
      cancelled = true;
      loading.destroy();
    };
  }, [url]);

  // Fit the page to the width of the reader, and follow it when the window is resized.
  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return undefined;
    let lastWidth = -1;
    const update = () => {
      const width = element.clientWidth;
      if (width === lastWidth) return;
      lastWidth = width;
      setRendering(true);
      setFrameWidth(width);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Draw the current page on a canvas. A new page, zoom or width cancels the drawing before it.
  useEffect(() => {
    if (!pdf || frameWidth === 0) return undefined;
    let active = true;
    let task;
    pdf
      .getPage(page)
      .then((pdfPage) => {
        if (!active) return undefined;
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const baseWidth = clamp(frameWidth - 40, 240, 1160);
        const scale = (baseWidth * zoom) / pdfPage.getViewport({ scale: 1 }).width;
        const viewport = pdfPage.getViewport({ scale });
        const outputScale = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        const transform = outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0];
        task = pdfPage.render({
          canvas,
          canvasContext: canvas.getContext('2d'),
          viewport,
          transform,
        });
        return task.promise;
      })
      .then(() => {
        if (active) setRendering(false);
      })
      .catch((error) => {
        if (!active || error?.name === 'RenderingCancelledException') return;
        console.error('Could not draw the PDF page', error);
        setRendering(false);
      });
    return () => {
      active = false;
      task?.cancel();
    };
  }, [pdf, page, zoom, frameWidth]);

  useEffect(() => {
    viewportRef.current?.scrollTo({ top: 0 });
  }, [page]);

  const goTo = useCallback(
    (wanted) => {
      if (!total) return;
      const next = clamp(wanted, 1, total);
      setDraftPage(String(next));
      if (next === page) return;
      setRendering(true);
      setPage(next);
    },
    [page, total]
  );

  // Left and right arrows move between pages, unless the student is typing in the page box.
  useEffect(() => {
    function onKeyDown(event) {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || event.target?.isContentEditable) return;
      if (event.key === 'ArrowLeft') goTo(page - 1);
      if (event.key === 'ArrowRight') goTo(page + 1);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goTo, page]);

  function commitPage() {
    const wanted = Number.parseInt(draftPage, 10);
    if (Number.isFinite(wanted)) goTo(wanted);
    else setDraftPage(String(page));
  }

  function changeZoom(delta) {
    const next = Math.round(clamp(zoom + delta, MIN_ZOOM, MAX_ZOOM) * 100) / 100;
    if (next === zoom) return;
    setRendering(true);
    setZoom(next);
  }

  function fitWidth() {
    if (zoom === 1) return;
    setRendering(true);
    setZoom(1);
  }

  const ready = status === 'ready' && total > 0;
  const busy = !ready || rendering;

  return (
    <>
      <div className="pdf-toolbar" role="toolbar" aria-label={t('book.toolbar')}>
        <div className="pdf-group">
          <button
            type="button"
            className="icon-only"
            onClick={() => goTo(page - 1)}
            disabled={!ready || page <= 1}
            aria-label={t('book.previous')}
            title={t('book.previous')}>
            <Icon name="left" />
          </button>
          <input
            className="pdf-page-input"
            type="number"
            inputMode="numeric"
            min={1}
            max={Math.max(total, 1)}
            value={draftPage}
            disabled={!ready}
            aria-label={t('book.pageNumber')}
            onChange={(event) => setDraftPage(event.target.value)}
            onBlur={commitPage}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
          />
          <span className="pdf-total">/ {total || '…'}</span>
          <button
            type="button"
            className="icon-only"
            onClick={() => goTo(page + 1)}
            disabled={!ready || page >= total}
            aria-label={t('book.next')}
            title={t('book.next')}>
            <Icon name="right" />
          </button>
        </div>
        <div className="pdf-group">
          <button
            type="button"
            className="icon-only"
            onClick={() => changeZoom(-ZOOM_STEP)}
            disabled={!ready || zoom <= MIN_ZOOM}
            aria-label={t('book.zoomOut')}
            title={t('book.zoomOut')}>
            <Icon name="zoomOut" />
          </button>
          <button
            type="button"
            className="pdf-zoom"
            onClick={fitWidth}
            disabled={!ready}
            aria-label={t('book.fit')}
            title={t('book.fit')}>
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="icon-only"
            onClick={() => changeZoom(ZOOM_STEP)}
            disabled={!ready || zoom >= MAX_ZOOM}
            aria-label={t('book.zoomIn')}
            title={t('book.zoomIn')}>
            <Icon name="zoomIn" />
          </button>
        </div>
      </div>
      <div className="pdf-viewport" ref={viewportRef}>
        {status === 'loading' && (
          <div className="pdf-state">
            <span className="spinner" />
            <p>{t('book.loading')}</p>
          </div>
        )}
        {status === 'error' && (
          <div className="pdf-state">
            <span className="pdf-state-icon" aria-hidden="true">
              <Icon name="alert" />
            </span>
            <p>{t('book.error')}</p>
            <a className="book-open" href={url} target="_blank" rel="noreferrer">
              <Icon name="external" />
              {t('book.open')}
            </a>
          </div>
        )}
        {ready && (
          <div className="pdf-stage" aria-busy={rendering}>
            <div className="pdf-sheet">
              <canvas
                ref={canvasRef}
                className="pdf-canvas"
                role="img"
                aria-label={t('book.page', { page, total })}
                style={{ opacity: busy ? 0.35 : 1 }}>
                {t('book.page', { page, total })}
              </canvas>
              {busy && (
                <div className="pdf-busy" role="status">
                  <span className="spinner" />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
