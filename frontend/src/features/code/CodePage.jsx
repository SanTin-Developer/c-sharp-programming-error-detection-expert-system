import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DiagnosisPanel, listItems } from '@/features/problems';
import CodeEditor from '@/shared/editor/CodeEditor.jsx';
import NameDialog from '@/shared/ui/NameDialog.jsx';
import ExamplesMenu from './ExamplesMenu.jsx';
import StatusBar from './StatusBar.jsx';
import Toolbar from './Toolbar.jsx';
import { useBackendStatus } from './useBackendStatus.js';
import './code.css';

/**
 * C# Error Expert workspace: the editor on the left, the diagnosis panel on the right.
 * The code is only analyzed by the backend; it is never executed.
 */
export default function CodePage({ draft, onToast }) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState(null); // An item's id, or null for the first error.
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [isNaming, setNaming] = useState(false);
  const editor = useRef(null);
  const { status: backendStatus, check: checkBackend } = useBackendStatus();
  const { code, analysis, isEmpty, isSaved, edit, recheck, open, save } = draft;

  const offline = backendStatus === 'offline' || analysis.error === 'unreachable';
  const fresh = !analysis.error && analysis.code === code && Array.isArray(analysis.results);
  const items = useMemo(() => (fresh ? listItems(analysis.results) : []), [fresh, analysis.results]);
  const currentId =
    picked && items.some((item) => item.id === picked) ? picked : (items[0]?.id ?? null);
  const current = items.find((item) => item.id === currentId) ?? null;
  const marks = useMemo(
    () =>
      items.map(({ id, number, result: { start, end } }) => ({
        start,
        end,
        number,
        selected: id === currentId,
      })),
    [items, currentId]
  );

  let state;
  if (isEmpty && !analysis.error) state = 'empty';
  else if (offline) state = 'offline';
  else if (analysis.error) state = 'error';
  else if (!fresh) state = 'loading';
  else if (items.length === 0) state = 'clean';
  else state = 'results';

  // When the backend comes back after being offline, check the code again by itself.
  const wasOnline = useRef(backendStatus === 'online');
  useEffect(() => {
    const online = backendStatus === 'online';
    if (online && !wasOnline.current && analysis.error === 'unreachable' && !isEmpty) recheck();
    wasOnline.current = online;
  }, [backendStatus, analysis.error, isEmpty, recheck]);

  const pick = useCallback((item) => {
    setPicked(item.id);
    requestAnimationFrame(() => editor.current?.goToLine(item.result.line));
  }, []);

  async function retry() {
    const online = await checkBackend();
    if (online && !isEmpty) {
      setPicked(null);
      recheck();
    }
  }

  function analyzeNow() {
    if (isEmpty) {
      editor.current?.focus();
      return;
    }
    setPicked(null);
    recheck();
  }

  function replaceCode(load) {
    setPicked(null);
    load();
  }

  const reportError = useCallback(
    (message) => onToast({ text: t(`errors.${message}`), isError: true }),
    [onToast, t]
  );

  async function saveNamed(name) {
    try {
      await save(name);
      onToast({ text: name ? t('editor.savedAs', { name }) : t('editor.saved') });
    } catch (error) {
      onToast({ text: t(`errors.${error.message}`), isError: true });
    }
  }

  function applyFix(result) {
    if (!result.fix?.edits?.length) return;
    setPicked(null);
    editor.current?.applyEdits(result.fix.edits);
    onToast({ text: t('diagnosis.fixApplied') });
  }

  function openLesson(diagnosis) {
    if (diagnosis?.topic) location.hash = `#/lessons/${diagnosis.topic}`;
  }

  function pickFromEditor(index) {
    const item = items[index];
    if (item) setPicked(item.id);
  }

  return (
    <main className="workbench">
      <div className="editor-column">
        <section className="card board" aria-label={t('csharpCode')}>
          <Toolbar
            isSaved={isSaved}
            isEmpty={isEmpty}
            checking={analysis.checking && !isEmpty}
            onAnalyze={analyzeNow}
            onSave={() => !isEmpty && !isSaved && setNaming(true)}
            examples={
              <ExamplesMenu
                align="right"
                onOpen={(example) => replaceCode(() => open(example))}
                onError={reportError}
              />
            }
          />
          <CodeEditor
            ref={editor}
            value={code}
            onChange={edit}
            label={t('csharpCode')}
            hint={t('editor.hint')}
            marks={marks}
            onPick={pickFromEditor}
            onRun={analyzeNow}
            onSave={() => !isEmpty && !isSaved && setNaming(true)}
            onCursor={setCursor}
          />
        </section>
        <StatusBar
          cursor={cursor}
          checking={analysis.checking && !isEmpty}
          connection={backendStatus}
        />
      </div>
      <DiagnosisPanel
        state={state}
        items={items}
        current={current}
        error={analysis.error}
        checking={analysis.checking && !isEmpty}
        onSelect={pick}
        onApplyFix={applyFix}
        onOpenLesson={openLesson}
        onEvidence={draft.addEvidence}
        onRetry={retry}
      />
      {isNaming && (
        <NameDialog
          title={t('naming.save')}
          name={draft.savedName}
          onSubmit={saveNamed}
          onClose={() => setNaming(false)}
        />
      )}
    </main>
  );
}
