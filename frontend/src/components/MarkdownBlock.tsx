import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { SourceItem } from '../types';

interface MarkdownBlockProps {
  content: string;
  sources?: SourceItem[];
  onCiteClick?: (sourceId: string) => void;
  className?: string;
}

/**
 * Replaces [S1], [S2] inline markers with internal citation links pointing to
 * verified retrieved sources so react-markdown renders interactive pills.
 */
function preprocessCitations(text: string, sources: SourceItem[]): string {
  const validIds = new Set(sources.map((s) => s.id));
  return text.replace(/\[S(\d+)\]/g, (full, num: string) => {
    const id = `S${num}`;
    if (!validIds.has(id)) return full;
    return `[${num}](#cite-${id})`;
  });
}

export function MarkdownBlock({
  content,
  sources = [],
  onCiteClick,
  className = '',
}: MarkdownBlockProps) {
  const processed = React.useMemo(
    () => preprocessCitations(content, sources),
    [content, sources],
  );

  const sourceMap = React.useMemo(() => {
    const map = new Map<string, SourceItem>();
    for (const s of sources) map.set(s.id, s);
    return map;
  }, [sources]);

  return (
    <div className={`rm-prose ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children, ...props }) => {
            if (href && href.startsWith('#cite-')) {
              const sourceId = href.replace('#cite-', '');
              const src = sourceMap.get(sourceId);
              return (
                <button
                  type="button"
                  onClick={() => onCiteClick?.(sourceId)}
                  title={src ? `${src.title} (${src.domain || src.url})` : sourceId}
                  className="mx-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded border border-tealaccent-500/40 bg-tealaccent-500/15 px-1 font-mono text-[10px] font-semibold text-tealaccent-300 align-super transition-colors hover:border-tealaccent-400 hover:bg-tealaccent-500/25"
                >
                  {children}
                </button>
              );
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                {...props}
              >
                {children}
              </a>
            );
          },
        }}
      >
        {processed}
      </ReactMarkdown>
    </div>
  );
}
