import { useState } from 'react'
import { Check, Pencil, X } from 'lucide-react'
import type { TranscriptToken } from '@/types/viva'

interface EditableTranscriptProps {
  tokens: TranscriptToken[]
  onEditToken: (index: number, newValue: string) => void
}

export function EditableTranscript({
  tokens,
  onEditToken,
}: EditableTranscriptProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [draft, setDraft] = useState('')

  const startEdit = (idx: number, current: string) => {
    setEditingIndex(idx)
    setDraft(current)
  }

  const commitEdit = () => {
    if (editingIndex === null) return
    const cleaned = draft.trim()
    if (cleaned) {
      onEditToken(editingIndex, cleaned)
    }
    setEditingIndex(null)
    setDraft('')
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Your Spoken Transcript
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600">
          <Pencil className="h-3 w-3" />
          Tap any word to fix
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5 text-sm leading-relaxed text-slate-800">
        {tokens.map((token, idx) => {
          if (editingIndex === idx) {
            return (
              <span
                key={token.id}
                className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-indigo-400 bg-white px-1.5 py-0.5 shadow-sm"
              >
                <input
                  type="text"
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      commitEdit()
                    } else if (e.key === 'Escape') {
                      setEditingIndex(null)
                    }
                  }}
                  className="w-28 bg-transparent text-sm font-semibold text-indigo-950 focus:outline-none"
                  aria-label="Edit misheard word"
                />
                {token.suggestedFix && (
                  <button
                    type="button"
                    onClick={() => {
                      onEditToken(idx, token.suggestedFix!)
                      setEditingIndex(null)
                    }}
                    className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-200"
                  >
                    Use &ldquo;{token.suggestedFix}&rdquo;
                  </button>
                )}
                <button
                  type="button"
                  onClick={commitEdit}
                  className="rounded bg-emerald-600 p-1 text-white hover:bg-emerald-700"
                  aria-label="Save word fix"
                >
                  <Check className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingIndex(null)}
                  className="rounded bg-slate-200 p-1 text-slate-600 hover:bg-slate-300"
                  aria-label="Cancel word edit"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )
          }

          return (
            <button
              key={token.id}
              type="button"
              onClick={() => startEdit(idx, token.text)}
              title={
                token.isLowConfidence
                  ? 'Low STT confidence — tap to edit and recalculate score'
                  : 'Tap to edit word'
              }
              className={`rounded px-1 py-0.5 text-left transition ${
                token.isLowConfidence
                  ? 'low-conf-word bg-amber-100/80 font-semibold text-amber-950 hover:bg-amber-200/80'
                  : token.edited
                    ? 'bg-emerald-100/80 font-semibold text-emerald-900'
                    : 'hover:bg-indigo-100/70'
              }`}
            >
              {token.text}
            </button>
          )
        })}
      </div>
    </div>
  )
}
