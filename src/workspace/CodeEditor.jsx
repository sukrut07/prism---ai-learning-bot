import React, { useEffect, useRef } from 'react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api.js';
import 'monaco-editor/esm/vs/basic-languages/python/python.contribution.js';
import 'monaco-editor/esm/vs/basic-languages/cpp/cpp.contribution.js';
import 'monaco-editor/esm/vs/basic-languages/java/java.contribution.js';
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js';
import Worker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
self.MonacoEnvironment = { getWorker: () => new Worker() };
export default function CodeEditor({ value, onChange, language, original }) {
  const host = useRef(null),
    editor = useRef(null);
  useEffect(() => {
    const model = monaco.editor.createModel(value, 'plaintext');
    if (original !== undefined) {
      const lang = language === 'C++' ? 'cpp' : language.toLowerCase();
      const reference = monaco.editor.createModel(original, lang);
      monaco.editor.setModelLanguage(model, lang);
      const diff = monaco.editor.createDiffEditor(host.current, {
        automaticLayout: true,
        readOnly: true,
        renderSideBySide: false,
      });
      diff.setModel({ original: reference, modified: model });
      return () => {
        diff.dispose();
        model.dispose();
        reference.dispose();
      };
    }
    editor.current = monaco.editor.create(host.current, {
      model,
      automaticLayout: true,
      minimap: { enabled: false },
      ariaLabel: 'Source code editor',
      scrollBeyondLastLine: false,
    });
    const listener = model.onDidChangeContent(() => onChange(model.getValue()));
    return () => {
      listener.dispose();
      editor.current.dispose();
      model.dispose();
    };
  }, []);
  useEffect(() => {
    if (original === undefined)
      monaco.editor.setModelLanguage(
        editor.current.getModel(),
        { 'C++': 'cpp', C: 'cpp' }[language] ?? language.toLowerCase(),
      );
  }, [language]);
  return <div ref={host} style={{ height: 260, border: '1px solid' }} />;
}
