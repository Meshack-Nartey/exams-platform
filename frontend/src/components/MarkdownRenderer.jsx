import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export default function MarkdownRenderer({ content, className = '' }) {
  return (
    <div className={`prose prose-sm max-w-none ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ inline, className, children, ...props }) {
            return inline ? (
              <code className="bg-gray-100 px-1 rounded text-sm font-mono" {...props}>{children}</code>
            ) : (
              <pre className="bg-gray-900 text-gray-100 p-3 rounded-lg overflow-x-auto text-sm">
                <code className={className} {...props}>{children}</code>
              </pre>
            )
          },
          pre({ children }) {
            return <>{children}</>
          }
        }}
      >
        {content || ''}
      </ReactMarkdown>
    </div>
  )
}
