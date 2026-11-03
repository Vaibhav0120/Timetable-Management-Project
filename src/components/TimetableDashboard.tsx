"use client"

import { useState, useMemo, useCallback } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { useToast } from "@/components/ui/use-toast"
import { useTimetables } from "@/hooks/useTimetables"
import { TimetableCard } from "./Timetable/TimetableCard"
import { ThemeToggle } from "@/components/theme/ThemeToggle"
import { 
  Plus, 
  Calendar, 
  LogOut, 
  Search
} from "lucide-react"
import type { Timetable } from "@/types"

export const TimetableDashboard = () => {
  const { toast } = useToast()
  const router = useRouter()
  
  const [supabase] = useState(createClient)
  const { timetables, isLoading, loadError, createTimetable, updateTimetable, deleteTimetable, fetchTimetables } = useTimetables()
  
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedTimetable, setSelectedTimetable] = useState<Timetable | null>(null)
  const [creating, setCreating] = useState(false)
  const [newTimetableName, setNewTimetableName] = useState("")
  const [renameValue, setRenameValue] = useState("")
  const [searchQuery, setSearchQuery] = useState("")

  const handleLogout = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    } else {
      router.push("/login")
      router.refresh()
    }
  }, [supabase, toast, router])

  const handleCreateTimetable = async () => {
    if (creating) return
    if (!newTimetableName.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a timetable name",
        variant: "destructive",
      })
      return
    }

    setCreating(true)
    try {
      const timetable = await createTimetable(newTimetableName)
      toast({
        title: "Success",
        description: "Timetable created successfully!",
      })
      setIsCreateDialogOpen(false)
      setNewTimetableName("")
      // Navigate to the timetable editor
      router.push(`/timetable/${timetable.id}`)
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create timetable",
        variant: "destructive",
      })
    } finally {
      setCreating(false)
    }
  }

  const handleRenameTimetable = async () => {
    if (!selectedTimetable || !renameValue.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a timetable name",
        variant: "destructive",
      })
      return
    }

    try {
      await updateTimetable(selectedTimetable.id, renameValue)
      toast({
        title: "Success",
        description: "Timetable renamed successfully!",
      })
      setIsRenameDialogOpen(false)
      setSelectedTimetable(null)
      setRenameValue("")
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to rename timetable",
        variant: "destructive",
      })
    }
  }

  const handleDeleteTimetable = async () => {
    if (!selectedTimetable) return

    const timetableIdToDelete = selectedTimetable.id
    
    // Close dialog immediately to prevent blocking
    setIsDeleteDialogOpen(false)
    setSelectedTimetable(null)

    // Show loading toast
    const loadingToast = toast({
      title: "Deleting Timetable",
      description: "Please wait while we delete the timetable and all its data...",
    })

    try {
      await deleteTimetable(timetableIdToDelete)
      
      // Dismiss loading toast
      loadingToast.dismiss()
      
      toast({
        title: "Success",
        description: "Timetable deleted successfully!",
      })
      
      // Refresh the timetables list to ensure UI is updated
      // This will also reset the loading state properly
      await fetchTimetables()
    } catch (error: any) {
      // Dismiss loading toast
      loadingToast.dismiss()
      
      toast({
        title: "Error",
        description: error.message || "Failed to delete timetable",
        variant: "destructive",
      })
      
      // Ensure we refetch even on error to reset state
      await fetchTimetables()
    }
  }

  const openRenameDialog = (timetable: Timetable) => {
    setSelectedTimetable(timetable)
    setRenameValue(timetable.name)
    setIsRenameDialogOpen(true)
  }

  const openDeleteDialog = (timetable: Timetable) => {
    setSelectedTimetable(timetable)
    setIsDeleteDialogOpen(true)
  }

  const filteredTimetables = useMemo(() => {
    if (!searchQuery.trim()) return timetables
    const query = searchQuery.toLowerCase()
    return timetables.filter((timetable) =>
      timetable.name.toLowerCase().includes(query)
    )
  }, [timetables, searchQuery])

  return (
    <div className="min-h-dvh">
      {/* Header */}
      <header className="glass-bar sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="brand-mark size-10">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <div>
                <span className="text-sm font-semibold tracking-tight sm:text-base">Timetable Manager</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Button onClick={handleLogout} variant="outline" className="gap-2 hover:bg-primary/10 hover:text-primary hover:border-primary transition-colors">
                <LogOut className="w-4 h-4" />
                Sign out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="mb-7">
          <h1 className="text-3xl sm:text-4xl">Your timetables</h1>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">Create and manage class schedules in one place.</p>
        </div>
        {/* Actions Bar */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              aria-label="Search timetables"
              placeholder="Search timetables…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-11 border border-border rounded-lg bg-card focus:ring-2 focus:ring-primary transition-colors"
            />
          </div>
          <Button
            onClick={() => setIsCreateDialogOpen(true)}
            disabled={isLoading}
            className="h-11 gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-lg transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-5 h-5" />
            New timetable
          </Button>
        </div>

        {/* Timetables Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              <p className="text-muted-foreground">Loading timetables...</p>
            </div>
          </div>
        ) : loadError ? (
          <div className="glass-panel p-6 text-center">
            <p role="alert" className="mb-4 text-sm text-destructive">{loadError}</p>
            <Button variant="outline" onClick={() => void fetchTimetables()}>Try again</Button>
          </div>
        ) : filteredTimetables.length === 0 ? (
          <div className="glass-panel px-5 py-12 text-center sm:py-16">
            {searchQuery ? (
              <>
                <Calendar className="mx-auto mb-4 size-9 text-primary" />
                <h3 className="text-xl font-semibold text-foreground mb-2">No timetables found</h3>
                <p className="text-muted-foreground mb-6">Try adjusting your search query</p>
                <Button
                  onClick={() => setSearchQuery("")}
                  variant="outline"
                  className="hover:bg-primary/10 hover:text-primary transition-colors"
                >
                  Clear Search
                </Button>
              </>
            ) : (
              <>
                <Calendar className="mx-auto mb-4 size-9 text-primary" />
                <h3 className="text-xl font-semibold text-foreground mb-2">No timetables yet</h3>
                <p className="text-muted-foreground mb-6">Create your first timetable to get started</p>
                <Button
                  onClick={() => setIsCreateDialogOpen(true)}
                  className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-all hover:shadow-md"
                >
                  <Plus className="w-5 h-5" />
                  Create Timetable
                </Button>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTimetables.map((timetable) => (
              <TimetableCard
                key={timetable.id}
                timetable={timetable}
                onRename={() => openRenameDialog(timetable)}
                onDelete={() => openDeleteDialog(timetable)}
              />
            ))}
          </div>
        )}

        {/* Create Dialog */}
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New timetable</DialogTitle>
              <DialogDescription>
                Give your timetable a name to get started
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="e.g. Spring term"
                value={newTimetableName}
                onChange={(e) => setNewTimetableName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleCreateTimetable()
                  }
                }}
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsCreateDialogOpen(false)
                    setNewTimetableName("")
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateTimetable}
                  disabled={creating}
                >
                  {creating ? "Creating…" : "Create"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Rename Dialog */}
        <Dialog open={isRenameDialogOpen} onOpenChange={setIsRenameDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rename Timetable</DialogTitle>
              <DialogDescription>
                Enter a new name for this timetable
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Timetable name"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleRenameTimetable()
                  }
                }}
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsRenameDialogOpen(false)
                    setSelectedTimetable(null)
                    setRenameValue("")
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleRenameTimetable}
                >
                  Save
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Timetable</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete &quot;{selectedTimetable?.name}&quot;? This action cannot be undone and will delete all associated entries.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeleteDialogOpen(false)
                  setSelectedTimetable(null)
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleDeleteTimetable}
                variant="destructive"
              >
                Delete
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  )
}
