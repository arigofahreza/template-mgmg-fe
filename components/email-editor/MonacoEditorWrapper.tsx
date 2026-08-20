'use client'

import { useRef, useCallback } from 'react'
import dynamic from 'next/dynamic'
import type { editor } from 'monaco-editor'
import { Button } from '@/components/ui/button'
import { Copy, RotateCcw, Code2 } from 'lucide-react'
import { toast } from 'sonner'
import { EditorSkeleton } from '@/components/ui/LoadingState'

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => <EditorSkeleton />,
})

const DEFAULT_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Email Template</title>
</head>
<body style="margin:0;padding:0;font-family:Inter,sans-serif;background:#f9f9f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
    <tr><td>
      <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;padding:40px;">
        <tr><td>
          <h1 style="color:#18181b;font-size:28px;font-weight:700;margin:0 0 16px;">Hello {{name}}</h1>
          <p style="color:#52525b;font-size:16px;line-height:1.7;margin:0 0 24px;">Welcome to <strong>{{company}}</strong>.</p>
          <a href="{{cta_link}}" style="display:inline-block;background:#8b5cf6;color:#fff;padding:14px 28px;border-radius:6px;text-decoration:none;font-weight:600;">Get Started</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

interface MonacoEditorWrapperProps {
  value: string
  onChange: (value: string) => void
  theme?: 'vs-dark' | 'light'
  onInsertAtCursor?: (text: string) => void
  editorRef?: React.MutableRefObject<editor.IStandaloneCodeEditor | null>
}

export function MonacoEditorWrapper({ value, onChange, theme = 'light', editorRef, onInsertAtCursor }: MonacoEditorWrapperProps) {
  const internalRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const ref = editorRef ?? internalRef

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(value)
    toast.success('HTML copied to clipboard')
  }, [value])

  const handleReset = useCallback(() => {
    onChange(DEFAULT_HTML)
    toast.info('Editor reset to default template')
  }, [onChange])

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-border bg-muted/30 flex-shrink-0">
        <Code2 className="h-3.5 w-3.5 text-muted-foreground mr-1" />
        <span className="text-xs text-muted-foreground font-medium">HTML Editor</span>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="sm" className="h-6 text-xs gap-1.5" onClick={handleCopy}>
            <Copy className="h-3 w-3" /> Copy
          </Button>
          <Button variant="ghost" size="sm" className="h-6 text-xs gap-1.5" onClick={handleReset}>
            <RotateCcw className="h-3 w-3" /> Reset
          </Button>
        </div>
      </div>

      {/* Monaco */}
      <div className="flex-1 min-h-0">
        <MonacoEditor
          height="100%"
          language="html"
          value={value}
          theme={theme === 'vs-dark' ? 'vs-dark' : 'vs'}
          onChange={(v) => onChange(v ?? '')}
          onMount={(editor) => { ref.current = editor }}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: 'JetBrains Mono, monospace',
            lineHeight: 20,
            wordWrap: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            renderLineHighlight: 'gutter',
            scrollbar: { verticalScrollbarSize: 4, horizontalScrollbarSize: 4 },
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>
    </div>
  )
}

export { DEFAULT_HTML }
