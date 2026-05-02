import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ChevronRight, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Layout } from '@/components/Layout'
import { createComposition } from '@/api/compositions'
import { fileCompositionInDirectory } from '@/api/directory'
import { VISIT_TYPES, type VisitType } from '@/types'

interface AdverseEventDraft {
  name: string
  severity: string
  dateOfOnset: string
  clinicalDescription: string
}

interface MedDraft {
  name: string
  dose: string
  frequency: string
}

const inputCls =
  'w-full border border-input rounded-md px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring/50'
const labelCls = 'text-xs text-muted-foreground block mb-1'

export function RecordVisitPage() {
  const { ehrId } = useParams<{ ehrId: string }>()
  const navigate = useNavigate()

  const [visitType, setVisitType] = useState<VisitType>('Screening')
  const [composer, setComposer] = useState('')
  const [startTime, setStartTime] = useState(() => new Date().toISOString().slice(0, 16))

  const [vitals, setVitals] = useState({
    systolic: '',
    diastolic: '',
    pulseRate: '',
    temperature: '',
    spo2: '',
    respirationRate: '',
  })

  const [adverseEvents, setAdverseEvents] = useState<AdverseEventDraft[]>([])
  const [medications, setMedications] = useState<MedDraft[]>([])
  const [clinicalNotes, setClinicalNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function setVital(key: keyof typeof vitals, value: string) {
    setVitals(v => ({ ...v, [key]: value }))
  }

  function addAdverseEvent() {
    setAdverseEvents(ae => [...ae, { name: '', severity: '', dateOfOnset: '', clinicalDescription: '' }])
  }
  function removeAdverseEvent(i: number) {
    setAdverseEvents(ae => ae.filter((_, idx) => idx !== i))
  }
  function setAdverseEvent(i: number, key: keyof AdverseEventDraft, value: string) {
    setAdverseEvents(ae => ae.map((item, idx) => (idx === i ? { ...item, [key]: value } : item)))
  }

  function addMedication() {
    setMedications(m => [...m, { name: '', dose: '', frequency: '' }])
  }
  function removeMedication(i: number) {
    setMedications(m => m.filter((_, idx) => idx !== i))
  }
  function setMedication(i: number, key: keyof MedDraft, value: string) {
    setMedications(m => m.map((item, idx) => (idx === i ? { ...item, [key]: value } : item)))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const startTimeISO = new Date(startTime).toISOString()
      // Derive studyId folder from subject ID (TRIAL-CARDIO01-001 → CARDIO01), else use full ehrId
      const parts = (ehrId ?? '').split('-')
      const studyId = parts.length >= 3 ? parts.slice(1, -1).join('-') : (ehrId ?? '')

      const versionUid = await createComposition(ehrId!, {
        vitals: {
          systolic: Number(vitals.systolic),
          diastolic: Number(vitals.diastolic),
          pulseRate: Number(vitals.pulseRate),
          temperature: Number(vitals.temperature),
          spo2: Number(vitals.spo2),
          respirationRate: Number(vitals.respirationRate),
        },
        adverseEvents: adverseEvents
          .filter(ae => ae.name)
          .map(ae => ({
            name: ae.name,
            severity: ae.severity || undefined,
            dateOfOnset: ae.dateOfOnset ? new Date(ae.dateOfOnset).toISOString() : undefined,
            clinicalDescription: ae.clinicalDescription || undefined,
          })),
        concomitantMedications: medications
          .filter(m => m.name)
          .map(m => ({
            name: m.name,
            dose: m.dose || undefined,
            frequency: m.frequency || undefined,
          })),
        clinicalNotes: clinicalNotes || undefined,
        composer: composer || 'Site Coordinator',
        startTime: startTimeISO,
        visitType,
      })

      // Directory filing is organisational only — don't block navigation if it fails
      fileCompositionInDirectory(ehrId!, studyId, visitType, versionUid).catch(e =>
        console.warn('Directory filing failed (composition was saved):', e)
      )
      navigate(`/participants/${ehrId}/visit/${encodeURIComponent(versionUid)}`, { state: { saved: true } })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save encounter')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-6">
        <Link to="/" className="hover:text-foreground">
          Participants
        </Link>
        <ChevronRight className="size-3.5" />
        <Link to={`/participants/${ehrId}`} className="hover:text-foreground">
          {ehrId}
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="text-foreground">Record Visit</span>
      </div>

      <h1 className="text-xl font-semibold mb-6">Record Visit Encounter</h1>

      <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
        <section className="border border-border rounded-lg p-4 bg-card space-y-3">
          <h2 className="text-sm font-medium">Visit Information</h2>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Visit type *</label>
              <select
                className={inputCls}
                value={visitType}
                onChange={e => setVisitType(e.target.value as VisitType)}
                required
              >
                {VISIT_TYPES.map(vt => (
                  <option key={vt}>{vt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Date &amp; time *</label>
              <input
                type="datetime-local"
                className={inputCls}
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                required
              />
            </div>
            <div>
              <label className={labelCls}>Recorded by</label>
              <input
                className={inputCls}
                placeholder="Site Coordinator"
                value={composer}
                onChange={e => setComposer(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="border border-border rounded-lg p-4 bg-card space-y-3">
          <h2 className="text-sm font-medium">
            Vitals <span className="text-muted-foreground font-normal">(all required)</span>
          </h2>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Systolic BP (mmHg)</label>
              <input
                type="number"
                className={inputCls}
                placeholder="120"
                value={vitals.systolic}
                onChange={e => setVital('systolic', e.target.value)}
                required
                min={0}
              />
            </div>
            <div>
              <label className={labelCls}>Diastolic BP (mmHg)</label>
              <input
                type="number"
                className={inputCls}
                placeholder="80"
                value={vitals.diastolic}
                onChange={e => setVital('diastolic', e.target.value)}
                required
                min={0}
              />
            </div>
            <div>
              <label className={labelCls}>Pulse rate (/min)</label>
              <input
                type="number"
                className={inputCls}
                placeholder="72"
                value={vitals.pulseRate}
                onChange={e => setVital('pulseRate', e.target.value)}
                required
                min={0}
              />
            </div>
            <div>
              <label className={labelCls}>Temperature (°C)</label>
              <input
                type="number"
                step="0.1"
                className={inputCls}
                placeholder="36.8"
                value={vitals.temperature}
                onChange={e => setVital('temperature', e.target.value)}
                required
                min={0}
              />
            </div>
            <div>
              <label className={labelCls}>SpO₂ (%)</label>
              <input
                type="number"
                className={inputCls}
                placeholder="98"
                value={vitals.spo2}
                onChange={e => setVital('spo2', e.target.value)}
                required
                min={0}
                max={100}
              />
            </div>
            <div>
              <label className={labelCls}>Respiration rate (/min)</label>
              <input
                type="number"
                className={inputCls}
                placeholder="16"
                value={vitals.respirationRate}
                onChange={e => setVital('respirationRate', e.target.value)}
                required
                min={0}
              />
            </div>
          </div>
        </section>

        <section className="border border-border rounded-lg p-4 bg-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">
              Adverse Events <span className="text-muted-foreground font-normal">(optional)</span>
            </h2>
            <Button type="button" variant="outline" size="sm" onClick={addAdverseEvent}>
              <Plus /> Add
            </Button>
          </div>
          {adverseEvents.length === 0 && (
            <p className="text-xs text-muted-foreground">No adverse events recorded.</p>
          )}
          {adverseEvents.map((ae, i) => (
            <div key={i} className="border border-border rounded-md p-3 space-y-2 bg-background">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Event name *</label>
                  <input
                    className={inputCls}
                    placeholder="e.g. Headache"
                    value={ae.name}
                    onChange={e => setAdverseEvent(i, 'name', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Severity</label>
                  <select
                    className={inputCls}
                    value={ae.severity}
                    onChange={e => setAdverseEvent(i, 'severity', e.target.value)}
                  >
                    <option value="">— select —</option>
                    <option>Mild</option>
                    <option>Moderate</option>
                    <option>Severe</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Date of onset</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={ae.dateOfOnset}
                    onChange={e => setAdverseEvent(i, 'dateOfOnset', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Clinical description</label>
                  <input
                    className={inputCls}
                    placeholder="Optional notes"
                    value={ae.clinicalDescription}
                    onChange={e => setAdverseEvent(i, 'clinicalDescription', e.target.value)}
                  />
                </div>
              </div>
              <Button type="button" variant="destructive" size="xs" onClick={() => removeAdverseEvent(i)}>
                <Trash2 /> Remove
              </Button>
            </div>
          ))}
        </section>

        <section className="border border-border rounded-lg p-4 bg-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">
              Concomitant Medications{' '}
              <span className="text-muted-foreground font-normal">(optional)</span>
            </h2>
            <Button type="button" variant="outline" size="sm" onClick={addMedication}>
              <Plus /> Add
            </Button>
          </div>
          {medications.length === 0 && (
            <p className="text-xs text-muted-foreground">No medications recorded.</p>
          )}
          {medications.map((med, i) => (
            <div key={i} className="border border-border rounded-md p-3 space-y-2 bg-background">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={labelCls}>Medication name *</label>
                  <input
                    className={inputCls}
                    placeholder="e.g. Aspirin"
                    value={med.name}
                    onChange={e => setMedication(i, 'name', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Dose</label>
                  <input
                    className={inputCls}
                    placeholder="e.g. 100mg"
                    value={med.dose}
                    onChange={e => setMedication(i, 'dose', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Frequency</label>
                  <input
                    className={inputCls}
                    placeholder="e.g. Once daily"
                    value={med.frequency}
                    onChange={e => setMedication(i, 'frequency', e.target.value)}
                  />
                </div>
              </div>
              <Button type="button" variant="destructive" size="xs" onClick={() => removeMedication(i)}>
                <Trash2 /> Remove
              </Button>
            </div>
          ))}
        </section>

        <section className="border border-border rounded-lg p-4 bg-card space-y-3">
          <h2 className="text-sm font-medium">
            Clinical Notes <span className="text-muted-foreground font-normal">(optional)</span>
          </h2>
          <textarea
            className={inputCls + ' resize-none h-24'}
            placeholder="Any additional clinical observations…"
            value={clinicalNotes}
            onChange={e => setClinicalNotes(e.target.value)}
          />
        </section>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="flex gap-3">
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save Encounter'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(`/participants/${ehrId}`)}
          >
            Cancel
          </Button>
        </div>
      </form>
    </Layout>
  )
}
