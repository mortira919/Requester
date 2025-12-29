import { useState } from 'react'
import { Copy, Check, Code } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { generateCode, CODE_LANGUAGES, type CodeLanguage } from '@/utils/codeGenerator'
import type { HttpRequest } from '@/types'

interface CodeSnippetDialogProps {
  request: HttpRequest
}

export function CodeSnippetDialog({ request }: CodeSnippetDialogProps) {
  const [selectedLanguage, setSelectedLanguage] = useState<CodeLanguage>('javascript-fetch')
  const [copied, setCopied] = useState(false)

  const generatedCode = generateCode({ request, language: selectedLanguage })

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(generatedCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Code className="h-4 w-4 mr-2" />
          Code
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Code Snippet</DialogTitle>
        </DialogHeader>

        {/* Language selector */}
        <div className="flex flex-wrap gap-2 border-b border-border pb-4">
          {CODE_LANGUAGES.map((lang) => (
            <Button
              key={lang.id}
              variant={selectedLanguage === lang.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedLanguage(lang.id)}
              className="text-xs"
            >
              {lang.name}
            </Button>
          ))}
        </div>

        {/* Generated code */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground">
              {CODE_LANGUAGES.find((l) => l.id === selectedLanguage)?.name}
            </span>
            <Button variant="ghost" size="sm" onClick={copyToClipboard}>
              {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          </div>
          <div className="flex-1 overflow-auto bg-muted rounded-lg p-4">
            <pre className="font-mono text-sm whitespace-pre-wrap">{generatedCode}</pre>
          </div>
        </div>

        {/* Tips */}
        <div className="text-xs text-muted-foreground bg-muted/50 rounded p-3 mt-2">
          {selectedLanguage === 'javascript-axios' && (
            <p>Install axios: <code className="bg-muted px-1 rounded">npm install axios</code></p>
          )}
          {selectedLanguage === 'python-requests' && (
            <p>Install requests: <code className="bg-muted px-1 rounded">pip install requests</code></p>
          )}
          {selectedLanguage === 'rust' && (
            <p>Add to Cargo.toml: <code className="bg-muted px-1 rounded">reqwest = {"{ features = [\"json\"] }"}</code> and <code className="bg-muted px-1 rounded">tokio = {"{ features = [\"full\"] }"}</code></p>
          )}
          {selectedLanguage === 'go' && (
            <p>This snippet uses the standard library. No additional dependencies needed.</p>
          )}
          {selectedLanguage === 'curl' && (
            <p>Run this command in your terminal.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
