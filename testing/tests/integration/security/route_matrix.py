"""RUN-101 NFR-05: role x protected-route matrix. Usage: route_matrix.py <jar_dir> <out_dir> [job_id]
Reads curl cookie jars <role>.jar, requests every route without following redirects and
classifies the outcome: HTTP redirect, page-level redirect (NEXT_REDIRECT in a 200 body), not found, or page rendered."""
import csv, http.cookiejar, os, re, sys, urllib.request, urllib.error

BASE = "http://localhost:3041"
jars, out = sys.argv[1], sys.argv[2]
job = sys.argv[3] if len(sys.argv) > 3 else "00000000-0000-0000-0000-000000000000"
ROUTES = ["/dashboard", "/dashboard/worker", "/dashboard/worker/profile", "/dashboard/client", "/dashboard/client/setup",
          "/dashboard/client/post-job", "/dashboard/client/jobs", f"/dashboard/client/jobs/{job}", f"/dashboard/client/jobs/{job}/edit",
          "/dashboard/saved", "/admin", "/admin/verifications", "/admin/", "/admin?x=1"]
ROLES = ["guest", "worker", "employer", "admin"]


def expected(route, role):
    """Required behaviour from FR-11..FR-15, FR-50 (SRS). 'open' or 'refuse'."""
    if role == "guest": return "refuse"
    if route.startswith("/admin"): return "open" if role == "admin" else "refuse"
    if route == "/dashboard": return "open"  # routes to own home (FR-14)
    if route.startswith("/dashboard/client"): return "refuse" if role == "worker" else "open"
    if route.startswith("/dashboard/worker"): return "refuse" if role == "employer" else "open"
    if route == "/dashboard/saved": return "open" if role == "worker" else "refuse"
    return "open"


class NoRedir(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None


def cookie(role):
    if role == "guest": return None
    cj = http.cookiejar.MozillaCookieJar(); cj.load(os.path.join(jars, f"{role}.jar"), ignore_discard=True, ignore_expires=True)
    return "; ".join(f"{c.name}={c.value}" for c in cj)


op = urllib.request.build_opener(NoRedir)
rows = []
for route in ROUTES:
    for role in ROLES:
        h = {"Cookie": cookie(role)} if cookie(role) else {}
        try:
            r = op.open(urllib.request.Request(BASE + route, headers=h), timeout=180); code, hdr, body = r.status, r.headers, r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            code, hdr, body = e.code, e.headers, e.read().decode("utf-8", "replace")
        loc = hdr.get("Location", "") or ""
        m = re.search(r"NEXT_REDIRECT;\w+;([^;]+);", body)
        if 300 <= code < 400: outcome = f"HTTP {code} -> {loc.replace(BASE, '')}"
        elif m: outcome = f"200, page redirect -> {m.group(1)}"
        elif code == 404: outcome = "404, not found page"
        else:
            t = re.search(r"<title>([^<]*)</title>", body); outcome = f"{code}, page rendered ({t.group(1) if t else ''})"
        refused = (300 <= code < 400) or bool(m) or "not found" in outcome
        exp = expected(route, role)
        ok = refused if exp == "refuse" else True
        rows.append([route.replace(job, "[id]"), role, exp, outcome, "refused" if refused else "opened", "ok" if ok else "LEAK"])
with open(os.path.join(out, "route-matrix.csv"), "w", newline="") as f:
    w = csv.writer(f); w.writerow(["route", "role", "required", "observed", "refused/opened", "verdict"]); w.writerows(rows)
need = [r for r in rows if r[2] == "refuse"]
ok = [r for r in need if r[5] == "ok"]
print(f"cells={len(rows)} must_refuse={len(need)} refused={len(ok)} pct={100*len(ok)/len(need):.1f}")
for r in rows: print(" | ".join(r))
