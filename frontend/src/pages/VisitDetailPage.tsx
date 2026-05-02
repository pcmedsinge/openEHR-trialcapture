import { useState, useEffect } from 'react'
import { useParams, Link, useLocation } from 'react-router-dom'
import { ChevronRight, CheckCircle2 } from 'lucide-react'
import { Layout } from '@/components/Layout'
import { getComposition } from '@/api/compositions'

interface Vitals {
  systolic?: number
  diastolic?: number
  pulseRate?: number
  temperature?: number
  spo2?: number
  respirationRate?: number
}

interface CompositionData {
  visitType: string
  startTime: string
  composer: string
  vitals: Vitals
  adverseEvents: {
    name: string
    severity?: string
    dateOfOnset?: string
    clinicalDescription?: string
  }[]
  medications: { name: string; details?: string }[]
  clinicalNotes?: string
}

type RawObj = Record<string, unknown>

function getObsItems(obs: RawObj): RawObj[] {
  const data = obs.data as RawObj
  const events = data?.events as RawObj[]
  const eventData = events?.[0]?.data as RawObj
  return (eventData?.items as RawObj[]) ?? []
}

function getEvalItems(eval_: RawObj): RawObj[] {
  return ((eval_.data as RawObj)?.items as RawObj[]) ?? []
}

function qty(items: RawObj[], nodeId: string): number | undefined {
  const el = items.find(i => i.archetype_node_id === nodeId)
  return (el?.value as RawObj)?.magnitude as number | undefined
}

function proportion(items: RawObj[], nodeId: string): number | undefined {
  const el = items.find(i => i.archetype_node_id === nodeId)
  const v = el?.value as RawObj
  if (!v) return undefined
  return ((v.numerator as number) / (v.denominator as number)) * 100
}

function textVal(items: RawObj[], nodeId: string): string | undefined {
  const el = items.find(i => i.archetype_node_id === nodeId)
  return (el?.value as RawObj)?.value as string | undefined
}

function parseComposition(raw: object): CompositionData {
  const c = raw as RawObj
  const visitType = (c.name as RawObj)?.value as string ?? 'Visit'
  const startTime = ((c.context as RawObj)?.start_time as RawObj)?.value as string
  const composer = (c.composer as RawObj)?.name as string
  const content = (c.content as RawObj[]) ?? []

  const vitals: Vitals = {}
  const adverseEvents: CompositionData['adverseEvents'] = []
  const medications: CompositionData['medications'] = []
  let clinicalNotes: string | undefined

  for (const entry of content) {
    const nodeId = entry.archetype_node_id as string

    if (nodeId === 'openEHR-EHR-OBSERVATION.blood_pressure.v2') {
      const items = getObsItems(entry)
      vitals.systolic = qty(items, 'at0004')
      vitals.diastolic = qty(items, 'at0005')
    } else if (nodeId === 'openEHR-EHR-OBSERVATION.pulse.v2') {
      vitals.pulseRate = qty(getObsItems(entry), 'at0004')
    } else if (nodeId === 'openEHR-EHR-OBSERVATION.body_temperature.v2') {
      vitals.temperature = qty(getObsItems(entry), 'at0004')
    } else if (nodeId === 'openEHR-EHR-OBSERVATION.pulse_oximetry.v1') {
      vitals.spo2 = proportion(getObsItems(entry), 'at0006')
    } else if (nodeId === 'openEHR-EHR-OBSERVATION.respiration.v2') {
      vitals.respirationRate = qty(getObsItems(entry), 'at0004')
    } else if (nodeId === 'openEHR-EHR-EVALUATION.problem_diagnosis.v1') {
      const items = getEvalItems(entry)
      adverseEvents.push({
        name: textVal(items, 'at0002') ?? '',
        severity: textVal(items, 'at0005'),
        dateOfOnset: textVal(items, 'at0077'),
        clinicalDescription: textVal(items, 'at0009'),
      })
    } else if (nodeId === 'openEHR-EHR-EVALUATION.medication_summary.v1') {
      const items = getEvalItems(entry)
      medications.push({
        name: textVal(items, 'at0002') ?? '',
        details: textVal(items, 'at0007'),
      })
    } else if (nodeId === 'openEHR-EHR-EVALUATION.clinical_synopsis.v1') {
      clinicalNotes = textVal(getEvalItems(entry), 'at0002')
    }
  }

  return { visitType, startTime, composer, vitals, adverseEvents, medications, clinicalNotes }
}

function VitalRow({ label, value }: { label: string; value: string | undefined }) {
  if (value === undefined) return null
  return (
    <div className="flex justify-between py-1.5 border-b border-border last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  )
}

export function VisitDetailPage() {
  const { ehrId, versionUid } = useParams<{ ehrId: string; versionUid: string }>()
  const location = useLocation()
  const justSaved = (location.state as { saved?: boolean } | null)?.saved === true
  const [data, setData] = useState<CompositionData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!ehrId || !versionUid) return
    getComposition(ehrId, decodeURIComponent(versionUid))
      .then(raw => setData(parseComposition(raw as object)))
      .catch(e => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false))
  }, [ehrId, versionUid])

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
        <span className="text-foreground">{data?.visitType ?? 'Visit'}</span>
      </div>

      {justSaved && (
        <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 mb-6">
          <CheckCircle2 className="size-4 shrink-0" />
          Encounter saved successfully.
        </div>
      )}

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}

      {data && (
        <div className="space-y-6 max-w-2xl">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold">
                {new Date(data.startTime).toLocaleDateString('en-GB', { dateStyle: 'long' })}
              </h1>
              <span className="text-sm bg-muted text-muted-foreground px-2 py-0.5 rounded">
                {data.visitType}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              {new Date(data.startTime).toLocaleTimeString('en-GB', { timeStyle: 'short' })} ·{' '}
              {data.composer}
            </p>
          </div>

          <section className="border border-border rounded-lg p-4 bg-card">
            <h2 className="text-sm font-medium mb-3">Vitals</h2>
            <VitalRow
              label="Systolic BP"
              value={data.vitals.systolic !== undefined ? `${data.vitals.systolic} mmHg` : undefined}
            />
            <VitalRow
              label="Diastolic BP"
              value={data.vitals.diastolic !== undefined ? `${data.vitals.diastolic} mmHg` : undefined}
            />
            <VitalRow
              label="Pulse rate"
              value={data.vitals.pulseRate !== undefined ? `${data.vitals.pulseRate} /min` : undefined}
            />
            <VitalRow
              label="Temperature"
              value={
                data.vitals.temperature !== undefined ? `${data.vitals.temperature} °C` : undefined
              }
            />
            <VitalRow
              label="SpO₂"
              value={data.vitals.spo2 !== undefined ? `${data.vitals.spo2}%` : undefined}
            />
            <VitalRow
              label="Respiration rate"
              value={
                data.vitals.respirationRate !== undefined
                  ? `${data.vitals.respirationRate} /min`
                  : undefined
              }
            />
          </section>

          {data.adverseEvents.length > 0 && (
            <section className="border border-border rounded-lg p-4 bg-card">
              <h2 className="text-sm font-medium mb-3">Adverse Events</h2>
              <div className="space-y-3">
                {data.adverseEvents.map((ae, i) => (
                  <div key={i} className="border border-border rounded-md p-3 text-sm space-y-1">
                    <p className="font-medium">{ae.name}</p>
                    {ae.severity && (
                      <p className="text-muted-foreground">Severity: {ae.severity}</p>
                    )}
                    {ae.dateOfOnset && (
                      <p className="text-muted-foreground">
                        Onset: {new Date(ae.dateOfOnset).toLocaleDateString('en-GB')}
                      </p>
                    )}
                    {ae.clinicalDescription && (
                      <p className="text-muted-foreground">{ae.clinicalDescription}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.medications.length > 0 && (
            <section className="border border-border rounded-lg p-4 bg-card">
              <h2 className="text-sm font-medium mb-3">Concomitant Medications</h2>
              <div className="space-y-0">
                {data.medications.map((med, i) => (
                  <div
                    key={i}
                    className="flex justify-between text-sm border-b border-border last:border-0 py-1.5"
                  >
                    <span className="font-medium">{med.name}</span>
                    {med.details && <span className="text-muted-foreground">{med.details}</span>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.clinicalNotes && (
            <section className="border border-border rounded-lg p-4 bg-card">
              <h2 className="text-sm font-medium mb-2">Clinical Notes</h2>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {data.clinicalNotes}
              </p>
            </section>
          )}
        </div>
      )}
    </Layout>
  )
}
