# JeevRaksha 2.0 Architecture

## Source-of-truth principle

JeevRaksha 2.0 uses one domain architecture. Legacy `RoleRecord` collections are retained only where an older role screen still requires a compatibility projection. First-class domain models and the canonical `Case` are authoritative for clinical workflow state.

```text
Web / Offline Capture / IVR simulator / WhatsApp simulator / IoT ingest
                              |
                              v
                         HealthEvent
                              |
                              v
                Canonical Case JR-YYYY-######
                              |
              +---------------+----------------+
              |                                |
              v                                v
  Fingerprint / Baseline / Risk         Evidence / Timeline
              |                                |
              +---------------+----------------+
                              v
                    Veterinarian verification
                              |
                  +-----------+-----------+
                  |                       |
                  v                       v
          Para-vet field work            Treatment
                  |                       |
                  v                       v
          Sample / custody               AMU
                  |                       |
                  v                       v
          Laboratory Result         Withdrawal / MRL
                  |                       |
                  +-----------+-----------+
                              v
                         Follow-up
                              |
        +---------------------+---------------------+
        v                                           v
Government surveillance/GIS                  Dealer food safety
```

## Canonical case lifecycle

The status enum and transition graph live in `backend/src/services/v2/caseService.js`. `transitionCase()` is the only intended writer of canonical `Case.status`.

Supported statuses are:

`REPORTED`, `TRIAGED`, `ASSIGNED`, `FIELD_REVIEW`, `SAMPLE_REQUESTED`, `SAMPLE_COLLECTED`, `LAB_PENDING`, `LAB_RESULT`, `VERIFIED`, `CONTAINMENT`, `TREATMENT`, `FOLLOW_UP`, `RECOVERED`, `CLOSED`.

Not every case must visit every status. Invalid role/status combinations and invalid transitions are rejected.

Case IDs are allocated through an atomic MongoDB `Counter` and use `JR-YYYY-######`. Sample/lab/treatment/follow-up identifiers are case-scoped and use the same atomic allocator.

## Laboratory state authority

Sample collection, laboratory receipt, testing and publication are handled by `sampleService`. Any operation that advances the Case lifecycle invokes `transitionCase()`; the service does not directly set `Case.status`.

Field custody:
- Para-veterinary worker/System: collect and dispatch/transfer.
- Laboratory/System: receive, begin processing/testing and publish results.
- Dealer/Farmer: no laboratory mutation rights.

The old `/api/laboratory/records/{samples|tests|results}` replacement API returns `CANONICAL_LAB_WORKFLOW_REQUIRED`; it cannot become a second clinical source of truth.

## Intelligence

The risk pipeline is hybrid decision support: deterministic rules + available health/symptom evidence + rolling statistical signals + disease knowledge + optional adapter signals. A low-evidence/model-unavailable path remains `INCONCLUSIVE`. Disease candidates are preliminary and do not equal diagnosis.

The current repository does not contain a validated deployable disease-risk model contract or validated CV model. Those adapters fail safely and are integration-ready.

## Geographic intelligence

The v2 GIS layer reads canonical stored geography/GeoJSON and supports case/cluster/containment aggregation. Government data is jurisdiction-scoped. Cluster terminology represents a potential/suspected concentration, not an automatically confirmed outbreak. The final heat-map UI is deliberately deferred.

## Food safety

Clinical treatment is first-class. For antimicrobial treatment, the existing AMU artifact evaluates antimicrobial-use context; the MRL artifact evaluates withdrawal/residue context. Withdrawal cannot default to zero or `SAFE` when reference data is missing. The Dealer receives food-safety/procurement state rather than unrestricted clinical history.

## Offline and channels

Offline Farmer health capture uses an IndexedDB queue plus `clientSubmissionId`; backend idempotency returns the existing canonical record on retry. It is not a claim that the whole website works offline.

IVR and WhatsApp simulators/adapters feed the common capture/case pipeline. Simulator endpoints are restricted to System Authority. No live external connectivity is claimed unless corresponding credentials/provider integration are configured and validated.
