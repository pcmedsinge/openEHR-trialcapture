import { ehrbaseFetch } from './ehrbase'
import type { Participant } from '../types'

export async function createEhr(subjectId: string, _name: string): Promise<string> {
  const response = await ehrbaseFetch('/ehr', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      _type: 'EHR_STATUS',
      archetype_node_id: 'openEHR-EHR-EHR_STATUS.generic.v1',
      name: { _type: 'DV_TEXT', value: 'EHR Status' },
      subject: {
        external_ref: {
          id: { _type: 'GENERIC_ID', value: subjectId, scheme: 'trial_participant_id' },
          namespace: 'trial_participants',
          type: 'PERSON',
        },
      },
      is_modifiable: true,
      is_queryable: true,
    }),
  })
  const data = await response.json()
  return data.ehr_id.value
}

export async function getEhrBySubjectId(subjectId: string): Promise<Participant | null> {
  try {
    const response = await ehrbaseFetch(
      `/ehr?subject_id=${encodeURIComponent(subjectId)}&subject_namespace=trial_participants`
    )
    const data = await response.json()
    return {
      ehrId: data.ehr_id.value,
      subjectId,
    }
  } catch {
    return null
  }
}

export async function getEhrById(ehrId: string): Promise<Participant | null> {
  try {
    const response = await ehrbaseFetch(`/ehr/${ehrId}`)
    const data = await response.json()
    return {
      ehrId: data.ehr_id.value,
      subjectId: data.ehr_status?.subject?.external_ref?.id?.value ?? '',
    }
  } catch {
    return null
  }
}
