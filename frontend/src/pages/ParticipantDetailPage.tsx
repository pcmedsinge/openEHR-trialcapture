import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Plus, ChevronRight, Calendar, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Layout } from '@/components/Layout'
import { runAql } from '@/api/aql'
import { getEhrById } from '@/api/ehr'
import type { Participant } from '@/types'

interface EncounterRow {
  versionUid: string
  startTime: string
  composer: string
  visitType: string
}

export function ParticipantDetailPage() {
  const { ehrId } = useParams<{ ehrId: string }>()
  const navigate = useNavigate()
  const [participant, setParticipant] = useState<Participant | null>(null)
  const [encounters, setEncounters] = useState<EncounterRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!ehrId) return
    load()
  }, [ehrId])

  async function load() {
    try {
      setLoading(true)
      const [p, rows] = await Promise.all([
        getEhrById(ehrId!),
        runAql(
          `SELECT c/uid/value, c/context/start_time/value, c/composer/name, c/name/value FROM EHR e CONTAINS COMPOSITION c [openEHR-EHR-COMPOSITION.encounter.v1] WHERE e/ehr_id/value = '${ehrId}' AND c/archetype_details/template_id/value = 'trial_encounter' ORDER BY c/context/start_time/value DESC`
        ),
      ])
      setParticipant(p)
      setEncounters(
        rows.map(r => ({
          versionUid: r[0] as string,
          startTime: r[1] as string,
          composer: r[2] as string,
          visitType: (r[3] as string) ?? 'Visit',
        }))
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Layout>
      <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-6">
        <Link to="/" className="hover:text-foreground">
          Participants
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="text-foreground">{participant?.subjectId ?? ehrId}</span>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">{participant?.subjectId ?? 'Participant'}</h1>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">{ehrId}</p>
        </div>
        <Button onClick={() => navigate(`/participants/${ehrId}/record`)}>
          <Plus />
          Record Visit
        </Button>
      </div>

      {error && <p className="text-sm text-destructive mb-4">{error}</p>}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : encounters.length === 0 ? (
        <div className="border border-border rounded-lg p-8 text-center">
          <p className="text-sm text-muted-foreground">No encounters recorded yet.</p>
          <Button className="mt-4" onClick={() => navigate(`/participants/${ehrId}/record`)}>
            Record First Visit
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {encounters.map(enc => (
            <button
              key={enc.versionUid}
              onClick={() =>
                navigate(`/participants/${ehrId}/visit/${encodeURIComponent(enc.versionUid)}`)
              }
              className="w-full text-left border border-border rounded-lg px-4 py-3 bg-card hover:bg-muted transition-colors flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <Calendar className="size-4 text-muted-foreground shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">
                      {new Date(enc.startTime).toLocaleDateString('en-GB', { dateStyle: 'long' })}
                    </p>
                    <span className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">
                      {enc.visitType}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <User className="size-3" />
                    {enc.composer}
                  </p>
                </div>
              </div>
              <ChevronRight className="size-4 text-muted-foreground" />
            </button>
          ))}
        </div>
      )}
    </Layout>
  )
}
