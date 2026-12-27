# WB-xx · functionName (file path)

- function: `functionName` in `lib/actions/x.js` (build: git hash)
- reviewed-by:
- related cases: TC-Mx-nn … (the path cases below also go in the module's design file)

## Code with numbered nodes

Paste the function. Number each statement block and decision.

## Control-flow graph

```mermaid
flowchart TD
  N1[1 entry] --> D1{2 condition}
  D1 -- true --> N3[3 ...]
  D1 -- false --> N4[4 ...]
```

## Cyclomatic complexity

Convention: each simple condition inside `&&` / `||` counts as one decision, and each `catch` counts as one.

| Method | Working | V(G) |
|---|---|---|
| Decisions + 1 | … | |
| Edges − nodes + 2 | E = …, N = … | |

The two methods must agree. If they don't, the graph is wrong.

## Independent paths

| Path | Nodes | Input that forces it | Expected | Test case |
|---|---|---|---|---|
| P1 | 1-2-3 | … | … | TC-Mx-nn |

## Coverage achieved

From `npx vitest run --coverage` (attach the HTML in evidence/).

| Metric | Covered / total | % |
|---|---|---|
| Statement | | |
| Branch | | |

Unreachable or untestable branches, and what would need mocking to reach them:
