# Mx · Module name

- module: Mx
- owner: Peer A or B
- reviewed-by:
- source: lib/actions/…, lib/validations/…, app/…
- basis: SRS sections / requirement IDs this module covers

One paragraph: what this module does and anything a tester should know first.

## Test conditions

What to test, before deciding how. One line each, traced to a requirement.

| Condition | Req | Technique(s) |
|---|---|---|
| Title length must be 5–80 characters | VR-xx | BVA |

## Test cases, one section per technique

Use only the sections you need, in this order. Each section has its own table; every row in it uses that technique. Keep the column layout identical in every table.

### Columns
`| ID | Req | Technique | Level | Input / steps | Expected | Auto |`

## Equivalence partitioning (EP)

Partitions: list each valid and invalid class first, then one case per class.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-Mx-01 | VR-xx | EP | Unit | category = "Plumbing" (valid class) | Accepted | tests/unit/x.test.js |

## Boundary value analysis (BVA)

Boundaries: name the range for each input, then 3-value cases (min−1, min, min+1, max−1, max, max+1).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-Mx-02 | VR-xx | BVA | Unit | title = 4 chars | Rejected on `title` | tests/unit/x.test.js |

## Decision table (DT)

The decision table (conditions × rules → actions) goes here, then one case per rule.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|

## State transition (ST)

States and allowed transitions go here (list or diagram), then one case per valid transition plus invalid ones.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|

## Use case (UC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|

## Error guessing (EG)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|

## Security (SEC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|

Other sections when needed, same layout: Smoke (SMOKE), Exploratory (EXP), Performance (PERF), White-box (WB).

## Notes

Decision tables, state diagrams or assumptions the cases above depend on.
