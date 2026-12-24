import { Fragment } from 'react';
import { Link } from 'react-router-dom';

// Tiny, safe formatter for text the owner types in the admin (no HTML is ever injected):
//   **bold**  *italic*  [text](/page or https://…)  "- " bullets  "1. " numbered  blank line = paragraph
function inline(str, key = 'i') {
  const out = [];
  const rx = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let m;
  let n = 0;
  while ((m = rx.exec(str))) {
    if (m.index > last) out.push(str.slice(last, m.index));
    const k = `${key}-${n++}`;
    if (m[2]) out.push(<strong key={k}>{m[2]}</strong>);
    else if (m[3]) out.push(<em key={k}>{m[3]}</em>);
    else if (m[4]) {
      const href = m[5];
      if (/^\//.test(href)) out.push(<Link key={k} to={href}>{m[4]}</Link>);
      else if (/^(https?:|mailto:|tel:)/i.test(href)) out.push(<a key={k} href={href} target={/^https?:/.test(href) ? '_blank' : undefined} rel="noreferrer">{m[4]}</a>);
      else out.push(m[4]);
    }
    last = m.index + m[0].length;
  }
  if (last < str.length) out.push(str.slice(last));
  return out;
}

export function Inline({ text = '' }) {
  return <>{inline(String(text))}</>;
}

export default function Rich({ text = '', className }) {
  const blocks = String(text).replace(/\r\n/g, '\n').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        if (lines.every((l) => /^\s*[-•]\s+/.test(l))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-•]\s+/, ''), `${i}-${j}`)}</li>)}</ul>;
        if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) return <ol key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*\d+[.)]\s+/, ''), `${i}-${j}`)}</li>)}</ol>;
        return <p key={i}>{lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l, `${i}-${j}`)}</Fragment>)}</p>;
      })}
    </div>
  );
}

/** Plain-text version (for meta descriptions & FAQ schema). */
export const plain = (s = '') => String(s).replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^\s*([-•]|\d+[.)])\s+/gm, '').replace(/\s+/g, ' ').trim();
