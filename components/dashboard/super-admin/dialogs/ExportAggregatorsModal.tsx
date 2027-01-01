"use client"

import { useEffect, useMemo, useState } from "react"
import { Download, Loader2, CheckSquare, Square, FileSpreadsheet } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import {
  AGGREGATOR_EXPORT_COLUMN_GROUPS,
  ALL_AGGREGATOR_EXPORT_COLUMNS,
} from "@/lib/exporter"

const STORAGE_KEY = "lendgrid:aggregator-export-columns"

const BASIC_PRESET_COLUMNS = [
  "Company ID",
  "Company Name",
  "Contact Name",
  "Email",
  "Phone",
  "Account Status",
  "Aggregator Type",
  "Sourced By",
  "Payout Slab",
  "Applications Submitted",
  "Total Commission Earned (INR)",
  "KYC Status",
  "Join Date",
]

interface ExportAggregatorsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onExport: (selectedColumns: string[]) => Promise<void> | void
  isExporting: boolean
  statusLabel: string
}

export function ExportAggregatorsModal({
  open,
  onOpenChange,
  onExport,
  isExporting,
  statusLabel,
}: ExportAggregatorsModalProps) {
  const [selected, setSelected] = useState<string[]>(ALL_AGGREGATOR_EXPORT_COLUMNS)

  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) return
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) {
        const validSet = new Set(ALL_AGGREGATOR_EXPORT_COLUMNS)
        const restored = parsed.filter((c) => typeof c === "string" && validSet.has(c))
        if (restored.length > 0) setSelected(restored)
      }
    } catch {
      // ignore corrupted saved selection
    }
  }, [])

  const selectedSet = useMemo(() => new Set(selected), [selected])

  const updateSelection = (next: string[]) => {
    setSelected(next)
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore storage errors
      }
    }
  }

  const toggleColumn = (col: string) => {
    if (selectedSet.has(col)) {
      updateSelection(selected.filter((c) => c !== col))
    } else {
      const nextSet = new Set(selected)
      nextSet.add(col)
      updateSelection(ALL_AGGREGATOR_EXPORT_COLUMNS.filter((c) => nextSet.has(c)))
    }
  }

  const toggleGroup = (columns: string[]) => {
    const allSelected = columns.every((c) => selectedSet.has(c))
    const nextSet = new Set(selected)
    if (allSelected) {
      for (const c of columns) nextSet.delete(c)
    } else {
      for (const c of columns) nextSet.add(c)
    }
    updateSelection(ALL_AGGREGATOR_EXPORT_COLUMNS.filter((c) => nextSet.has(c)))
  }

  const handleDownload = async () => {
    if (selected.length === 0 || isExporting) return
    await onExport(selected)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!isExporting) onOpenChange(next) }}>
      <DialogContent className="max-w-3xl w-[95vw] max-h-[88vh] flex flex-col p-0 overflow-hidden bg-background border-border">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <FileSpreadsheet className="w-5 h-5 text-primary" />
            Export Aggregators to Excel
          </DialogTitle>
          <DialogDescription>
            Choose which columns to include in your {statusLabel.toLowerCase()} aggregators export. Empty profile fields will appear as blank columns.
          </DialogDescription>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => updateSelection(ALL_AGGREGATOR_EXPORT_COLUMNS)}
                className="h-8 text-xs gap-1.5"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                Select All ({ALL_AGGREGATOR_EXPORT_COLUMNS.length})
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => updateSelection(BASIC_PRESET_COLUMNS)}
                className="h-8 text-xs"
              >
                Basic Summary ({BASIC_PRESET_COLUMNS.length})
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => updateSelection([])}
                className="h-8 text-xs text-muted-foreground gap-1.5"
              >
                <Square className="w-3.5 h-3.5" />
                Clear All
              </Button>
            </div>
            <Badge variant="secondary" className="text-xs font-semibold tabular-nums">
              {selected.length} / {ALL_AGGREGATOR_EXPORT_COLUMNS.length} selected
            </Badge>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {AGGREGATOR_EXPORT_COLUMN_GROUPS.map((section) => {
            const countInGroup = section.columns.filter((c) => selectedSet.has(c)).length
            const allInGroup = countInGroup === section.columns.length
            return (
              <div key={section.group} className="rounded-xl border border-border bg-card/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                  <button
                    type="button"
                    onClick={() => toggleGroup(section.columns)}
                    className="flex items-center gap-2 text-sm font-semibold text-foreground hover:text-primary transition-colors text-left"
                  >
                    <Checkbox
                      checked={allInGroup}
                      onCheckedChange={() => toggleGroup(section.columns)}
                      aria-label={`Toggle all columns in ${section.group}`}
                    />
                    <span>{section.group}</span>
                  </button>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {countInGroup}/{section.columns.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {section.columns.map((col) => {
                    const checked = selectedSet.has(col)
                    return (
                      <label
                        key={col}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                          checked
                            ? "border-primary/40 bg-primary/5 text-foreground font-medium"
                            : "border-border/60 bg-background/50 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleColumn(col)}
                        />
                        <span className="truncate" title={col}>
                          {col}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        <DialogFooter className="px-6 py-4 border-t border-border bg-card/30 flex-row items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={isExporting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={selected.length === 0 || isExporting}
            onClick={handleDownload}
            className="gap-2"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {isExporting
              ? "Exporting..."
              : `Download Excel (${selected.length} cols)`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
