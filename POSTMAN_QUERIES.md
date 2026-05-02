# TrialCapture — EHRbase API Postman Reference

**Base URL:** `http://localhost:8080/ehrbase/rest/openehr/v1`  
**Auth:** None (dev mode)  
**Content-Type:** `application/json` unless noted

---

## 1. Status Check

**Verify EHRbase is running**

```
GET http://localhost:8080/ehrbase/rest/status
```

Expected response: `200 OK`
```xml
<status>
  <ehrbase_version>2.11.0</ehrbase_version>
  ...
</status>
```

---

## 2. Template API

### 2.1 Upload Template

```
POST {{base}}/definition/template/adl1.4
Content-Type: application/xml
Body: <contents of trial_encounter.opt>
```

Expected: `201 Created`

### 2.2 List Templates

```
GET {{base}}/definition/template/adl1.4
```

Expected: `200 OK`
```json
[
  {
    "template_id": "trial_encounter",
    "concept": "trial_encounter",
    "archetype_id": "openEHR-EHR-COMPOSITION.encounter.v1"
  }
]
```

---

## 3. EHR API (Participant Management)

### 3.1 Create EHR with Subject ID

Creates a new participant record. Subject ID = trial participant ID e.g. `TRIAL-CARDIO01-001`.

```
POST {{base}}/ehr
Content-Type: application/json
```

Body:
```json
{
  "subject": {
    "external_ref": {
      "id": {
        "_type": "GENERIC_ID",
        "value": "TRIAL-CARDIO01-001",
        "scheme": "trial_participant_id"
      },
      "namespace": "trial_participants",
      "type": "PERSON"
    }
  }
}
```

Expected: `201 Created`
```json
{
  "ehr_id": { "value": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" },
  "system_id": { "value": "local.ehrbase.org" },
  "ehr_status": { ... }
}
```

> Save the `ehr_id.value` — you need it for all subsequent calls.

### 3.2 Get EHR by Subject ID

Look up which EHR belongs to a given trial participant ID.

```
GET {{base}}/ehr?subject_id=TRIAL-CARDIO01-001&subject_namespace=trial_participants
```

Expected: `200 OK` — returns the EHR object including `ehr_id`.

### 3.3 Get EHR by EHR ID

```
GET {{base}}/ehr/{{ehr_id}}
```

Expected: `200 OK`

---

## 4. Composition API (Visit Encounters)

### 4.1 Create Composition (Record a Visit)

```
POST {{base}}/ehr/{{ehr_id}}/composition
Content-Type: application/json
Prefer: return=representation
```

> Without `Prefer: return=representation`, EHRbase returns **204** with the version UID in the `ETag` header (e.g. `ETag: "abc::local.ehrbase.org::1"`). With it, returns **201** with full composition body and `uid.value` field.

Body (Canonical JSON — all 5 required vitals, verified against template example):
```json
{
  "_type": "COMPOSITION",
  "name": { "_type": "DV_TEXT", "value": "Trial Encounter" },
  "archetype_node_id": "openEHR-EHR-COMPOSITION.encounter.v1",
  "archetype_details": {
    "archetype_id": { "value": "openEHR-EHR-COMPOSITION.encounter.v1" },
    "template_id": { "value": "trial_encounter" },
    "rm_version": "1.0.4"
  },
  "language": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "ISO_639-1" }, "code_string": "en" },
  "territory": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "ISO_3166-1" }, "code_string": "GB" },
  "category": {
    "_type": "DV_CODED_TEXT", "value": "event",
    "defining_code": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "openehr" }, "code_string": "433" }
  },
  "composer": { "_type": "PARTY_IDENTIFIED", "name": "Site Coordinator" },
  "context": {
    "_type": "EVENT_CONTEXT",
    "start_time": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
    "setting": {
      "_type": "DV_CODED_TEXT", "value": "primary medical care",
      "defining_code": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "openehr" }, "code_string": "228" }
    }
  },
  "content": [
    {
      "_type": "OBSERVATION",
      "name": { "_type": "DV_TEXT", "value": "Blood pressure" },
      "archetype_node_id": "openEHR-EHR-OBSERVATION.blood_pressure.v2",
      "archetype_details": { "archetype_id": { "value": "openEHR-EHR-OBSERVATION.blood_pressure.v2" }, "rm_version": "1.0.4" },
      "language": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "ISO_639-1" }, "code_string": "en" },
      "encoding": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "IANA_character-sets" }, "code_string": "UTF-8" },
      "subject": { "_type": "PARTY_SELF" },
      "data": {
        "_type": "HISTORY", "name": { "_type": "DV_TEXT", "value": "history" },
        "archetype_node_id": "at0001", "origin": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
        "events": [{
          "_type": "POINT_EVENT", "name": { "_type": "DV_TEXT", "value": "Any event" },
          "archetype_node_id": "at0006", "time": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
          "data": {
            "_type": "ITEM_TREE", "name": { "_type": "DV_TEXT", "value": "blood pressure" },
            "archetype_node_id": "at0003",
            "items": [
              { "_type": "ELEMENT", "name": { "_type": "DV_TEXT", "value": "Systolic" }, "archetype_node_id": "at0004", "value": { "_type": "DV_QUANTITY", "magnitude": 120, "units": "mm[Hg]", "precision": 0 } },
              { "_type": "ELEMENT", "name": { "_type": "DV_TEXT", "value": "Diastolic" }, "archetype_node_id": "at0005", "value": { "_type": "DV_QUANTITY", "magnitude": 80, "units": "mm[Hg]", "precision": 0 } }
            ]
          }
        }]
      }
    },
    {
      "_type": "OBSERVATION",
      "name": { "_type": "DV_TEXT", "value": "Pulse/Heart beat" },
      "archetype_node_id": "openEHR-EHR-OBSERVATION.pulse.v2",
      "archetype_details": { "archetype_id": { "value": "openEHR-EHR-OBSERVATION.pulse.v2" }, "rm_version": "1.0.4" },
      "language": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "ISO_639-1" }, "code_string": "en" },
      "encoding": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "IANA_character-sets" }, "code_string": "UTF-8" },
      "subject": { "_type": "PARTY_SELF" },
      "data": {
        "_type": "HISTORY", "name": { "_type": "DV_TEXT", "value": "history" },
        "archetype_node_id": "at0002", "origin": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
        "events": [{
          "_type": "POINT_EVENT", "name": { "_type": "DV_TEXT", "value": "Any event" },
          "archetype_node_id": "at0003", "time": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
          "data": {
            "_type": "ITEM_TREE", "name": { "_type": "DV_TEXT", "value": "structure" },
            "archetype_node_id": "at0001",
            "items": [
              { "_type": "ELEMENT", "name": { "_type": "DV_TEXT", "value": "Rate" }, "archetype_node_id": "at0004", "value": { "_type": "DV_QUANTITY", "magnitude": 72, "units": "/min", "precision": 0 } }
            ]
          }
        }]
      }
    },
    {
      "_type": "OBSERVATION",
      "name": { "_type": "DV_TEXT", "value": "Body temperature" },
      "archetype_node_id": "openEHR-EHR-OBSERVATION.body_temperature.v2",
      "archetype_details": { "archetype_id": { "value": "openEHR-EHR-OBSERVATION.body_temperature.v2" }, "rm_version": "1.0.4" },
      "language": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "ISO_639-1" }, "code_string": "en" },
      "encoding": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "IANA_character-sets" }, "code_string": "UTF-8" },
      "subject": { "_type": "PARTY_SELF" },
      "data": {
        "_type": "HISTORY", "name": { "_type": "DV_TEXT", "value": "History" },
        "archetype_node_id": "at0002", "origin": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
        "events": [{
          "_type": "POINT_EVENT", "name": { "_type": "DV_TEXT", "value": "Any event" },
          "archetype_node_id": "at0003", "time": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
          "data": {
            "_type": "ITEM_TREE", "name": { "_type": "DV_TEXT", "value": "Tree" },
            "archetype_node_id": "at0001",
            "items": [
              { "_type": "ELEMENT", "name": { "_type": "DV_TEXT", "value": "Temperature" }, "archetype_node_id": "at0004", "value": { "_type": "DV_QUANTITY", "magnitude": 36.8, "units": "Cel", "precision": 1 } }
            ]
          }
        }]
      }
    },
    {
      "_type": "OBSERVATION",
      "name": { "_type": "DV_TEXT", "value": "Pulse oximetry" },
      "archetype_node_id": "openEHR-EHR-OBSERVATION.pulse_oximetry.v1",
      "archetype_details": { "archetype_id": { "value": "openEHR-EHR-OBSERVATION.pulse_oximetry.v1" }, "rm_version": "1.0.4" },
      "language": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "ISO_639-1" }, "code_string": "en" },
      "encoding": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "IANA_character-sets" }, "code_string": "UTF-8" },
      "subject": { "_type": "PARTY_SELF" },
      "data": {
        "_type": "HISTORY", "name": { "_type": "DV_TEXT", "value": "Event Series" },
        "archetype_node_id": "at0001", "origin": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
        "events": [{
          "_type": "POINT_EVENT", "name": { "_type": "DV_TEXT", "value": "Any event" },
          "archetype_node_id": "at0002", "time": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
          "data": {
            "_type": "ITEM_TREE", "name": { "_type": "DV_TEXT", "value": "Tree" },
            "archetype_node_id": "at0003",
            "items": [
              { "_type": "ELEMENT", "name": { "_type": "DV_TEXT", "value": "SpO2" }, "archetype_node_id": "at0006", "value": { "_type": "DV_PROPORTION", "numerator": 98, "denominator": 100, "type": 3 } }
            ]
          }
        }]
      }
    },
    {
      "_type": "OBSERVATION",
      "name": { "_type": "DV_TEXT", "value": "Respiration" },
      "archetype_node_id": "openEHR-EHR-OBSERVATION.respiration.v2",
      "archetype_details": { "archetype_id": { "value": "openEHR-EHR-OBSERVATION.respiration.v2" }, "rm_version": "1.0.4" },
      "language": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "ISO_639-1" }, "code_string": "en" },
      "encoding": { "_type": "CODE_PHRASE", "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "IANA_character-sets" }, "code_string": "UTF-8" },
      "subject": { "_type": "PARTY_SELF" },
      "data": {
        "_type": "HISTORY", "name": { "_type": "DV_TEXT", "value": "history" },
        "archetype_node_id": "at0001", "origin": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
        "events": [{
          "_type": "POINT_EVENT", "name": { "_type": "DV_TEXT", "value": "Any event" },
          "archetype_node_id": "at0002", "time": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
          "data": {
            "_type": "ITEM_TREE", "name": { "_type": "DV_TEXT", "value": "List" },
            "archetype_node_id": "at0003",
            "items": [
              { "_type": "ELEMENT", "name": { "_type": "DV_TEXT", "value": "Rate" }, "archetype_node_id": "at0004", "value": { "_type": "DV_QUANTITY", "magnitude": 16, "units": "/min", "precision": 0 } }
            ]
          }
        }]
      }
    }
  ]
}
```

Expected: `201 Created`  
Response headers contain: `Location: .../composition/{{version_uid}}`  
Response body contains `uid.value` — this is the **version UID** e.g. `abc123::local.ehrbase.org::1`

> Save `uid.value` — needed for GET, PUT, DELETE.

---

### 4.2 Get Composition by Version UID

```
GET {{base}}/ehr/{{ehr_id}}/composition/{{version_uid}}
```

Expected: `200 OK` — returns full composition JSON.

### 4.3 Get Latest Version of a Composition

Replace `::1` with `::latest` at the end of the version UID, OR use:

```
GET {{base}}/ehr/{{ehr_id}}/composition/{{versioned_object_uid}}
```

Where `versioned_object_uid` is the UID without the `::system::version` suffix.

### 4.4 Update Composition (GCP Correction — creates new version)

```
PUT {{base}}/ehr/{{ehr_id}}/composition/{{versioned_object_uid}}
Content-Type: application/json
If-Match: {{version_uid}}
```

Body: same structure as POST but with corrected values.

Expected: `200 OK`  
New `uid.value` ends in `::2` (v2), `::3` (v3), etc.

> The `If-Match` header is required — pass the current version UID. EHRbase rejects the update if the version doesn't match (optimistic locking).

### 4.5 Get All Versions of a Composition

```
GET {{base}}/ehr/{{ehr_id}}/versioned_composition/{{versioned_object_uid}}/version
```

Expected: `200 OK` — list of all versions (v1, v2, v3...).

### 4.6 Delete Composition (Logical Delete)

```
DELETE {{base}}/ehr/{{ehr_id}}/composition/{{preceding_version_uid}}
```

Expected: `204 No Content`  
Data is NOT deleted — EHRbase marks it as deleted and retains full version history (21 CFR Part 11 compliant).

---

## 5. Directory API (Visit Type Organisation)

### 5.1 Create Root Directory

Must be called once per EHR before adding folders.

```
PUT {{base}}/ehr/{{ehr_id}}/directory
Content-Type: application/json
```

Body:
```json
{
  "_type": "FOLDER",
  "name": { "_type": "DV_TEXT", "value": "root" },
  "archetype_node_id": "openEHR-EHR-FOLDER.generic.v1",
  "folders": [
    {
      "_type": "FOLDER",
      "name": { "_type": "DV_TEXT", "value": "Encounters" },
      "archetype_node_id": "openEHR-EHR-FOLDER.generic.v1",
      "folders": []
    }
  ]
}
```

Expected: `201 Created`

### 5.2 File a Composition into a Folder

```
PUT {{base}}/ehr/{{ehr_id}}/directory
Content-Type: application/json
```

Body (adds composition to `/Encounters/CARDIO01/Week 4/`):
```json
{
  "_type": "FOLDER",
  "name": { "_type": "DV_TEXT", "value": "root" },
  "archetype_node_id": "openEHR-EHR-FOLDER.generic.v1",
  "folders": [
    {
      "_type": "FOLDER",
      "name": { "_type": "DV_TEXT", "value": "Encounters" },
      "archetype_node_id": "openEHR-EHR-FOLDER.generic.v1",
      "folders": [
        {
          "_type": "FOLDER",
          "name": { "_type": "DV_TEXT", "value": "CARDIO01" },
          "archetype_node_id": "openEHR-EHR-FOLDER.generic.v1",
          "folders": [
            {
              "_type": "FOLDER",
              "name": { "_type": "DV_TEXT", "value": "Week 4" },
              "archetype_node_id": "openEHR-EHR-FOLDER.generic.v1",
              "items": [
                {
                  "_type": "OBJECT_REF",
                  "id": {
                    "_type": "OBJECT_VERSION_ID",
                    "value": "{{version_uid}}"
                  },
                  "namespace": "local.ehrbase.org",
                  "type": "COMPOSITION"
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

Expected: `200 OK`

### 5.3 Get Directory

```
GET {{base}}/ehr/{{ehr_id}}/directory
```

Expected: `200 OK` — full folder tree.

### 5.4 Get Folder by Path

```
GET {{base}}/ehr/{{ehr_id}}/directory?path=/Encounters/CARDIO01/Week 4
```

Expected: `200 OK` — that specific folder with its composition refs.

---

## 6. Contribution API (GCP Audit Log)

Groups related changes into one audited session. Every save in TrialCapture should be wrapped in a Contribution.

### 6.1 Create Contribution

```
POST {{base}}/ehr/{{ehr_id}}/contribution
Content-Type: application/json
```

Body:
```json
{
  "_type": "CONTRIBUTION",
  "versions": [
    {
      "_type": "ORIGINAL_VERSION",
      "contribution": {
        "id": { "_type": "HIER_OBJECT_ID", "value": "{{contribution_uid}}" },
        "namespace": "local.ehrbase.org",
        "type": "CONTRIBUTION"
      },
      "commit_audit": {
        "_type": "AUDIT_DETAILS",
        "system_id": "local.ehrbase.org",
        "committer": {
          "_type": "PARTY_IDENTIFIED",
          "name": "Site Coordinator"
        },
        "time_committed": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
        "change_type": {
          "_type": "DV_CODED_TEXT",
          "value": "creation",
          "defining_code": {
            "_type": "CODE_PHRASE",
            "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "openehr" },
            "code_string": "249"
          }
        }
      },
      "data": { ... }
    }
  ],
  "audit": {
    "_type": "AUDIT_DETAILS",
    "system_id": "local.ehrbase.org",
    "committer": {
      "_type": "PARTY_IDENTIFIED",
      "name": "Site Coordinator"
    },
    "time_committed": { "_type": "DV_DATE_TIME", "value": "2026-05-01T10:00:00Z" },
    "change_type": {
      "_type": "DV_CODED_TEXT",
      "value": "creation",
      "defining_code": {
        "_type": "CODE_PHRASE",
        "terminology_id": { "_type": "TERMINOLOGY_ID", "value": "openehr" },
        "code_string": "249"
      }
    }
  }
}
```

Expected: `201 Created`

---

## 7. AQL Query API

### 7.1 Get All Encounters for a Participant

```
POST {{base}}/query/aql
Content-Type: application/json
```

Body:
```json
{
  "q": "SELECT c/uid/value, c/context/start_time/value, c/composer/name FROM EHR e CONTAINS COMPOSITION c [openEHR-EHR-COMPOSITION.encounter.v1] WHERE e/ehr_id/value = '{{ehr_id}}' AND c/archetype_details/template_id/value = 'trial_encounter' ORDER BY c/context/start_time/value DESC"
}
```

### 7.2 Get Blood Pressure Values for a Participant

```json
{
  "q": "SELECT c/uid/value, c/context/start_time/value, bp/data[at0001]/events[at0006]/data[at0003]/items[at0004]/value/magnitude AS systolic, bp/data[at0001]/events[at0006]/data[at0003]/items[at0005]/value/magnitude AS diastolic FROM EHR e CONTAINS COMPOSITION c CONTAINS OBSERVATION bp [openEHR-EHR-OBSERVATION.blood_pressure.v2] WHERE e/ehr_id/value = '{{ehr_id}}'"
}
```

### 7.3 Get All Encounters Across All Participants (Sponsor View)

```json
{
  "q": "SELECT e/ehr_id/value, e/ehr_status/subject/external_ref/id/value AS subject_id, c/uid/value, c/context/start_time/value FROM EHR e CONTAINS COMPOSITION c [openEHR-EHR-COMPOSITION.encounter.v1] WHERE c/archetype_details/template_id/value = 'trial_encounter' ORDER BY c/context/start_time/value DESC"
}
```

### 7.4 Get Adverse Events Across All Participants

```json
{
  "q": "SELECT e/ehr_status/subject/external_ref/id/value AS subject_id, c/context/start_time/value, ae/data[at0001]/items[at0002]/value/value AS problem FROM EHR e CONTAINS COMPOSITION c CONTAINS EVALUATION ae [openEHR-EHR-EVALUATION.problem_diagnosis.v1] WHERE c/archetype_details/template_id/value = 'trial_encounter'"
}
```

---

## Postman Environment Variables

Set these as Postman environment variables to reuse across requests:

| Variable | Example Value |
|----------|--------------|
| `base` | `http://localhost:8080/ehrbase/rest/openehr/v1` |
| `ehr_id` | (paste from Create EHR response) |
| `version_uid` | (paste from POST composition response) |
| `versioned_object_uid` | (version_uid without `::system::version` suffix) |

---

## Version UID Anatomy

EHRbase composition UIDs follow this pattern:

```
550e8400-e29b-41d4-a716-446655440000::local.ehrbase.org::1
|___________________________________|  |_______________|  |_|
         versioned_object_uid              system_id      version
```

- `versioned_object_uid` — identifies the composition across all versions
- `::local.ehrbase.org` — the system that created it
- `::1` — version number (increments on each PUT)

For PUT (update): pass `versioned_object_uid` in the URL, full `version_uid` in `If-Match` header.
