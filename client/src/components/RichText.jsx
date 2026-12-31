import { Fragment } from 'react';

function isSafeHref(url) {
  const trimmed = String(url || '').trim();
  return /^(https?:\/\/|mailto:)/i.test(trimmed);
}

function renderInline(text) {
  const tokens = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(<Fragment key={key++}>{text.slice(lastIndex, match.index)}</Fragment>);
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-[#0F172A]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code key={key++} className="px-1.5 py-0.5 rounded bg-slate-100 text-xs font-mono text-[#0F172A]">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeHref(linkMatch[2])) {
        tokens.push(
          <a
            key={key++}
            href={linkMatch[2].trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA] break-words"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        tokens.push(<Fragment key={key++}>{linkMatch ? linkMatch[1] : token}</Fragment>);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(<Fragment key={key++}>{text.slice(lastIndex)}</Fragment>);
  }

  return tokens;
}

export function RichText({ text, asList = false, className = '' }) {
  const rawLines = String(text || '')
    .split('\n')
    .map((line) => line.trimEnd());

  if (rawLines.every((l) => !l.trim())) return null;

  if (asList) {
    const items = rawLines
      .map((l) => l.trim().replace(/^[-•*]\s+/, ''))
      .filter(Boolean);
    return (
      <ul className={`space-y-2 text-sm text-[#334155] list-disc pl-5 leading-relaxed ${className}`}>
        {items.map((item, idx) => (
          <li key={idx}>{renderInline(item)}</li>
        ))}
      </ul>
    );
  }

  const blocks = [];
  let listBuffer = [];
  let key = 0;

  const flushList = () => {
    if (listBuffer.length > 0) {
      blocks.push(
        <ul key={key++} className="space-y-1.5 text-sm text-[#334155] list-disc pl-5 leading-relaxed">
          {listBuffer.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      listBuffer = [];
    }
  };

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushList();
      continue;
    }

    if (/^[-•]\s+/.test(trimmed)) {
      listBuffer.push(trimmed.replace(/^[-•]\s+/, ''));
    } else if (trimmed.startsWith('> ')) {
      flushList();
      blocks.push(
        <blockquote
          key={key++}
          className="border-l-2 border-[#4F46E5] pl-3.5 py-0.5 text-sm text-[#475569] italic"
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>
      );
    } else {
      flushList();
      blocks.push(
        <p key={key++} className="text-sm text-[#334155] leading-relaxed">
          {renderInline(trimmed)}
        </p>
      );
    }
  }
  flushList();

  return <div className={`space-y-3 ${className}`}>{blocks}</div>;
}
