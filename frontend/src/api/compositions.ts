import { ehrbaseFetch } from './ehrbase'

export interface VitalsInput {
  systolic: number
  diastolic: number
  pulseRate: number
  temperature: number
  spo2: number
  respirationRate: number
}

export interface EncounterInput {
  vitals: VitalsInput
  adverseEvents?: { name: string; severity?: string; dateOfOnset?: string; clinicalDescription?: string }[]
  concomitantMedications?: { name: string; dose?: string; frequency?: string }[]
  clinicalNotes?: string
  composer: string
  startTime: string
  visitType?: string
}

function archetypeDetails(archetypeId: string) {
  return {
    archetype_id: { value: archetypeId },
    rm_version: '1.0.4',
  }
}

function buildComposition(input: EncounterInput) {
  const { vitals, adverseEvents = [], concomitantMedications = [], clinicalNotes, composer, startTime } = input

  const content: object[] = [
    {
      _type: 'OBSERVATION',
      name: { _type: 'DV_TEXT', value: 'Blood pressure' },
      archetype_node_id: 'openEHR-EHR-OBSERVATION.blood_pressure.v2',
      archetype_details: archetypeDetails('openEHR-EHR-OBSERVATION.blood_pressure.v2'),
      language: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'ISO_639-1' }, code_string: 'en' },
      encoding: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'IANA_character-sets' }, code_string: 'UTF-8' },
      subject: { _type: 'PARTY_SELF' },
      data: {
        _type: 'HISTORY',
        name: { _type: 'DV_TEXT', value: 'history' },
        archetype_node_id: 'at0001',
        origin: { _type: 'DV_DATE_TIME', value: startTime },
        events: [{
          _type: 'POINT_EVENT',
          name: { _type: 'DV_TEXT', value: 'Any event' },
          archetype_node_id: 'at0006',
          time: { _type: 'DV_DATE_TIME', value: startTime },
          data: {
            _type: 'ITEM_TREE',
            name: { _type: 'DV_TEXT', value: 'blood pressure' },
            archetype_node_id: 'at0003',
            items: [
              { _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'Systolic' }, archetype_node_id: 'at0004', value: { _type: 'DV_QUANTITY', magnitude: vitals.systolic, units: 'mm[Hg]', precision: 0 } },
              { _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'Diastolic' }, archetype_node_id: 'at0005', value: { _type: 'DV_QUANTITY', magnitude: vitals.diastolic, units: 'mm[Hg]', precision: 0 } },
            ],
          },
        }],
      },
    },
    {
      _type: 'OBSERVATION',
      name: { _type: 'DV_TEXT', value: 'Pulse/Heart beat' },
      archetype_node_id: 'openEHR-EHR-OBSERVATION.pulse.v2',
      archetype_details: archetypeDetails('openEHR-EHR-OBSERVATION.pulse.v2'),
      language: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'ISO_639-1' }, code_string: 'en' },
      encoding: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'IANA_character-sets' }, code_string: 'UTF-8' },
      subject: { _type: 'PARTY_SELF' },
      data: {
        _type: 'HISTORY',
        name: { _type: 'DV_TEXT', value: 'history' },
        archetype_node_id: 'at0002',
        origin: { _type: 'DV_DATE_TIME', value: startTime },
        events: [{
          _type: 'POINT_EVENT',
          name: { _type: 'DV_TEXT', value: 'Any event' },
          archetype_node_id: 'at0003',
          time: { _type: 'DV_DATE_TIME', value: startTime },
          data: {
            _type: 'ITEM_TREE',
            name: { _type: 'DV_TEXT', value: 'structure' },
            archetype_node_id: 'at0001',
            items: [
              { _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'Rate' }, archetype_node_id: 'at0004', value: { _type: 'DV_QUANTITY', magnitude: vitals.pulseRate, units: '/min', precision: 0 } },
            ],
          },
        }],
      },
    },
    {
      _type: 'OBSERVATION',
      name: { _type: 'DV_TEXT', value: 'Body temperature' },
      archetype_node_id: 'openEHR-EHR-OBSERVATION.body_temperature.v2',
      archetype_details: archetypeDetails('openEHR-EHR-OBSERVATION.body_temperature.v2'),
      language: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'ISO_639-1' }, code_string: 'en' },
      encoding: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'IANA_character-sets' }, code_string: 'UTF-8' },
      subject: { _type: 'PARTY_SELF' },
      data: {
        _type: 'HISTORY',
        name: { _type: 'DV_TEXT', value: 'History' },
        archetype_node_id: 'at0002',
        origin: { _type: 'DV_DATE_TIME', value: startTime },
        events: [{
          _type: 'POINT_EVENT',
          name: { _type: 'DV_TEXT', value: 'Any event' },
          archetype_node_id: 'at0003',
          time: { _type: 'DV_DATE_TIME', value: startTime },
          data: {
            _type: 'ITEM_TREE',
            name: { _type: 'DV_TEXT', value: 'Tree' },
            archetype_node_id: 'at0001',
            items: [
              { _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'Temperature' }, archetype_node_id: 'at0004', value: { _type: 'DV_QUANTITY', magnitude: vitals.temperature, units: 'Cel', precision: 1 } },
            ],
          },
        }],
      },
    },
    {
      _type: 'OBSERVATION',
      name: { _type: 'DV_TEXT', value: 'Pulse oximetry' },
      archetype_node_id: 'openEHR-EHR-OBSERVATION.pulse_oximetry.v1',
      archetype_details: archetypeDetails('openEHR-EHR-OBSERVATION.pulse_oximetry.v1'),
      language: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'ISO_639-1' }, code_string: 'en' },
      encoding: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'IANA_character-sets' }, code_string: 'UTF-8' },
      subject: { _type: 'PARTY_SELF' },
      data: {
        _type: 'HISTORY',
        name: { _type: 'DV_TEXT', value: 'Event Series' },
        archetype_node_id: 'at0001',
        origin: { _type: 'DV_DATE_TIME', value: startTime },
        events: [{
          _type: 'POINT_EVENT',
          name: { _type: 'DV_TEXT', value: 'Any event' },
          archetype_node_id: 'at0002',
          time: { _type: 'DV_DATE_TIME', value: startTime },
          data: {
            _type: 'ITEM_TREE',
            name: { _type: 'DV_TEXT', value: 'Tree' },
            archetype_node_id: 'at0003',
            items: [
              { _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'SpO2' }, archetype_node_id: 'at0006', value: { _type: 'DV_PROPORTION', numerator: vitals.spo2, denominator: 100, type: 3 } },
            ],
          },
        }],
      },
    },
    {
      _type: 'OBSERVATION',
      name: { _type: 'DV_TEXT', value: 'Respiration' },
      archetype_node_id: 'openEHR-EHR-OBSERVATION.respiration.v2',
      archetype_details: archetypeDetails('openEHR-EHR-OBSERVATION.respiration.v2'),
      language: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'ISO_639-1' }, code_string: 'en' },
      encoding: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'IANA_character-sets' }, code_string: 'UTF-8' },
      subject: { _type: 'PARTY_SELF' },
      data: {
        _type: 'HISTORY',
        name: { _type: 'DV_TEXT', value: 'history' },
        archetype_node_id: 'at0001',
        origin: { _type: 'DV_DATE_TIME', value: startTime },
        events: [{
          _type: 'POINT_EVENT',
          name: { _type: 'DV_TEXT', value: 'Any event' },
          archetype_node_id: 'at0002',
          time: { _type: 'DV_DATE_TIME', value: startTime },
          data: {
            _type: 'ITEM_TREE',
            name: { _type: 'DV_TEXT', value: 'List' },
            archetype_node_id: 'at0003',
            items: [
              { _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'Rate' }, archetype_node_id: 'at0004', value: { _type: 'DV_QUANTITY', magnitude: vitals.respirationRate, units: '/min', precision: 0 } },
            ],
          },
        }],
      },
    },
  ]

  for (const ae of adverseEvents) {
    content.push({
      _type: 'EVALUATION',
      name: { _type: 'DV_TEXT', value: 'Adverse Event' },
      archetype_node_id: 'openEHR-EHR-EVALUATION.problem_diagnosis.v1',
      archetype_details: archetypeDetails('openEHR-EHR-EVALUATION.problem_diagnosis.v1'),
      language: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'ISO_639-1' }, code_string: 'en' },
      encoding: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'IANA_character-sets' }, code_string: 'UTF-8' },
      subject: { _type: 'PARTY_SELF' },
      data: {
        _type: 'ITEM_TREE',
        name: { _type: 'DV_TEXT', value: 'structure' },
        archetype_node_id: 'at0001',
        items: [
          { _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'Problem/Diagnosis name' }, archetype_node_id: 'at0002', value: { _type: 'DV_TEXT', value: ae.name } },
          ...(ae.clinicalDescription ? [{ _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'Clinical description' }, archetype_node_id: 'at0009', value: { _type: 'DV_TEXT', value: ae.clinicalDescription } }] : []),
          ...(ae.dateOfOnset ? [{ _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'Date/time of onset' }, archetype_node_id: 'at0077', value: { _type: 'DV_DATE_TIME', value: ae.dateOfOnset } }] : []),
          ...(ae.severity ? [{ _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'Severity' }, archetype_node_id: 'at0005', value: { _type: 'DV_CODED_TEXT', value: ae.severity, defining_code: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'local' }, code_string: ae.severity === 'Mild' ? 'at0047' : ae.severity === 'Moderate' ? 'at0048' : 'at0049' } } }] : []),
        ],
      },
    })
  }

  for (const med of concomitantMedications) {
    content.push({
      _type: 'EVALUATION',
      name: { _type: 'DV_TEXT', value: 'Concomitant Medication' },
      archetype_node_id: 'openEHR-EHR-EVALUATION.medication_summary.v1',
      archetype_details: archetypeDetails('openEHR-EHR-EVALUATION.medication_summary.v1'),
      language: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'ISO_639-1' }, code_string: 'en' },
      encoding: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'IANA_character-sets' }, code_string: 'UTF-8' },
      subject: { _type: 'PARTY_SELF' },
      data: {
        _type: 'ITEM_TREE',
        name: { _type: 'DV_TEXT', value: 'Tree' },
        archetype_node_id: 'at0001',
        items: [
          { _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'Medication name' }, archetype_node_id: 'at0002', value: { _type: 'DV_TEXT', value: med.name } },
          ...(med.dose || med.frequency ? [{ _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'Clinical description' }, archetype_node_id: 'at0007', value: { _type: 'DV_TEXT', value: [med.dose, med.frequency].filter(Boolean).join(' — ') } }] : []),
        ],
      },
    })
  }

  if (clinicalNotes) {
    content.push({
      _type: 'EVALUATION',
      name: { _type: 'DV_TEXT', value: 'Clinical Notes' },
      archetype_node_id: 'openEHR-EHR-EVALUATION.clinical_synopsis.v1',
      archetype_details: archetypeDetails('openEHR-EHR-EVALUATION.clinical_synopsis.v1'),
      language: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'ISO_639-1' }, code_string: 'en' },
      encoding: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'IANA_character-sets' }, code_string: 'UTF-8' },
      subject: { _type: 'PARTY_SELF' },
      data: {
        _type: 'ITEM_TREE',
        name: { _type: 'DV_TEXT', value: 'Tree' },
        archetype_node_id: 'at0001',
        items: [
          { _type: 'ELEMENT', name: { _type: 'DV_TEXT', value: 'Synopsis' }, archetype_node_id: 'at0002', value: { _type: 'DV_TEXT', value: clinicalNotes } },
        ],
      },
    })
  }

  return {
    _type: 'COMPOSITION',
    name: { _type: 'DV_TEXT', value: input.visitType ?? 'Trial Encounter' },
    archetype_node_id: 'openEHR-EHR-COMPOSITION.encounter.v1',
    language: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'ISO_639-1' }, code_string: 'en' },
    territory: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'ISO_3166-1' }, code_string: 'GB' },
    category: {
      _type: 'DV_CODED_TEXT',
      value: 'event',
      defining_code: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'openehr' }, code_string: '433' },
    },
    composer: { _type: 'PARTY_IDENTIFIED', name: composer },
    context: {
      _type: 'EVENT_CONTEXT',
      start_time: { _type: 'DV_DATE_TIME', value: startTime },
      setting: {
        _type: 'DV_CODED_TEXT',
        value: 'primary medical care',
        defining_code: { _type: 'CODE_PHRASE', terminology_id: { _type: 'TERMINOLOGY_ID', value: 'openehr' }, code_string: '228' },
      },
    },
    archetype_details: {
      _type: 'ARCHETYPED',
      archetype_id: { _type: 'ARCHETYPE_ID', value: 'openEHR-EHR-COMPOSITION.encounter.v1' },
      template_id: { _type: 'TEMPLATE_ID', value: 'trial_encounter' },
      rm_version: '1.0.4',
    },
    content,
  }
}

export async function createComposition(ehrId: string, input: EncounterInput): Promise<string> {
  const body = buildComposition(input)
  const response = await ehrbaseFetch(`/ehr/${ehrId}/composition`, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(body),
  })
  const data = await response.json()
  return data.uid.value
}

export async function getComposition(ehrId: string, versionUid: string): Promise<object> {
  const response = await ehrbaseFetch(`/ehr/${ehrId}/composition/${encodeURIComponent(versionUid)}`)
  return response.json()
}

export async function updateComposition(
  ehrId: string,
  versionedObjectUid: string,
  currentVersionUid: string,
  input: EncounterInput
): Promise<string> {
  const body = buildComposition(input)
  const response = await ehrbaseFetch(`/ehr/${ehrId}/composition/${encodeURIComponent(versionedObjectUid)}`, {
    method: 'PUT',
    headers: { 'If-Match': currentVersionUid },
    body: JSON.stringify(body),
  })
  const data = await response.json()
  return data.uid.value
}

export async function deleteComposition(ehrId: string, precedingVersionUid: string): Promise<void> {
  await ehrbaseFetch(`/ehr/${ehrId}/composition/${encodeURIComponent(precedingVersionUid)}`, {
    method: 'DELETE',
  })
}

export async function getCompositionVersions(ehrId: string, versionedObjectUid: string): Promise<object> {
  const response = await ehrbaseFetch(
    `/ehr/${ehrId}/versioned_composition/${encodeURIComponent(versionedObjectUid)}/version`
  )
  return response.json()
}
