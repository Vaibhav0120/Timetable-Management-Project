"use client"

import { useState, useCallback, useEffect, useMemo, useSyncExternalStore } from "react"
import Link from "next/link"
import { ArrowLeft, Settings } from "lucide-react"
import { ThemeToggle } from "@/components/theme/ThemeToggle"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useToast } from "@/components/ui/use-toast"
import { ClassSectionSelector } from "./ClassSection/ClassSectionSelector"
import { ClassSectionManager } from "./ClassSection/ClassSectionManager"
import { TeacherSubjectManager } from "./TeacherSubject/TeacherSubjectManager"
import { TimeSlotManager } from "./TimeSlot/TimeSlotManager"
import { TimeSlotEditor } from "./TimeSlot/TimeSlotEditor"
import { TimetableGrid } from "./Timetable/TimetableGrid"
import { TimetableSettingsDialog } from "./Timetable/TimetableSettingsDialog"
import { TeacherConflictDialog } from "./Timetable/TeacherConflictDialog"
import { useClasses } from "../hooks/useClasses"
import { useTeachers } from "../hooks/useTeachers"
import { useSubjects } from "../hooks/useSubjects"
import { useTimeSlots } from "../hooks/useTimeSlots"
import { useTimetable } from "../hooks/useTimetable"
import { useTimetableSettings } from "../hooks/useTimetableSettings"
import type { TimeTableEntry, TimeSlot } from "../types"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DAYS } from "@/constants"

interface TimetableManagementProps {
  timetableId: string
  name: string
  userId: string
}

interface PendingTeacherAssignment {
  newTeacherId: string
  conflictInfo: {
    has_conflict: boolean
    conflict_class_id: string
    conflict_section_id: string
  }
}

const subscribeToSelection = () => () => {}

export const TimetableManagement = ({ timetableId, name, userId }: TimetableManagementProps) => {
  const { toast } = useToast()
  const storageKey = `timetable:selection:${userId}:${timetableId}`
  const [selection, setSelection] = useState<string | null>(null)
  const savedSelection = useSyncExternalStore(subscribeToSelection, () => {
    try { return localStorage.getItem(storageKey) } catch { return null }
  }, () => null)
  const [isManagingClasses, setIsManagingClasses] = useState(false)
  const [selectedCell, setSelectedCell] = useState<TimeTableEntry | null>(null)
  const [editingTimeSlot, setEditingTimeSlot] = useState<TimeSlot | null>(null)
  const [isManagingTimeSlots, setIsManagingTimeSlots] = useState(false)
  const [isManagingTeachersSubjects, setIsManagingTeachersSubjects] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isConflictDialogOpen, setIsConflictDialogOpen] = useState(false)
  const [pendingAssignment, setPendingAssignment] = useState<PendingTeacherAssignment | null>(null)
  const [isAssignmentLoading, setIsAssignmentLoading] = useState(false)
  
  // Use timetable settings hook instead of localStorage
  const {
    enabledDays,
    maxLunchSlots,
    lunchSlotIds,
    updateEnabledDays,
    updateMaxLunchSlots,
    toggleLunchSlot,
  } = useTimetableSettings(timetableId)
  
  const toggleDay = useCallback(
    (dayId: number) => {
      const newEnabledDays = enabledDays.includes(dayId)
        ? enabledDays.filter((id) => id !== dayId)
        : [...enabledDays, dayId].sort()
      updateEnabledDays(newEnabledDays)
    },
    [enabledDays, updateEnabledDays],
  )
  
  const filteredDays = useMemo(() => DAYS.filter((day) => enabledDays.includes(day.id)), [enabledDays])

  const { classes, addClass, updateClass, deleteClass, addSection, updateSection, deleteSection } = useClasses()
  const [classId, sectionId] = (selection ?? savedSelection ?? "").split("/")
  const currentClass = classes.find((item) => item.id === classId) ?? classes[0]
  const selectedClass = currentClass?.id ?? null
  const selectedSection = (currentClass?.sections.find((item) => item.id === sectionId) ?? currentClass?.sections[0])?.id ?? null
  const { teachers, addTeacher, updateTeacher, deleteTeacher } = useTeachers()
  const { subjects, addSubject, updateSubject, deleteSubject } = useSubjects()
  const { timeSlots, addTimeSlot, updateTimeSlot, deleteTimeSlot } = useTimeSlots()
  const {
    timeTable,
    isLoading,
    error: scheduleError,
    fetchTimetable,
    updateTeacherInTimeTable,
    clearTimeTable,
    checkTeacherConflict,
  } = useTimetable(timetableId)

  useEffect(() => {
    if (selectedClass && selectedSection) {
      try { localStorage.setItem(storageKey, selectedClass + "/" + selectedSection) } catch { /* Storage may be disabled. */ }
      void fetchTimetable(selectedClass, selectedSection)
    }
  }, [selectedClass, selectedSection, fetchTimetable, storageKey])

  function selectSection(classId: string, sectionId = "") {
    const value = `${classId}/${sectionId}`
    if (classId === selectedClass && sectionId === selectedSection) return
    clearTimeTable()
    setSelectedCell(null)
    setSelection(value)
  }

  const handleCellClick = useCallback((entry: TimeTableEntry) => {
    setSelectedCell(entry)
  }, [])

  const handleTeacherChange = useCallback(
    async (newTeacherId: string) => {
      if (!isAssignmentLoading && selectedCell && selectedClass && selectedSection) {
        const teacher = teachers.find((t) => t.id === newTeacherId)
        if (!teacher) {
          console.error("Teacher not found")
          return
        }

        setIsAssignmentLoading(true)
        try {
          const conflictInfo = await checkTeacherConflict(
            newTeacherId,
            selectedCell.class_id,
            selectedCell.section_id,
            selectedCell.time_slot_id,
            selectedCell.day_id,
          )

          if (conflictInfo && conflictInfo.has_conflict && conflictInfo.conflict_class_id && conflictInfo.conflict_section_id) {
            // Show dialog with conflict options
            setPendingAssignment({
              newTeacherId,
              conflictInfo: {
                has_conflict: true,
                conflict_class_id: conflictInfo.conflict_class_id,
                conflict_section_id: conflictInfo.conflict_section_id,
              },
            })
            setIsConflictDialogOpen(true)
            return
          }

          await updateTeacherInTimeTable(
            newTeacherId,
            teacher.subject_id,
            selectedCell.class_id,
            selectedCell.section_id,
            selectedCell.time_slot_id,
            selectedCell.day_id,
          )
          setSelectedCell(null)
          toast({
            title: "Teacher Updated",
            description: "The teacher has been successfully assigned to this time slot.",
          })
        } catch (error) {
          console.error("Error updating teacher:", error)
          toast({
            title: "Error",
            description: "An error occurred while updating the teacher.",
            variant: "destructive",
          })
        } finally {
          setIsAssignmentLoading(false)
        }
      }
    },
    [
      selectedCell,
      isAssignmentLoading,
      selectedClass,
      selectedSection,
      teachers,
      updateTeacherInTimeTable,
      checkTeacherConflict,
      toast,
    ],
  )

  // Handle moving teacher from old class to new class
  const handleReplaceTeacher = useCallback(
    async () => {
      if (!selectedCell || !pendingAssignment) return

      const teacher = teachers.find((t) => t.id === pendingAssignment.newTeacherId)
      if (!teacher) return

      setIsAssignmentLoading(true)
      try {
        await updateTeacherInTimeTable(
          pendingAssignment.newTeacherId,
          teacher.subject_id,
          selectedCell.class_id,
          selectedCell.section_id,
          selectedCell.time_slot_id,
          selectedCell.day_id,
          { classId: pendingAssignment.conflictInfo.conflict_class_id, sectionId: pendingAssignment.conflictInfo.conflict_section_id },
        )

        setIsConflictDialogOpen(false)
        setPendingAssignment(null)
        setSelectedCell(null)
        toast({
          title: "Teacher Moved",
          description: `${teacher.name} has been moved to ${classes.find((c) => c.id === selectedCell.class_id)?.name}.`,
        })
      } catch (error) {
        console.error("Error replacing teacher:", error)
        toast({
          title: "Error",
          description: "Failed to move teacher to new class.",
          variant: "destructive",
        })
      } finally {
        setIsAssignmentLoading(false)
      }
    },
    [selectedCell, pendingAssignment, teachers, updateTeacherInTimeTable, classes, toast],
  )

  // Handle assigning teacher to both classes
  const handleAssignBoth = useCallback(
    async () => {
      if (!selectedCell || !pendingAssignment) return

      const teacher = teachers.find((t) => t.id === pendingAssignment.newTeacherId)
      if (!teacher) return

      setIsAssignmentLoading(true)
      try {
        // Allow the assignment to the new class (teacher will be in both classes at this time)
        await updateTeacherInTimeTable(
          pendingAssignment.newTeacherId,
          teacher.subject_id,
          selectedCell.class_id,
          selectedCell.section_id,
          selectedCell.time_slot_id,
          selectedCell.day_id,
        )

        setIsConflictDialogOpen(false)
        setPendingAssignment(null)
        setSelectedCell(null)
        toast({
          title: "Teacher Assigned",
          description: `${teacher.name} is now assigned to both classes at this time slot.`,
        })
      } catch (error) {
        console.error("Error assigning teacher to both classes:", error)
        toast({
          title: "Error",
          description: "Failed to assign teacher to the new class.",
          variant: "destructive",
        })
      } finally {
        setIsAssignmentLoading(false)
      }
    },
    [selectedCell, pendingAssignment, teachers, updateTeacherInTimeTable, toast],
  )

  const handleCancelConflict = useCallback(() => {
    setIsConflictDialogOpen(false)
    setPendingAssignment(null)
  }, [])

  return (
    <div className="flex h-dvh min-w-0 flex-col overflow-hidden">
      <header className="glass-bar shrink-0">
        <div className="mx-auto flex h-14 max-w-screen-2xl items-center gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
          <Button asChild variant="ghost">
            <Link href="/" aria-label="Back to timetables"><ArrowLeft /> <span className="hidden sm:inline">Timetables</span></Link>
          </Button>
          <h1 className="min-w-0 flex-1 truncate text-base sm:text-xl">{name}</h1>
          <ThemeToggle />
          <Button variant="ghost" size="icon" aria-label="Timetable settings" onClick={() => setIsSettingsOpen(true)}><Settings /></Button>
        </div>
      </header>
      <main className="mx-auto flex min-h-0 w-full max-w-screen-2xl flex-1 flex-col gap-2 px-3 py-2 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <ClassSectionSelector
            classes={classes}
            selectedClass={selectedClass}
            selectedSection={selectedSection}
            onClassChange={(id) => selectSection(id, classes.find((item) => item.id === id)?.sections[0]?.id)}
            onSectionChange={(id) => { if (selectedClass) selectSection(selectedClass, id) }}
          />
          <Button variant="outline" onClick={() => setIsManagingClasses(true)}>Classes</Button>
          <Button variant="outline" onClick={() => setIsManagingTeachersSubjects(true)}>Teachers &amp; subjects</Button>
          <Button variant="outline" onClick={() => setIsManagingTimeSlots(true)}>Time slots</Button>
        </div>
        {!selectedSection && <p className="glass-panel p-5 text-sm text-muted-foreground">Choose a class and section to see its timetable.</p>}
        {scheduleError && <p role="alert" className="mb-4 text-sm text-destructive">{scheduleError}</p>}
        {selectedClass &&
          selectedSection &&
          (isLoading ? (
            <div role="status" aria-label="Loading timetable" className="flex min-h-0 flex-1 items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <TimetableGrid key={selectedSection}
              timeTable={timeTable.filter((entry) => entry.class_id === selectedClass && entry.section_id === selectedSection)}
              days={filteredDays}
              timeSlots={timeSlots}
              teachers={teachers}
              subjects={subjects}
              classId={selectedClass}
              sectionId={selectedSection}
              timetableId={timetableId}
              lunchSlotIds={lunchSlotIds}
              onCellClick={handleCellClick}
            />
          ))}
      </main>
      <Dialog
        open={!!selectedCell}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedCell(null)
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Assign teacher</DialogTitle>
            <DialogDescription>Select a teacher for this period.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="teacher" className="mb-2 block">
                Select Teacher to Assign
              </Label>
              <p className="text-xs text-muted-foreground mb-3">
                {selectedCell && timeSlots.find((ts) => ts.id === selectedCell.time_slot_id)
                  ? `Time: ${timeSlots.find((ts) => ts.id === selectedCell.time_slot_id)?.start_time}`
                  : ""}
              </p>
              <Select onValueChange={handleTeacherChange} disabled={isAssignmentLoading}>
                <SelectTrigger id="teacher">
                  <SelectValue placeholder={isAssignmentLoading ? "Saving assignment…" : "Select a teacher…"} />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      <div className="flex items-center gap-2">
                        <span>{teacher.name}</span>
                        <span className="text-xs text-muted-foreground">
                          ({subjects.find((s) => s.id === teacher.subject_id)?.name})
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={isManagingClasses} onOpenChange={setIsManagingClasses}>
        <DialogContent className="max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Classes and sections</DialogTitle>
            <DialogDescription>Organize the sections you schedule.</DialogDescription>
          </DialogHeader>
          <div className="min-w-0 flex-grow overflow-y-auto pr-1 sm:pr-3">
            <ClassSectionManager
              classes={classes}
              addClass={addClass}
              updateClass={updateClass}
              deleteClass={deleteClass}
              addSection={addSection}
              updateSection={updateSection}
              deleteSection={deleteSection}
            />
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={isManagingTimeSlots} onOpenChange={setIsManagingTimeSlots}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Time slots</DialogTitle>
            <DialogDescription>Add or edit the periods in your schedule.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <TimeSlotManager
              timeSlots={timeSlots}
              addTimeSlot={addTimeSlot}

              deleteTimeSlot={deleteTimeSlot}
              onEditTimeSlot={(timeSlot) => setEditingTimeSlot(timeSlot)}
            />
          </div>
        </DialogContent>
      </Dialog>
      {editingTimeSlot && (
        <TimeSlotEditor key={editingTimeSlot.id} timeSlot={editingTimeSlot} onUpdate={updateTimeSlot} onClose={() => setEditingTimeSlot(null)} />
      )}

      <TimetableSettingsDialog
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
        enabledDays={enabledDays}
        onToggleDay={toggleDay}
        maxLunchSlots={maxLunchSlots}
        onChangeMaxLunchSlots={(value) => updateMaxLunchSlots(value)}
        lunchSlotIds={lunchSlotIds}
        onToggleLunchSlot={(timeSlotId, nextIsLunch) => toggleLunchSlot(timeSlotId, nextIsLunch)}
        timeSlots={timeSlots}
      />
      <Dialog open={isManagingTeachersSubjects} onOpenChange={setIsManagingTeachersSubjects}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Teachers and subjects</DialogTitle>
            <DialogDescription>Manage teaching staff and their subjects.</DialogDescription>
          </DialogHeader>
          <div className="min-w-0 flex-grow overflow-y-auto pr-1 sm:pr-3">
            <TeacherSubjectManager
              teachers={teachers}
              subjects={subjects}
              addTeacher={addTeacher}
              updateTeacher={updateTeacher}
              deleteTeacher={deleteTeacher}
              addSubject={addSubject}
              updateSubject={updateSubject}
              deleteSubject={deleteSubject}
            />
          </div>
        </DialogContent>
      </Dialog>

      {pendingAssignment && selectedCell && (
        <TeacherConflictDialog
          isOpen={isConflictDialogOpen}
          onClose={handleCancelConflict}
          teacherName={teachers.find((t) => t.id === pendingAssignment.newTeacherId)?.name || "Unknown"}
          conflictClassName={classes.find((c) => c.id === pendingAssignment.conflictInfo.conflict_class_id)?.name || "Unknown"}
          conflictSectionName={
            classes
              .find((c) => c.id === pendingAssignment.conflictInfo.conflict_class_id)
              ?.sections.find((s) => s.id === pendingAssignment.conflictInfo.conflict_section_id)?.name || "Unknown"
          }
          currentClassName={classes.find((c) => c.id === selectedCell.class_id)?.name || "Unknown"}
          currentSectionName={
            classes
              .find((c) => c.id === selectedCell.class_id)
              ?.sections.find((s) => s.id === selectedCell.section_id)?.name || "Unknown"
          }
          timeSlotTime={timeSlots.find((ts) => ts.id === selectedCell.time_slot_id)?.start_time || "Unknown"}
          onReplace={handleReplaceTeacher}
          onAssignBoth={handleAssignBoth}
          isLoading={isAssignmentLoading}
        />
      )}
    </div>
  )
}
