import { useState } from 'react'
import { Settings, Plus, Trash2, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'

export function EnvironmentSelector() {
  const {
    environments,
    activeEnvironmentId,
    setActiveEnvironment,
    createEnvironment,
    updateEnvironmentVariable,
  } = useStore()

  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingEnvId, setEditingEnvId] = useState<string | null>(null)

  const activeEnv = environments.find((e) => e.id === activeEnvironmentId)
  const editingEnv = environments.find((e) => e.id === editingEnvId)

  const handleCreateEnvironment = () => {
    const name = prompt('Environment name:')
    if (name) {
      createEnvironment(name)
    }
  }

  const handleAddVariable = () => {
    if (!editingEnvId) return
    const id = Math.random().toString(36).substring(7)
    updateEnvironmentVariable(editingEnvId, {
      id,
      key: '',
      value: '',
      enabled: true,
    })
  }

  const handleEditEnvironment = (envId: string) => {
    setEditingEnvId(envId)
    setIsDialogOpen(true)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2 text-xs h-8">
            <Settings className="h-3 w-3" />
            {activeEnv ? activeEnv.name : 'No Environment'}
            <ChevronDown className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem
            onClick={() => setActiveEnvironment(null)}
            className={cn(!activeEnvironmentId && 'bg-accent')}
          >
            No Environment
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {environments.map((env) => (
            <DropdownMenuItem
              key={env.id}
              className={cn(
                'flex justify-between',
                activeEnvironmentId === env.id && 'bg-accent'
              )}
              onClick={() => setActiveEnvironment(env.id)}
            >
              <span>{env.name}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5"
                onClick={(e) => {
                  e.stopPropagation()
                  handleEditEnvironment(env.id)
                }}
              >
                <Settings className="h-3 w-3" />
              </Button>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleCreateEnvironment}>
            <Plus className="h-3 w-3 mr-2" />
            New Environment
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Edit Environment: {editingEnv?.name}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <div className="w-6" />
              <div className="flex-1">Variable</div>
              <div className="flex-1">Value</div>
              <div className="w-8" />
            </div>

            {editingEnv?.variables.map((variable) => (
              <div key={variable.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={variable.enabled}
                  onChange={(e) =>
                    updateEnvironmentVariable(editingEnvId!, {
                      ...variable,
                      enabled: e.target.checked,
                    })
                  }
                  className="rounded border-muted-foreground/30 w-4 h-4"
                />
                <Input
                  placeholder="Variable name"
                  value={variable.key}
                  onChange={(e) =>
                    updateEnvironmentVariable(editingEnvId!, {
                      ...variable,
                      key: e.target.value,
                    })
                  }
                  className="flex-1 h-8 text-sm"
                />
                <Input
                  placeholder="Value"
                  value={variable.value}
                  onChange={(e) =>
                    updateEnvironmentVariable(editingEnvId!, {
                      ...variable,
                      value: e.target.value,
                    })
                  }
                  className="flex-1 h-8 text-sm"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 hover:text-destructive"
                  onClick={() => {
                    useStore.setState((state) => ({
                      environments: state.environments.map((e) =>
                        e.id === editingEnvId
                          ? {
                              ...e,
                              variables: e.variables.filter(
                                (v) => v.id !== variable.id
                              ),
                            }
                          : e
                      ),
                    }))
                  }}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}

            <Button
              variant="outline"
              size="sm"
              onClick={handleAddVariable}
              className="w-full"
            >
              <Plus className="h-3 w-3 mr-1" />
              Add Variable
            </Button>

            <div className="text-xs text-muted-foreground bg-muted/50 rounded p-3 mt-4">
              <p className="font-medium mb-1">Usage:</p>
              <p>Use <code className="bg-muted px-1 rounded">{'{{variableName}}'}</code> in URLs, headers, and body to substitute values.</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
