import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Layout } from '@/components/Layout'
import { runAql } from '@/api/aql'
import { createEhr, getEhrBySubjectId } from '@/api/ehr'

interface ParticipantRow {
  ehrId: string
  subjectId: string
}

const inputCls =
  'w-full border border-input rounded-md px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring/50'

export function ParticipantsPage() {
  const navigate = useNavigate()
  const [participants, setParticipants] = useState<ParticipantRow[]>([])
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)

  const [showForm, setShowForm] = useState(false)
  const [subjectId, setSubjectId] = useState('')
  const [participantName, setParticipantName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [searchId, setSearchId] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  useEffect(() => {
    loadParticipants()
  }, [])

  async function loadParticipants() {
    try {
      setLoading(true)
      setListError(null)
      const rows = await runAql(
        "SELECT e/ehr_id/value, e/ehr_status/subject/external_ref/id/value FROM EHR e LIMIT 50"
      )
      setParticipants(rows.map(r => ({ ehrId: r[0] as string, subjectId: (r[1] as string) ?? '' })))
    } catch (e) {
      setListError(e instanceof Error ? e.message : 'Failed to load participants')
    } finally {
      setLoading(false)
    }
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!searchId.trim()) return
    setSearching(true)
    setSearchError(null)
    try {
      const p = await getEhrBySubjectId(searchId.trim())
      if (p) navigate(`/participants/${p.ehrId}`)
      else setSearchError(`No participant found: ${searchId}`)
    } catch {
      setSearchError('Search failed')
    } finally {
      setSearching(false)
    }
  }

  async function handleAddParticipant(e: React.FormEvent) {
    e.preventDefault()
    if (!subjectId.trim()) return
    setSubmitting(true)
    setFormError(null)
    try {
      const ehrId = await createEhr(subjectId.trim(), participantName.trim() || subjectId.trim())
      navigate(`/participants/${ehrId}`)
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Failed to create participant')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">Participants</h1>
          <p className="text-sm text-muted-foreground mt-0.5">All enrolled trial participants</p>
        </div>
        <Button onClick={() => setShowForm(v => !v)}>
          <Plus />
          Add Participant
        </Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAddParticipant}
          className="mb-6 border border-border rounded-lg p-4 bg-card space-y-3"
        >
          <h2 className="text-sm font-medium">New Participant</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Subject ID *</label>
              <input
                className={inputCls}
                placeholder="TRIAL-CARDIO01-001"
                value={subjectId}
                onChange={e => setSubjectId(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Display name</label>
              <input
                className={inputCls}
                placeholder="Optional"
                value={participantName}
                onChange={e => setParticipantName(e.target.value)}
              />
            </div>
          </div>
          {formError && <p className="text-xs text-destructive">{formError}</p>}
          <div className="flex gap-2">
            <Button type="submit" disabled={submitting} size="sm">
              {submitting ? 'Creating…' : 'Create'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <form onSubmit={handleSearch} className="flex gap-2 mb-6">
        <input
          className={inputCls}
          placeholder="Search by Subject ID (e.g. TRIAL-CARDIO01-001)"
          value={searchId}
          onChange={e => setSearchId(e.target.value)}
        />
        <Button type="submit" variant="outline" disabled={searching}>
          <Search />
          {searching ? 'Searching…' : 'Search'}
        </Button>
      </form>

      {searchError && <p className="text-sm text-destructive mb-4">{searchError}</p>}
      {listError && <p className="text-sm text-destructive mb-4">{listError}</p>}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : participants.length === 0 ? (
        <p className="text-sm text-muted-foreground">No participants yet. Add one above.</p>
      ) : (
        <div className="space-y-2">
          {participants.map(p => (
            <button
              key={p.ehrId}
              onClick={() => navigate(`/participants/${p.ehrId}`)}
              className="w-full text-left border border-border rounded-lg px-4 py-3 bg-card hover:bg-muted transition-colors flex items-center gap-3"
            >
              <User className="size-4 text-muted-foreground shrink-0" />
              <div>
                <p className="text-sm font-medium">{p.subjectId || '(no subject ID)'}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </Layout>
  )
}
