import { useState } from 'react'
import { Copy, Check, Code, Terminal, FileCode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { generateTest, type TestFramework } from '@/utils/testGenerator'
import type { HttpRequest, HttpResponse } from '@/types'

interface TestGeneratorDialogProps {
  request: HttpRequest
  response: HttpResponse
}

const frameworks: { id: TestFramework; name: string; icon: React.ReactNode }[] = [
  { id: 'jest', name: 'Jest', icon: <FileCode className="h-4 w-4" /> },
  { id: 'pytest', name: 'Pytest', icon: <Code className="h-4 w-4" /> },
  { id: 'curl', name: 'cURL', icon: <Terminal className="h-4 w-4" /> },
]

export function TestGeneratorDialog({ request, response }: TestGeneratorDialogProps) {
  const [selectedFramework, setSelectedFramework] = useState<TestFramework>('jest')
  const [copied, setCopied] = useState(false)

  const generatedCode = generateTest({ request, response, framework: selectedFramework })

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
          Generate Test
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Generate Test Code</DialogTitle>
        </DialogHeader>

        {/* Framework selector */}
        <div className="flex gap-2 border-b border-border pb-4">
          {frameworks.map((fw) => (
            <Button
              key={fw.id}
              variant={selectedFramework === fw.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedFramework(fw.id)}
              className="gap-2"
            >
              {fw.icon}
              {fw.name}
            </Button>
          ))}
        </div>

        {/* Generated code */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground">
              {selectedFramework === 'curl' ? 'Command' : 'Test Code'}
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
          {selectedFramework === 'jest' && (
            <p>This test uses native fetch. Install with: <code className="bg-muted px-1 rounded">npm install --save-dev jest</code></p>
          )}
          {selectedFramework === 'pytest' && (
            <p>Install requests library: <code className="bg-muted px-1 rounded">pip install requests pytest</code></p>
          )}
          {selectedFramework === 'curl' && (
            <p>Run this command in your terminal to replay the request.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
