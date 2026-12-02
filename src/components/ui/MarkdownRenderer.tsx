// ==============================================================================
// ELARIS — SAFE & ACCELERATED MARKDOWN RENDERER
// ==============================================================================
// Renders rich Markdown content (headings, bold, italics, bullet/numbered lists,
// tables, blockquotes, links, and syntax-highlighted code blocks with copy support)
// natively into React JSX.
//
// Security Guarantee:
// - Never uses `dangerouslySetInnerHTML`.
// - Raw HTML tags are rendered as plain text strings to prevent XSS.
// - Links are validated against safe protocols (http, https, mailto).
// ==============================================================================

import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

// ------------------------------------------------------------------------------
// 1. INLINE TOKENIZER & RENDERER
// ------------------------------------------------------------------------------
// Parses bold (**text**), italics (*text*), strikethrough (~~text~~),
// inline code (`code`), and safe links ([text](url)).
export function renderInline(text: string): React.ReactNode[] {
  if (!text) return [];

  // Matches inline markdown patterns:
  // 1: `code`
  // 2: **bold** or __bold__
  // 3: *italic* or _italic_
  // 4: ~~strikethrough~~
  // 5: [link text](url)
  const regex =
    /(`[^`]+`)|(\*\*[^*]+\*\*|__[^_]+__)|(\*[^*]+\*|_[^_]+_)|(~~[^~]+~~)|(\[[^\]]+\]\([^)]+\))/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const matchedStr = match[0];
    const key = `inline-${match.index}-${lastIndex}`;

    if (matchedStr.startsWith('`') && matchedStr.endsWith('`')) {
      // Inline code
      const code = matchedStr.slice(1, -1);
      nodes.push(
        <code
          key={key}
          className="font-mono text-[11px] sm:text-xs px-1.5 py-0.5 rounded bg-[#181818] text-[#A3E635] border border-[#292929] select-text"
        >
          {code}
        </code>
      );
    } else if (
      (matchedStr.startsWith('**') && matchedStr.endsWith('**')) ||
      (matchedStr.startsWith('__') && matchedStr.endsWith('__'))
    ) {
      // Bold text
      const inner = matchedStr.slice(2, -2);
      nodes.push(
        <strong key={key} className="font-semibold text-[#F5F5F5]">
          {renderInline(inner)}
        </strong>
      );
    } else if (
      (matchedStr.startsWith('*') && matchedStr.endsWith('*')) ||
      (matchedStr.startsWith('_') && matchedStr.endsWith('_'))
    ) {
      // Italic text
      const inner = matchedStr.slice(1, -1);
      nodes.push(
        <em key={key} className="italic text-[#E5E5E5]">
          {renderInline(inner)}
        </em>
      );
    } else if (matchedStr.startsWith('~~') && matchedStr.endsWith('~~')) {
      // Strikethrough
      const inner = matchedStr.slice(2, -2);
      nodes.push(
        <del key={key} className="line-through text-[#737373]">
          {renderInline(inner)}
        </del>
      );
    } else if (matchedStr.startsWith('[') && matchedStr.includes('](')) {
      // Links [text](url)
      const linkMatch = matchedStr.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const linkText = linkMatch[1];
        const rawUrl = linkMatch[2].trim();
        // Strict protocol safety: block javascript: and data:
        const isSafe = /^https?:\/\/|^mailto:/i.test(rawUrl);
        nodes.push(
          <a
            key={key}
            href={isSafe ? rawUrl : '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#3fb950] hover:text-[#56d364] underline underline-offset-2 transition-colors break-all"
          >
            {renderInline(linkText)}
          </a>
        );
      } else {
        nodes.push(matchedStr);
      }
    } else {
      nodes.push(matchedStr);
    }

    lastIndex = match.index + matchedStr.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

// ------------------------------------------------------------------------------
// 2. SYNTAX HIGHLIGHTING CODE BLOCK
// ------------------------------------------------------------------------------
function highlightCode(code: string): React.ReactNode[] {
  // Tokenizer pattern for keywords, strings, comments, numbers, types, and functions
  const tokenRegex =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|--[^\n]*)|("[^"\\]*(?:\\.[^"\\]*)*"|'[^'\\]*(?:\\.[^'\\]*)*'|`[^`\\]*(?:\\.[^`\\]*)*`)|(\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(\b(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|default|class|interface|type|enum|implements|extends|import|export|from|as|async|await|try|catch|finally|throw|new|typeof|instanceof|void|this|super|def|elif|lambda|yield|pass|with|except|raise|fn|pub|struct|impl|mut|match|trait|where|select|insert|update|delete|join|order|group|by|limit|create|table|alter|drop)\b)|(\b(?:string|number|boolean|any|unknown|never|symbol|bigint|Promise|Array|Record|Map|Set|i32|i64|u32|u64|f32|f64|str|String|Vec|Option|Result|int|float|bool|list|dict|tuple|true|false|null|undefined)\b)|(\b[a-zA-Z_$][a-zA-Z0-9_$]*(?=\s*\())/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(code)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(code.slice(lastIndex, match.index));
    }

    const [full, comment, str, num, keyword, type, fn] = match;
    const key = `token-${match.index}`;

    if (comment) {
      nodes.push(
        <span key={key} className="text-[#737373] italic">
          {comment}
        </span>
      );
    } else if (str) {
      nodes.push(
        <span key={key} className="text-[#a5d6ff]">
          {str}
        </span>
      );
    } else if (num) {
      nodes.push(
        <span key={key} className="text-[#79c0ff]">
          {num}
        </span>
      );
    } else if (keyword) {
      nodes.push(
        <span key={key} className="text-[#ff7b72] font-medium">
          {keyword}
        </span>
      );
    } else if (type) {
      nodes.push(
        <span key={key} className="text-[#7ee787]">
          {type}
        </span>
      );
    } else if (fn) {
      nodes.push(
        <span key={key} className="text-[#d2a8ff]">
          {fn}
        </span>
      );
    } else {
      nodes.push(full);
    }

    lastIndex = match.index + full.length;
  }

  if (lastIndex < code.length) {
    nodes.push(code.slice(lastIndex));
  }

  return nodes;
}

export const CodeBlock: React.FC<{ code: string; language?: string }> = ({
  code,
  language = 'plaintext',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard write fallback
    }
  };

  const cleanLang = (language || 'code').trim().toLowerCase();

  return (
    <div className="my-3 rounded-xl border border-[#292929] bg-[#0d0e0d] overflow-hidden text-xs">
      {/* Code Header Bar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#141614] border-b border-[#292929]">
        <span className="font-mono text-[10px] text-[#A1A1A1] uppercase tracking-wider font-semibold">
          {cleanLang}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-[11px] font-mono text-[#A1A1A1] hover:text-[#F5F5F5] transition-colors py-0.5 px-1.5 rounded hover:bg-[#202420]"
          title="Copy code to clipboard"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[#3fb950]" />
              <span className="text-[#3fb950]">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Code Content */}
      <pre className="p-3.5 overflow-x-auto font-mono text-xs leading-relaxed text-[#E6EDF3] scrollbar-thin select-text">
        <code>{highlightCode(code)}</code>
      </pre>
    </div>
  );
};

// ------------------------------------------------------------------------------
// 3. TABLE PARSER & RENDERER
// ------------------------------------------------------------------------------
function isTableLine(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.length > 2;
}

function parseTableRow(line: string): string[] {
  const trimmed = line.trim();
  const inner = trimmed.slice(1, -1);
  return inner.split('|').map((c) => c.trim());
}

function isTableSeparator(line: string): boolean {
  const cells = parseTableRow(line);
  return (
    cells.length > 0 &&
    cells.every((c) => /^:?-+:?$/.test(c.replace(/\s+/g, '')))
  );
}

// ------------------------------------------------------------------------------
// 4. MAIN BLOCK-LEVEL PARSER
// ------------------------------------------------------------------------------
export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  className,
}) => {
  if (!content) return null;

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const elements: React.ReactNode[] = [];

  let idx = 0;
  let keyCounter = 0;

  while (idx < lines.length) {
    const line = lines[idx];
    const trimmed = line.trim();

    // 1. Fenced Code Block
    if (trimmed.startsWith('```')) {
      const langMatch = trimmed.match(/^```([a-zA-Z0-9_-]*)/);
      const language = langMatch ? langMatch[1] : '';
      const codeLines: string[] = [];
      idx++;

      while (idx < lines.length && !lines[idx].trim().startsWith('```')) {
        codeLines.push(lines[idx]);
        idx++;
      }
      if (idx < lines.length) idx++; // skip closing ```

      const codeString = codeLines.join('\n');
      elements.push(
        <CodeBlock key={`block-${keyCounter++}`} code={codeString} language={language} />
      );
      continue;
    }

    // 2. Headings (H1 - H4)
    if (trimmed.startsWith('#')) {
      const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const text = headingMatch[2];

        if (level === 1) {
          elements.push(
            <h1
              key={`block-${keyCounter++}`}
              className="text-base sm:text-lg font-bold font-display text-[#F5F5F5] mt-3.5 mb-2 border-b border-[#292929]/70 pb-1.5"
            >
              {renderInline(text)}
            </h1>
          );
        } else if (level === 2) {
          elements.push(
            <h2
              key={`block-${keyCounter++}`}
              className="text-sm sm:text-base font-semibold font-display text-[#F5F5F5] mt-3 mb-1.5"
            >
              {renderInline(text)}
            </h2>
          );
        } else if (level === 3) {
          elements.push(
            <h3
              key={`block-${keyCounter++}`}
              className="text-xs sm:text-sm font-semibold font-display text-[#3fb950] mt-2.5 mb-1"
            >
              {renderInline(text)}
            </h3>
          );
        } else {
          elements.push(
            <h4
              key={`block-${keyCounter++}`}
              className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#A1A1A1] mt-2 mb-1"
            >
              {renderInline(text)}
            </h4>
          );
        }
        idx++;
        continue;
      }
    }

    // 3. Horizontal Rule
    if (/^(---|___|\*\*\*)$/.test(trimmed)) {
      elements.push(
        <hr key={`block-${keyCounter++}`} className="border-[#292929] my-3.5" />
      );
      idx++;
      continue;
    }

    // 4. Blockquotes
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (idx < lines.length && lines[idx].trim().startsWith('>')) {
        quoteLines.push(lines[idx].trim().replace(/^>\s?/, ''));
        idx++;
      }
      elements.push(
        <blockquote
          key={`block-${keyCounter++}`}
          className="border-l-2 border-[#238636] bg-[#161916]/50 pl-3 py-1.5 my-2.5 rounded-r text-xs sm:text-sm text-[#A1A1A1] italic leading-relaxed"
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>
      );
      continue;
    }

    // 5. Tables
    if (isTableLine(line) && idx + 1 < lines.length && isTableSeparator(lines[idx + 1])) {
      const headers = parseTableRow(line);
      idx += 2; // Skip header and separator

      const rows: string[][] = [];
      while (idx < lines.length && isTableLine(lines[idx])) {
        rows.push(parseTableRow(lines[idx]));
        idx++;
      }

      elements.push(
        <div
          key={`block-${keyCounter++}`}
          className="overflow-x-auto my-3 rounded-xl border border-[#292929] bg-[#0d0e0d]"
        >
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#292929] bg-[#141614]">
                {headers.map((h, hIdx) => (
                  <th
                    key={hIdx}
                    className="py-2.5 px-3.5 font-mono font-semibold text-[#A1A1A1] uppercase tracking-wider text-[11px]"
                  >
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292929]/50">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#161816]/50 transition-colors">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="py-2.5 px-3.5 text-[#F5F5F5] font-sans">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // 6. Unordered Lists (- , * , • )
    if (/^[-*•]\s+/.test(trimmed)) {
      const listItems: string[] = [];
      while (idx < lines.length && /^[-*•]\s+/.test(lines[idx].trim())) {
        listItems.push(lines[idx].trim().replace(/^[-*•]\s+/, ''));
        idx++;
      }
      elements.push(
        <ul
          key={`block-${keyCounter++}`}
          className="list-disc list-outside ml-5 space-y-1 my-2 text-xs sm:text-sm text-[#F5F5F5] leading-relaxed"
        >
          {listItems.map((item, i) => (
            <li key={i} className="pl-1">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // 7. Ordered Lists (1. , 2. )
    if (/^\d+\.\s+/.test(trimmed)) {
      const listItems: string[] = [];
      while (idx < lines.length && /^\d+\.\s+/.test(lines[idx].trim())) {
        listItems.push(lines[idx].trim().replace(/^\d+\.\s+/, ''));
        idx++;
      }
      elements.push(
        <ol
          key={`block-${keyCounter++}`}
          className="list-decimal list-outside ml-5 space-y-1 my-2 text-xs sm:text-sm text-[#F5F5F5] leading-relaxed"
        >
          {listItems.map((item, i) => (
            <li key={i} className="pl-1">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // 8. Empty lines
    if (!trimmed) {
      idx++;
      continue;
    }

    // 9. Standard Paragraphs
    const paragraphLines: string[] = [];
    while (
      idx < lines.length &&
      lines[idx].trim() &&
      !lines[idx].trim().startsWith('```') &&
      !lines[idx].trim().startsWith('#') &&
      !lines[idx].trim().startsWith('>') &&
      !/^(---|___|\*\*\*)$/.test(lines[idx].trim()) &&
      !isTableLine(lines[idx]) &&
      !/^[-*•]\s+/.test(lines[idx].trim()) &&
      !/^\d+\.\s+/.test(lines[idx].trim())
    ) {
      paragraphLines.push(lines[idx]);
      idx++;
    }

    elements.push(
      <p
        key={`block-${keyCounter++}`}
        className="leading-relaxed mb-2.5 last:mb-0 text-xs sm:text-sm text-[#F5F5F5]"
      >
        {renderInline(paragraphLines.join('\n'))}
      </p>
    );
  }

  return (
    <div className={cn('markdown-body space-y-1 text-left select-text break-words', className)}>
      {elements}
    </div>
  );
};
