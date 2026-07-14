import React from 'react';
import { Play, Square, Terminal, Code, Cpu } from 'lucide-react';
import { CodeLanguage, CodeSnippet } from '../types';
import { CODE_SNIPPETS_DATA } from '../constants';

interface CodePlaygroundProps {
  language: CodeLanguage;
  setLanguage: (lang: CodeLanguage) => void;
  listType: string;
  operation: string; // e.g., 'insertHead', 'reverse'
  highlightedLine: number;
}

export const CodePlayground: React.FC<CodePlaygroundProps> = ({
  language,
  setLanguage,
  listType,
  operation,
  highlightedLine,
}) => {
  // Safe accessor for code snippets
  const getSnippets = (): CodeSnippet[] => {
    const langTemplates = CODE_SNIPPETS_DATA[language];
    if (!langTemplates) return [{ line: '// Code template loading...', indent: 0 }];

    const listTemplates = langTemplates[listType];
    if (!listTemplates) return [{ line: `// No templates for ${listType}`, indent: 0 }];

    const template = listTemplates[operation];
    if (!template) {
      // Fallback if operation is not standard
      return [{ line: `// Operation: ${operation} - Simulation Running...`, indent: 0 }];
    }

    return template;
  };

  const snippets = getSnippets();

  const getLanguageLabel = (lang: CodeLanguage) => {
    switch (lang) {
      case 'cpp': return 'C++';
      case 'java': return 'Java';
      case 'python': return 'Python';
      case 'javascript': return 'JavaScript';
    }
  };

  return (
    <div className="flex flex-col bg-[#0D1117] border border-[#1F2937] shadow-none overflow-hidden h-full min-h-[400px] rounded-none" id="code-playground-container">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-black/40 border-b border-[#1F2937]" id="code-playground-header">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 bg-rose-500/80 block"></span>
            <span className="w-2.5 h-2.5 bg-amber-500/80 block"></span>
            <span className="w-2.5 h-2.5 bg-emerald-500/80 block"></span>
          </div>
          <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5 ml-2 font-mono uppercase tracking-widest">
            <Code className="w-3.5 h-3.5 text-emerald-400" />
            COMPILER_OUTPUT
          </span>
        </div>

        {/* Language selector */}
        <div className="flex items-center gap-2" id="lang-selector-group">
          <label className="text-[9px] text-slate-500 uppercase tracking-widest font-mono font-semibold">LANG:</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as CodeLanguage)}
            className="bg-[#161B22] text-slate-300 border border-slate-800 rounded-none px-2 py-0.5 text-[10px] focus:outline-none focus:border-emerald-500 cursor-pointer font-mono font-medium"
            id="language-select"
          >
            {(['cpp', 'java', 'python', 'javascript'] as CodeLanguage[]).map((lang) => (
              <option key={lang} value={lang}>
                {getLanguageLabel(lang)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Editor stage */}
      <div className="flex-1 p-3 font-mono text-xs overflow-y-auto bg-black/20 leading-relaxed text-slate-300" id="code-editor-stage">
        {snippets.map((snippet, idx) => {
          const isHighlighted = idx === highlightedLine;
          return (
            <div
              key={idx}
              className={`flex items-start py-0.5 px-2 rounded-none -mx-2 transition-all duration-150 ${
                isHighlighted
                  ? 'bg-emerald-500/15 text-emerald-400 border-l-2 border-emerald-500 pl-1 font-semibold'
                  : 'border-l-2 border-transparent'
              }`}
              id={`code-line-${idx}`}
            >
              {/* Line number */}
              <span className="text-[10px] text-slate-600 w-6 select-none text-right pr-2">
                {idx + 1}
              </span>
              {/* Line Content */}
              <pre
                className="flex-1 whitespace-pre-wrap"
                style={{ marginLeft: `${snippet.indent * 16}px` }}
              >
                <code>{snippet.line}</code>
              </pre>
            </div>
          );
        })}
      </div>

      {/* Terminal Footer */}
      <div className="bg-black/50 border-t border-slate-800 p-3" id="terminal-pane">
        <div className="flex items-center gap-1.5 text-slate-500 text-[9px] font-bold uppercase tracking-widest font-mono mb-1.5">
          <Terminal className="w-3.5 h-3.5 text-emerald-500" />
          EXECUTION_LOG // MEMORY_MONITOR
        </div>
        <div className="font-mono text-[10px] text-slate-400 leading-normal" id="compiler-status-out">
          {highlightedLine >= 0 ? (
            <div className="text-emerald-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              TRACE: PC_line {highlightedLine + 1} is currently active...
            </div>
          ) : (
            <div className="text-slate-600 font-mono">
              COMPILER_IDLE: Select operation to trigger debug session
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
