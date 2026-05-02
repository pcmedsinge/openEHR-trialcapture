import { ehrbaseFetch } from './ehrbase'
import type { VisitType } from '../types'

type RawFolder = {
  name?: { value?: string }
  archetype_node_id?: string
  folders?: RawFolder[]
  items?: Array<{ id?: { value?: string }; namespace?: string; type?: string }>
}

function folderRef(versionUid: string) {
  // EHRbase requires just the plain UUID (strip ::system::version suffix)
  const objectUid = versionUid.split('::')[0]
  return {
    _type: 'OBJECT_REF',
    id: { _type: 'OBJECT_VERSION_ID', value: objectUid },
    namespace: 'local.ehrbase.org',
    type: 'COMPOSITION',
  }
}

// EHRbase GET responses omit _type on nested objects; PUT requires them.
// This rebuilds a folder tree with all required _type fields.
function normalizeFolder(f: RawFolder): object {
  const result: Record<string, unknown> = {
    _type: 'FOLDER',
    name: { _type: 'DV_TEXT', value: f.name?.value ?? '' },
    archetype_node_id: f.archetype_node_id ?? 'openEHR-EHR-FOLDER.generic.v1',
  }
  if (f.folders?.length) {
    result.folders = f.folders.map(normalizeFolder)
  }
  if (f.items?.length) {
    result.items = f.items.map(item => ({
      _type: 'OBJECT_REF',
      id: { _type: 'OBJECT_VERSION_ID', value: item.id?.value ?? '' },
      namespace: item.namespace ?? 'local.ehrbase.org',
      type: item.type ?? 'COMPOSITION',
    }))
  }
  return result
}

function buildDirectory(studyId: string, visitType: VisitType, versionUid: string) {
  return {
    _type: 'FOLDER',
    name: { _type: 'DV_TEXT', value: 'root' },
    archetype_node_id: 'openEHR-EHR-FOLDER.generic.v1',
    folders: [
      {
        _type: 'FOLDER',
        name: { _type: 'DV_TEXT', value: 'Encounters' },
        archetype_node_id: 'openEHR-EHR-FOLDER.generic.v1',
        folders: [
          {
            _type: 'FOLDER',
            name: { _type: 'DV_TEXT', value: studyId },
            archetype_node_id: 'openEHR-EHR-FOLDER.generic.v1',
            folders: [
              {
                _type: 'FOLDER',
                name: { _type: 'DV_TEXT', value: visitType },
                archetype_node_id: 'openEHR-EHR-FOLDER.generic.v1',
                items: [folderRef(versionUid)],
              },
            ],
          },
        ],
      },
    ],
  }
}

export async function fileCompositionInDirectory(
  ehrId: string,
  studyId: string,
  visitType: VisitType,
  versionUid: string
): Promise<void> {
  const existing = await getDirectoryWithETag(ehrId)

  if (existing) {
    // Directory exists — normalize (re-add _type fields) then merge and PUT
    const body = mergeIntoDirectory(existing.folder as RawFolder, studyId, visitType, versionUid)
    await ehrbaseFetch(`/ehr/${ehrId}/directory`, {
      method: 'PUT',
      headers: { 'If-Match': existing.versionUid },
      body: JSON.stringify(body),
    })
  } else {
    // No directory yet — POST to create
    const body = buildDirectory(studyId, visitType, versionUid)
    await ehrbaseFetch(`/ehr/${ehrId}/directory`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  }
}

async function getDirectoryWithETag(ehrId: string): Promise<{ folder: object; versionUid: string } | null> {
  try {
    const response = await ehrbaseFetch(`/ehr/${ehrId}/directory`)
    const eTag = response.headers.get('ETag') ?? ''
    const folder = await response.json() as { uid?: { value?: string } }
    const versionUid = eTag.replace(/^W\/"|^"|"$/g, '') || folder.uid?.value || ''
    if (!versionUid) return null
    return { folder, versionUid }
  } catch {
    return null
  }
}

export async function getDirectory(ehrId: string): Promise<object | null> {
  const result = await getDirectoryWithETag(ehrId)
  return result?.folder ?? null
}

function mergeIntoDirectory(
  existing: RawFolder,
  studyId: string,
  visitType: VisitType,
  versionUid: string
): object {
  // Normalize first so all _type fields are present, then find/create the right folders
  const dir = normalizeFolder(existing) as {
    folders?: { name: { value: string }; folders?: { name: { value: string }; folders?: { name: { value: string }; items?: object[] }[] }[] }[]
  }

  const encounters = dir.folders?.find(f => f.name.value === 'Encounters')
  if (!encounters) return buildDirectory(studyId, visitType, versionUid)

  let studyFolder = encounters.folders?.find(f => f.name.value === studyId)
  if (!studyFolder) {
    studyFolder = {
      _type: 'FOLDER', name: { _type: 'DV_TEXT', value: studyId },
      archetype_node_id: 'openEHR-EHR-FOLDER.generic.v1', folders: [],
    } as typeof studyFolder
    encounters.folders = encounters.folders ?? []
    encounters.folders.push(studyFolder!)
  }

  let visitFolder = studyFolder!.folders?.find(f => f.name.value === visitType)
  if (!visitFolder) {
    visitFolder = {
      _type: 'FOLDER', name: { _type: 'DV_TEXT', value: visitType },
      archetype_node_id: 'openEHR-EHR-FOLDER.generic.v1', items: [],
    } as typeof visitFolder
    studyFolder!.folders = studyFolder!.folders ?? []
    studyFolder!.folders.push(visitFolder!)
  }

  visitFolder!.items = visitFolder!.items ?? []
  visitFolder!.items.push(folderRef(versionUid))

  return dir
}
