# WB-201 · updateWorkerProfile (lib/actions/worker-actions.js)

- module: M3
- owner: Muhammad Gulfam Afzal
- reviewed-by: Ahmad Hassan, 2026-12-27
- function: updateWorkerProfile (lib/actions/worker-actions.js, build cf034ab)
- related cases: TC-M3-201 to TC-M3-219 (path cases, below). Black-box cases for the same action are in `M3-worker-profile.md`.
- tests: `testing/tests/unit/wb-201-update-worker-profile.test.js` · run: RUN-450

`updateWorkerProfile(prevState, formData)` is the one server action that creates and edits a worker profile. It checks the session and role, validates the fields with `WorkerProfileSchema`, applies the CNIC image rules (required on create, both-or-none on edit), saves new images through `saveCnicImages`, decides whether verification is reset, upserts the row and cleans up image files. `lib/actions/worker-actions.js` is unchanged between cf034ab and the testing HEAD, so the analysis is of build cf034ab.

## Code with numbered nodes

Node numbers are in `[n]`; `D` marks a decision, `C` a call whose exception goes to a `catch` (the catch is the decision). Every simple condition of `&&` / `||` is its own node, and so is each ternary.

```js
export async function updateWorkerProfile(prevState, formData) {
  const session = await auth();                                              // [1]
  if (!session?.user?.id)                                                    // [2] D
    return { error: "Please sign in again." };                               // [3]
  if (session.user.role !== 'WORKER')                                        // [4] D
    return { error: "Only worker accounts can update a worker profile." };   // [5]
  const skills = text(formData, "skills").split(',')...;                     // [6]
  const validated = WorkerProfileSchema.safeParse({ ...fields, skills });    // [6]
  if (!validated.success)                                                    // [7] D
    return { error: "Please fix the highlighted fields.", fieldErrors };     // [8]
  const existing = await db.workerProfile.findUnique(...);                   // [9]
  const oldImages = parseImages(existing?.cnicImages);                       // [9]
  const frontFile = formData.get("cnicFront"); const backFile = ...;         // [9]
  const newUpload = hasFile(frontFile)                                       // [10] D
                 || hasFile(backFile);                                       // [11] D
                 //  newUpload = true [12]   /   newUpload = false [13]
  if (newUpload                                                              // [14] D
      && !(hasFile(frontFile)                                                // [15] D
      && hasFile(backFile)))                                                 // [16] D
    return { error: "Upload both sides of the CNIC together.", ... };        // [17]
  if (!newUpload                                                             // [18] D
      && !oldImages)                                                         // [19] D
    return { error: "Both sides of the CNIC are required.", ... };           // [20]
  let newImages = null;                                                      // [21]
  try {
    if (newUpload)                                                           // [22] D
      newImages = await saveCnicImages(userId, frontFile, backFile);         // [23] C
  } catch (error) {
    if (error instanceof UploadError)                                        // [24] D
      return { error: error.message, fieldErrors: { cnicFront: ... } };      // [25]
    console.error(...); return { error: "Images could not be saved. ..." };  // [26]
  }
  const identityChanged = !existing                                          // [27] D
    || newUpload                                                             // [28] D
    || existing.fullName !== validated.data.fullName                         // [29] D
    || existing.cnicNumber !== validated.data.cnicNumber;                    // [30] D
    //  identityChanged = true [31]   /   identityChanged = false [32]
  const data = { ...validated.data,
    cnicImages: JSON.stringify(newImages                                     // [33] D
                               || oldImages),                                // [34]
    ...(identityChanged                                                      // [35] D
        ? { isVerified: false, rejectionReason: null } : {}) };              // [36]
  try {
    await db.workerProfile.upsert({ where, update: data, create });          // [37] C
  } catch (error) {
    await deleteImages(newImages);                                           // [38]
    if (error?.code === 'P2002') {                                           // [39] D
      const field = String(error.meta?.target                                // [40] D
                           || '')                                            // [41]
        .includes('cnic')                                                    // [42] D
          ? 'cnicNumber'                                                     // [43]
          : 'phoneNumber';                                                   // [44]
      return { error: "This CNIC or phone number is already used ...", ...}; // [45]
    }
    console.error(...); return { error: 'Profile could not be saved. ...' }; // [46]
  }
  if (newImages)                                                             // [47] D
    await deleteImages(oldImages);                                           // [48]
  revalidatePath("/dashboard/worker"); revalidatePath("/workers");           // [49]
  return { success: identityChanged                                          // [50] D
    ? "Profile saved and sent for verification. ..."                         // [51]
    : "Profile updated. Your verification status did not change." };        // [52]
                                                                             // [53] return
}                                                                            // [54] exit
```

Not counted as decisions: optional chaining (`?.`) used only for null-safe reads (lines 11, 24, 38, 55, 56, 59), and the `.map` / `.filter(Boolean)` callbacks on line 15 (separate functions, no branch in this function). V8 still counts some of these as branches; see the coverage section.

## Control-flow graph

<p class="fig-title"><strong>Part 1 · nodes 1–21: session, role, validation and image-presence checks</strong></p>

```mermaid
flowchart TD
  N1[1 session = auth] --> D2{2 no session id?}
  D2 -- T --> N3[3 return sign in again]
  D2 -- F --> D4{4 role != WORKER?}
  D4 -- T --> N5[5 return only workers]
  D4 -- F --> N6[6 parse skills, safeParse]
  N6 --> D7{7 validation failed?}
  D7 -- T --> N8[8 return fieldErrors]
  D7 -- F --> N9[9 findUnique, parseImages, get files]
  N9 --> D10{10 hasFile front?}
  D10 -- T --> N12[12 newUpload = true]
  D10 -- F --> D11{11 hasFile back?}
  D11 -- T --> N12
  D11 -- F --> N13[13 newUpload = false]
  N12 --> D14{14 newUpload?}
  N13 --> D14
  D14 -- T --> D15{15 hasFile front?}
  D14 -- F --> D18{18 not newUpload?}
  D15 -- T --> D16{16 hasFile back?}
  D15 -- F --> N17[17 return upload both sides]
  D16 -- T --> D18
  D16 -- F --> N17
  D18 -- T --> D19{19 no oldImages?}
  D18 -- F --> N21[21 newImages = null, try]
  D19 -- T --> N20[20 return both sides required]
  D19 -- F --> N21
  N21 --> C21([continued in Part 2 at node 21])
  N3 --> X[54 exit]
  N5 --> X
  N8 --> X
  N17 --> X
  N20 --> X
```

<p class="fig-title"><strong>Part 2 · nodes 21–54: image saving, identity change, upsert and error handling</strong></p>

```mermaid
flowchart TD
  C21([from Part 1]) --> N21[21 newImages = null, try]
  N21 --> D22{22 newUpload?}
  D22 -- T --> C23{23 saveCnicImages throws?}
  D22 -- F --> D27{27 no existing?}
  C23 -- ok --> D27
  C23 -- throw --> D24{24 UploadError?}
  D24 -- T --> N25[25 return upload error message]
  D24 -- F --> N26[26 return images could not be saved]
  D27 -- T --> N31[31 identityChanged = true]
  D27 -- F --> D28{28 newUpload?}
  D28 -- T --> N31
  D28 -- F --> D29{29 fullName changed?}
  D29 -- T --> N31
  D29 -- F --> D30{30 cnicNumber changed?}
  D30 -- T --> N31
  D30 -- F --> N32[32 identityChanged = false]
  N31 --> D33{33 newImages truthy?}
  N32 --> D33
  D33 -- T --> D35{35 identityChanged?}
  D33 -- F --> N34[34 use oldImages]
  N34 --> D35
  D35 -- T --> N36[36 add isVerified false, reason null]
  D35 -- F --> C37{37 upsert throws?}
  N36 --> C37
  C37 -- ok --> D47{47 newImages?}
  C37 -- throw --> N38[38 deleteImages newImages]
  N38 --> D39{39 code P2002?}
  D39 -- T --> D40{40 meta.target truthy?}
  D39 -- F --> N46[46 return could not be saved]
  D40 -- T --> D42{42 includes cnic?}
  D40 -- F --> N41[41 use empty string]
  N41 --> D42
  D42 -- T --> N43[43 field = cnicNumber]
  D42 -- F --> N44[44 field = phoneNumber]
  N43 --> N45[45 return duplicate error]
  N44 --> N45
  D47 -- T --> N48[48 deleteImages oldImages]
  D47 -- F --> N49[49 revalidatePath x2]
  N48 --> N49
  N49 --> D50{50 identityChanged?}
  D50 -- T --> N51[51 sent for verification]
  D50 -- F --> N52[52 status did not change]
  N51 --> N53[53 return success]
  N52 --> N53
  N25 --> X[54 exit]
  N26 --> X
  N45 --> X
  N46 --> X
  N53 --> X
```

The graph is drawn in two parts for readability. Node 21 and the exit node 54 appear in both parts but are one node each; the connector shapes are not nodes. All counts below (N = 54, E = 78) refer to the single graph.


## Cyclomatic complexity

Convention: each simple condition inside `&&` / `||` counts as one decision, each ternary as one, and each `catch` as one.

Decisions (25): `if` on lines 11, 12, 21 (nodes 2, 4, 7) = 3 · line 27 `||` (10, 11) = 2 · line 30 `&&` (14, 15, 16) = 3 · line 31 `&&` (18, 19) = 2 · line 35 `if` (22) = 1 · catch on line 36 (23) = 1 · line 37 `if` (24) = 1 · line 43 `||` (27, 28, 29, 30) = 4 · line 46 `||` (33) = 1 · line 47 ternary (35) = 1 · catch on line 52 (37) = 1 · line 55 `if` (39) = 1 · line 56 `||` (40) and ternary (42) = 2 · line 63 `if` (47) = 1 · line 67 ternary (50) = 1.

| Method | Working | V(G) |
|---|---|---|
| Decisions + 1 | 3 + 2 + 3 + 2 + 1 + 1 + 1 + 4 + 1 + 1 + 1 + 1 + 2 + 1 + 1 = 25 decisions; 25 + 1 | 26 |
| Edges − nodes + 2 | N = 54 (25 decision nodes, 28 process/return nodes, 1 exit). E = 25 × 2 + 28 × 1 = 78 (each decision has 2 out-edges, each other node except the exit has 1). 78 − 54 + 2 | 26 |

Both methods give **V(G) = 26**.

## Independent paths

V(G) = 26 is the size of a basis for the graph, but many decisions test a value that an earlier decision already fixed, so not every basis path can be executed. Feasibility was checked by simulating the graph for every combination of the abstract inputs (session none / worker / employer; fields valid or not; front and back file present or not; no profile / profile with images / profile without images; name and CNIC changed or not; image save ok / UploadError / I/O error; upsert ok / P2002 with CNIC target / P2002 with phone target / P2002 without target / other error). That gives 33 distinct feasible paths covering all 78 edges, and the rank of their edge vectors is **19**. So 19 feasible paths are linearly independent and 26 − 19 = 7 basis dimensions can only be reached by infeasible paths. These are the correlations that cause it:

- Node 18 (`!newUpload`) repeats node 14: 14 F → 18 F and 14 T → 16 T → 18 T are impossible.
- Nodes 15, 16 repeat 10, 11 on the same files: 10 T → 15 F, and 10 F → 11 T → 16 T are impossible.
- Node 22 and node 28 repeat `newUpload`: 18 T → 19 F → 22 T, 22 T → 23 ok → 28 F are impossible.
- Nodes 33 and 47 test `newImages`, which is truthy exactly when 23 succeeded: 22 F → 33 T, 23 ok → 33 F, 23 ok → 47 F, 22 F → 47 T are impossible.
- Nodes 35 and 50 both test `identityChanged`, fixed by 31 / 32: 31 → 35 F, 32 → 35 T, 31 → 50 F, 32 → 50 T are impossible.

The 19 paths below were chosen greedily (each one raises the rank by 1), starting from the most common edit (P11) and flipping one decision at a time where the code allows it. Node lists omit the exit node 54.

| Path | Nodes | Input that forces it | Expected | Test case |
|---|---|---|---|---|
| P1 | 1-2-3 | `auth()` returns null | Refused, nothing read or saved | TC-M3-201 |
| P2 | 1-2-4-5 | Session role JOB_PROVIDER | Refused, nothing saved | TC-M3-202 |
| P3 | 1-2-4-6-7-8 | Worker; phoneNumber "0300" | Rejected, error on phoneNumber, nothing saved | TC-M3-203 |
| P4 | 1-2-4-6-7-9-10-12-14-15-16-17 | Profile with images; only cnicFront (valid PNG) | Not saved; both sides demanded | TC-M3-204 |
| P5 | 1-2-4-6-7-9-10-11-12-14-15-17 | Profile with images; only cnicBack (valid JPG) | Not saved; both sides demanded | TC-M3-205 |
| P6 | 1-2-4-6-7-9-10-11-13-14-18-19-20 | No profile; no files | Not saved; both image fields required | TC-M3-206 |
| P7 | …-10-12-14-15-16-18-21-22-23-24-25 | Both files; front 5 MB + 1 byte (also: back with HTML content typed image/png) | Not saved; FR-19 message; nothing written | TC-M3-207 |
| P8 | …-10-12-14-15-16-18-21-22-23-24-26 | Both files valid; `writeFile` fails (ENOSPC) for the back file | Not saved; the front file written is deleted (FR-20) | TC-M3-208 |
| P9 | …-10-12-14-15-16-18-21-22-23-27-31-33-35-36-37-47-48-49-50-51-53 | No profile; both files valid; upsert ok | Saved, not verified, image paths in the private folder | TC-M3-209 |
| P10 | …-23-27-28-31-33-35-36-37-47-48-49-50-51-53 | Verified profile with images; both files valid; same name and CNIC | Saved, reset to not verified, old files deleted | TC-M3-210 |
| P11 | 1-2-4-6-7-9-10-11-13-14-18-19-21-22-27-28-29-30-32-33-34-35-37-47-49-50-52-53 | Verified profile with images; no files; only bio differs | Saved, status kept, images kept | TC-M3-211 |
| P12 | …-22-27-28-29-31-33-34-35-36-37-47-49-50-51-53 | As P11 but fullName changed | Saved, reset to not verified | TC-M3-212 |
| P13 | …-22-27-28-29-30-31-33-34-35-36-37-47-49-50-51-53 | Rejected profile; cnicNumber changed | Saved, not verified, reason cleared | TC-M3-213 |
| P14 | …-30-32-33-34-35-37-38-39-46 | As P11; upsert rejects code P1001 | Not saved, error, stored images untouched | TC-M3-214 |
| P15 | …-23-27-28-31-33-35-36-37-38-39-46 | As P10; upsert rejects | Not saved; the two new files deleted, old kept (FR-20) | TC-M3-215 |
| P16 | …-29-31-33-34-35-36-37-38-39-46 | As P12; upsert rejects | Not saved, error, nothing deleted | TC-M3-216 |
| P17 | …-32-33-34-35-37-38-39-40-42-43-45 | As P11; P2002 with `meta.target` "WorkerProfile_cnicNumber_key" | Not saved; error next to cnicNumber | TC-M3-217 |
| P18 | …-32-33-34-35-37-38-39-40-42-44-45 | As P11; P2002 with `meta.target` "WorkerProfile_phoneNumber_key" | Not saved; error next to phoneNumber | TC-M3-218 |
| P19 | …-32-33-34-35-37-38-39-40-41-42-44-45 | As P11; P2002 for a duplicate CNIC in the Prisma 7.4.1 + MariaDB adapter shape (`meta.driverAdapterError`, no `target`) | Not saved; error next to cnicNumber | TC-M3-219 |

## White-box (WB)

Expected results quote the SRS where it defines the behaviour. Where it does not (exact wording of the session, role, image-pairing and save-failure messages; Q-09), the expected text is **the documented behaviour of the code**, marked "(code)".

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M3-201 | FR-16, NFR-05 | WB | Unit | P1: `auth()` returns null; valid form | Refused: error "Please sign in again." (code); `findUnique` and `upsert` not called (no data change) | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-202 | FR-16, NFR-05, BR-02 | WB | Unit | P2: session role JOB_PROVIDER; valid form | Refused: error "Only worker accounts can update a worker profile." (code); nothing read or saved | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-203 | FR-18, VR-11 | WB | Unit | P3: worker; phoneNumber = "0300", other fields valid | Rejected; `fieldErrors` holds phoneNumber only; nothing read or saved | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-204 | FR-19 | WB | Unit | P4: existing profile with images; only cnicFront (valid PNG) uploaded | Not saved ("if one side is replaced both must be uploaded"); error "Upload both sides of the CNIC together." (code); no file written | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-205 | FR-19 | WB | Unit | P5: existing profile with images; only cnicBack (valid JPG) uploaded | Not saved; error "Upload both sides of the CNIC together." (code); no file written | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-206 | FR-19, FR-17 | WB | Unit | P6: no profile yet; valid fields; no images | Not saved ("Both CNIC images are required for a new profile"); errors on cnicFront and cnicBack | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-207 | FR-19 | WB | Unit | P7: (a) front JPG of 5 × 1024 × 1024 + 1 bytes, back valid PNG; (b) front valid PNG, back = HTML text typed image/png | (a) "Upload JPG or PNG images up to 5 MB each." (on cnicFront); (b) "The file is not a real JPG or PNG image."; no file written, nothing saved | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-208 | FR-20 | WB | Unit | P8: both images valid; `writeFile` rejects (ENOSPC) for the back file only | Not saved; error "Images could not be saved. Please try again." (code); the front file written in this request is deleted ("If the profile cannot be saved, the new images shall be deleted") | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-209 | FR-17, FR-19, FR-20, FR-21, BR-09 | WB | Unit | P9: no profile; valid fields; valid PNG front and JPG back; upsert ok | Saved once by userId with `isVerified: false`, `rejectionReason: null` (pending); both images written under `secure_uploads`, not `public`; stored paths `<user>/front-*.png`, `<user>/back-*.jpg`; success "Profile saved and sent for verification. …" (code) | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-210 | FR-21, BR-09, FR-20 | WB | Unit | P10: verified profile with images A; upload two new valid images; name and CNIC unchanged | Saved with `isVerified: false` (image change resets status); new paths stored; old files A deleted ("old images shall be deleted after they are replaced") | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-211 | FR-21, FR-17 | WB | Unit | P11: verified profile with images; no files; only bio changed | Saved; `isVerified` and `rejectionReason` not in the update ("Changing other fields keeps the status"); stored image paths unchanged; no file written or deleted; "Profile updated. Your verification status did not change." (code) | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-212 | FR-21, BR-09 | WB | Unit | P12: verified profile; fullName "Ali Raza" → "Ali Raza Khan"; no files | Saved with `isVerified: false`, `rejectionReason: null`; images unchanged | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-213 | FR-21, BR-09, FR-76 | WB | Unit | P13: rejected profile (reason "Blurry image"); cnicNumber changed; no files | Saved with `isVerified: false`, `rejectionReason: null` (Rejected → Pending) | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-214 | FR-20 | WB | Unit | P14: plain edit (as P11); upsert rejects with code P1001 | Not saved; error "Profile could not be saved. Please try again." (code), no success; stored images not deleted; no revalidate | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-215 | FR-20 | WB | Unit | P15: as P10 (two new images written); upsert rejects | Not saved; exactly the two new files are deleted; old images kept | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-216 | FR-21, FR-20 | WB | Unit | P16: as P12 (name change, reset prepared); upsert rejects | Not saved; error "Profile could not be saved. Please try again." (code); no file deleted | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-217 | BR-03, FR-18 | WB | Unit | P17: plain edit; upsert rejects P2002 with `meta.target` "WorkerProfile_cnicNumber_key" | Not saved; "This CNIC or phone number is already used by another worker." (code); field error on cnicNumber only | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-218 | BR-03, FR-18 | WB | Unit | P18: plain edit; upsert rejects P2002 with `meta.target` "WorkerProfile_phoneNumber_key" | Not saved; same message; field error on phoneNumber only | tests/unit/wb-201-update-worker-profile.test.js |
| TC-M3-219 | BR-03, FR-18 | WB | Unit | P19: plain edit; upsert rejects P2002 for a duplicate CNIC in the shape @prisma/client 7.4.1 + @prisma/adapter-mariadb produce: `meta = { modelName, driverAdapterError: { cause: { kind: "UniqueConstraintViolation", constraint: { index: "WorkerProfile_cnicNumber_key" } } } }`, no `target` | Not saved; field error on cnicNumber only (the duplicate value is the CNIC; error "next to its field") | tests/unit/wb-201-update-worker-profile.test.js |

## Coverage achieved

From RUN-450: `npx vitest run tests/unit/wb-201-update-worker-profile.test.js --coverage --coverage.reportOnFailure --coverage.include='../lib/actions/worker-actions.js'` (V8). `--coverage.reportOnFailure` is needed because two tests fail and Vitest otherwise skips the report. Evidence: `evidence/RUN-450-coverage-summary.png`, `evidence/RUN-450-vitest-output.png`.

| Metric | Covered / total | % |
|---|---|---|
| Statement | 43 / 43 | 100% |
| Branch | 40 / 40 | 100% |
| Line | 34 / 34 | 100% |
| Function | 2 / 2 (the action and the `.map` callback on line 15) | 100% |

V8 counts branch outcomes by its own rules (the 40 is not the same unit as the 50 decision outcomes of the graph). The 19 paths also take both outcomes of all 25 graph decisions, so decision coverage of the graph is 50 / 50 as well.

Unreachable or untestable branches, and what would need mocking to reach them:
- No branch of the function is unreachable: every edge of the graph is on at least one of the 19 executed paths.
- 7 basis paths of V(G) = 26 are infeasible (correlated decisions listed under *Independent paths*); no input or mock can execute them without changing the code.
- Mocks needed: `auth()` (no session, wrong role), `db.workerProfile.findUnique` (no profile, profile with or without images, verified or rejected), `db.workerProfile.upsert` (P2002 in both shapes, other error). Node 26 (non-UploadError from `saveCnicImages`) needs `fs/promises.writeFile` (or `mkdir`) to reject. `lib/uploads.js` runs for real, so the FR-19 type, size and signature checks are the app's own; only the `server-only` import guard is stubbed.

## Notes

- Two paths fail against the SRS: TC-M3-208 (FR-20, same root cause as DEF-402, now confirmed by execution) and TC-M3-219 (BR-03 / FR-18, new DEF-450; confirms static finding SR-405).
- Image error placement (DEF-404): TC-M3-207 (b) puts the bad file on the back side but checks only the message, because for workers FR-18 covers VR-10 to VR-17 and FR-19 gives no field. The code returns the back-file error under `cnicFront` (lines 30 and 37), as DEF-404 already notes for the worker action.
- TC-M3-204 and 205 check that the save is refused, not on which field the "both sides" error sits, for the same reason.
