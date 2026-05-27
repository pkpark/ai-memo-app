'use client'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface MarkdownPreviewProps {
  content: string
  className?: string
}

export default function MarkdownPreview({
  content,
  className,
}: MarkdownPreviewProps) {
  if (!content.trim()) {
    return (
      <p className="text-gray-400 text-sm italic">
        미리보기가 여기에 표시됩니다
      </p>
    )
  }

  return (
    <div className={`prose prose-sm max-w-none ${className ?? ''}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  )
}
