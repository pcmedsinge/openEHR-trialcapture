export interface Participant {
  ehrId: string
  subjectId: string
  name?: string
  createdAt?: string
}

export interface VisitEncounter {
  versionUid: string
  versionedObjectUid: string
  ehrId: string
  startTime: string
  composer: string
  vitals: {
    systolic?: number
    diastolic?: number
    pulseRate?: number
    temperature?: number
    spo2?: number
    respirationRate?: number
  }
  adverseEvents?: AdverseEvent[]
  concomitantMedications?: ConcomitantMedication[]
  clinicalNotes?: string
}

export interface AdverseEvent {
  name: string
  severity?: string
  dateOfOnset?: string
  clinicalDescription?: string
}

export interface ConcomitantMedication {
  name: string
  dose?: string
  frequency?: string
}

export interface CompositionVersion {
  versionId: string
  commitAudit: {
    timeCommitted: string
    committer: string
    changeType: string
    description?: string
  }
}

export type VisitType =
  | 'Screening'
  | 'Baseline'
  | 'Week 4'
  | 'Week 8'
  | 'Week 12'
  | 'End of Study'
  | 'Unscheduled'

export const VISIT_TYPES: VisitType[] = [
  'Screening',
  'Baseline',
  'Week 4',
  'Week 8',
  'Week 12',
  'End of Study',
  'Unscheduled',
]
