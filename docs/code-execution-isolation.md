# Code Execution Isolation — Options and Recommendation (OD-2)

**Status:** Recommendation issued — **decision remains the owner's** (OD-2 open)
**Parent documents:** [`PRODUCT_SPEC.md`](./PRODUCT_SPEC.md) §9 (OD-2) · [`dsa-engineering-lab-mvp.md`](./dsa-engineering-lab-mvp.md) §5.5, §11 · [`learning-methodology.md`](./learning-methodology.md) S3
**Question:** Where and how does user-submitted Python execute before a verdict is trusted?
**Last updated:** 2026-11-14

---

## 1. Why this decision exists

Any learning stage that requires a **verified** coding result (see the approved cycle in [`learning-methodology.md`](./learning-methodology.md)) can only be evidenced by executed tests. Without execution, every "accepted" is a language model's opinion — and the current submission path already fails open to a fabricated pass (Lab doc G2). This decision sets the security boundary for that execution, and therefore what the product may honestly claim.

It also gates: hosted deployment (a runner that can't contain hostile code must stay loopback-only), multi-language support, and any future multi-user mode.

---

## 2. Constraints the choice must respect

| Constraint | Source | Effect |
|---|---|---|
| Single user, local-first, loopback-only today | PRODUCT_SPEC §8 | No network adversary yet; a compromised runner means local data loss, not a tenant breach |
| Free-tier-first | D7 / T9 | Recurring fees need justification; local compute is free |
| FastAPI needs a persistent disk | D4 / T8 | The service cannot run on Vercel functions; a Linux host is the eventual deployment target |
| Python only for the MVP | Lab §4 | Multi-language isolation is not a requirement yet |
| Firm time/memory limits | Lab §5.5 | The verdict model needs deterministic `time_limit` / `memory_limit` outcomes |
| Provider replaceable, contract-first | D8 / architecture §7 | The runner must sit behind one interface so the adapter can change without touching routers |

---

## 3. The three options

### A. Process isolation (local subprocess)

Child `python -I` process per test, minimal environment, temporary working directory, CPU/file-size limits, wall-clock kill of the process group, captured and truncated output.

### B. Containerised worker

The same harness inside a container (podman/docker) with no network, read-only root filesystem, tmpfs workdir, and cgroup memory/CPU limits. One long-lived worker service, or one container per submission.

### C. Hosted judge (Judge0 / Piston / similar)

Send source + tests to a third-party execution API and map its response to a verdict.

---

## 4. Measured evidence (this machine, not vendor claims)

Environment: macOS **26.5.2** (arm64), host Python 3.9.6, backend venv Python 3.11.14, `sandbox-exec` present at `/usr/bin/sandbox-exec`.

| Probe | Result | Consequence |
|---|---|---|
| `sandbox-exec` available and functional | ✅ ran a venv Python under a profile | Seatbelt is usable **today** on this OS |
| Seatbelt `(deny network*)` | ✅ `PermissionError: Operation not permitted` on a TCP connect | Network egress denied for child code |
| Seatbelt `(deny file-write*)` | ✅ writes to `$HOME` and to `/tmp` denied | Filesystem is protected from user code |
| Seatbelt `(allow file-write* (subpath …))` with a `/var/...` path | ❌ still denied | **Gotcha:** the allow must use the **real** path (`/private/var/...`); `/var` is a symlink |
| Seatbelt with the `/private` realpath | ✅ temp write allowed, home write denied | A narrow writable workdir is achievable |
| Seatbelt + `subprocess` spawn | ✅ child process ran | Process creation is **not** blocked by default; a fork bomb must be limited by other means |
| `RLIMIT_CPU = 1s` | ✅ process killed, exit code **152** (SIGXCPU) | CPU time is enforceable |
| `RLIMIT_NPROC = 40` | ✅ spawn blocked immediately (`BlockingIOError`) | Child-process explosion is bounded |
| `RLIMIT_FSIZE = 1MB`, write 5MB | ✅ write failed (`OSError`) | Output/file growth is bounded |
| `RLIMIT_AS = 256MB` then allocate 1GB | ❌ `setrlimit` raises `ValueError: current limit exceeds maximum limit`; 1GB then allocates fine | **Memory limits cannot be set this way on macOS** |
| `RLIMIT_DATA = 256MB` | ❌ same `ValueError` | No address-space limit on Darwin via Python |
| `sandbox-exec` deprecation | ⚠️ man page: "sandbox-exec is **DEPRECATED**" | Undocumented, deprecated, but present; a future macOS could remove it |
| Container runtime | `podman 6.1.1` installed; machine **openbot** (libkrun, 4 vCPU, 6 GiB RAM, 60 GiB disk) **never started**; `colima 0.10.1` installed but stopped; Docker Desktop not installed | Option B is available with no new licence, but needs a VM boot plus image pull — **I did not boot it** |
| `python -I` isolated mode | ✅ runs | Baseline import-path isolation |

**The single most important finding:** on macOS, RLIMIT-based memory enforcement does not work from Python. Any option that promises a memory cap on this host needs either an external RSS watchdog or a Linux container.

---

## 5. Option-by-option assessment

### A. Process isolation

**Strengths:** zero cost, no VM, starts in milliseconds, trivial to test locally, and — with seatbelt — demonstrably blocks network and filesystem writes on this machine.

**Weaknesses:** no cgroup-style memory limit (verified above); seatbelt is deprecated and undocumented; process creation is allowed (needs `RLIMIT_NPROC` plus a watchdog); a determined attacker with local code execution is a different threat class than an accidental infinite loop; and the isolation does not exist at all on a Linux server unless a different mechanism (nsjail/firejail/container) is added.

**Honest framing:** this protects against *bad code*, not against a *hostile user with local access*. For a single-user local app, bad code is the realistic risk.

### B. Containerised worker

**Strengths:** real memory and CPU limits via cgroups; no host filesystem or network; reproducible across macOS and the eventual Linux host; the same image runs in production.

**Weaknesses:** requires booting the podman/libkrun VM (6 GiB allocated), pulling an image, and a slower edit-run loop; container startup per test adds latency unless a worker pool is used; a socket into a container runtime is itself a privilege boundary that must be designed carefully; disk cost on the laptop.

**Cost:** software $0 (podman is free; Docker Desktop Personal is also $0, Pro $11/user/month). Engineering: initial image + worker + health/cleanup, plus developer workflow changes.

### C. Hosted judge

**Vendor facts as of November 2026 (verify before committing):**

| Provider | Free allowance | Paid entry | Notes |
|---|---|---|---|
| **Judge0 Cloud** | **None** — "Basic" is pay-per-use at **$0.0017/submission** (RapidAPI) | **€27/month** for 2,000 submissions/day; **$44.99/month** on RapidAPI; €0.001/submission beyond quota | One submission = one run with one expected output, so **each test case is a billed submission** |
| **Judge0 self-hosted (CE, GPL-3.0)** | Free software | You pay for a Linux VPS | Requires namespaces/cgroups — cannot run on macOS natively or on serverless |
| **Piston (public API)** | **Whitelist-only since 15 Feb 2026** — non-whitelisted keys get HTTP 401 | Self-host: MIT, Docker required | Public free endpoint is no longer an option |
| **OnlineCompiler.io** | 100,000 runs/month, commercial use | $10/month for 150,000 | Vendor publishes this comparison itself — treat as vendor-sourced |
| **Codapi cloud** | 1,000 runs/month | $5/month for 5,000 | No judging/verdict support |
| **JDoodle** | 20 runs/day (~600/month) | $10/month for 1,000/day | Too small for verified grading |
| **OneCompiler** | 100 credits total | $1 per 2,000 credits | Not a fit |

**Cost math that matters:** verified grading multiplies executions. A 10-test problem is 10 executions per submission. At a modest 30 submissions/day that is **~300 executions/day ≈ 9,000/month** — comfortably inside OnlineCompiler's free tier, but **over Judge0's free allowance (which is zero)** and inside its €27/month Pro tier. Self-hosting Judge0 on a small VPS is roughly $5–10/month, but adds a Linux box to patch and secure.

**Weaknesses beyond cost:** user code and test data leave the machine (privacy), the product gains a hard runtime dependency on a third party, latency is network-bound, and free tiers change (Piston's did, in February 2026). This sits awkwardly with "free-tier-first" *and* with a local-first product.

---

## 6. Recommendation

**Option A for the local MVP, hardened, behind an adapter — with a hard gate that Option B is required before any remote or multi-user exposure.**

Why not jump straight to B: the product is single-user and loopback-only; booting a 6 GiB VM to grade a two-sum solution is real complexity for a threat that does not exist yet, and the adapter makes the switch mechanical later. Why not C: the free-tier-first principle and local-first data posture both point away from shipping user code to a third party, and Piston's whitelist change shows how quickly "free" evaporates.

**The hardening is not optional, because plain `subprocess` is not isolation:**

1. `sandbox-exec` profile: deny network, deny all file writes except one `.realpath()`-resolved temp workdir, deny `process-fork` (belt-and-braces with `RLIMIT_NPROC`).
2. Limits: `RLIMIT_CPU`, `RLIMIT_FSIZE`, `RLIMIT_NPROC`, plus a wall-clock timeout that kills the **process group** (`start_new_session=True`, `os.killpg`).
3. **Memory watchdog:** poll RSS of the child every ~50 ms, kill above cap, emit `memory_limit`. This is the only way to enforce memory on macOS (verified) and must be stated as approximate.
4. Code delivered on **stdin**, `-I -B`, minimal env, no provider keys, no inherited cwd.
5. Output caps (e.g. 64 KB stdout, 32 KB stderr) enforced while reading, not after.
6. Prompt isolation unchanged: the LLM never decides a verdict and receives failures only as labelled untrusted data.

**Hard gate (write this into the release checklist):** the moment the service is reachable from another machine — hosted demo, shared environment, or second user — the runner must be Option B. Seatbelt is a macOS-only, deprecated courtesy, not a security boundary for a server.

---

## 7. Concrete setup for the recommended option

| Piece | Concrete value |
|---|---|
| Interpreter | `voice-learning-ai/backend/runner/harness.py`, launched as `<venv python> -I -B harness.py` |
| Profile | `(version 1)(allow default)(deny network*)(deny file-write*)(allow file-write* (subpath "<realpath of workdir>"))(deny process-fork)` |
| Workdir | `tempfile.mkdtemp()` then `os.path.realpath()`; removed after each run |
| Environment | `PYTHONHASHSEED=0`, `PYTHONDONTWRITEBYTECODE=1`, `PATH` empty, no app env |
| Time | CPU 2 s soft / 3 s hard; wall clock 4 s; `runtime_ms` measured around the child |
| Memory | Proposed 256 MB cap via RSS watchdog (probe interval 50 ms) |
| Processes | `RLIMIT_NPROC` 32 |
| Output | stdout 64 KB, stderr 32 KB, then truncate with a marker |
| Transport | JSON on stdin (`{function_name, args}`), single JSON line on stdout (`{result}` or `{error}`) |
| Verdicts | `compile_error` (SyntaxError on load) · `runtime_error` · `time_limit` (exit 152/wall clock) · `memory_limit` (watchdog) · `wrong_answer` · `partial` · `passed` |
| Fallback when seatbelt is absent | Run without seatbelt but **refuse** to grade in any non-loopback deployment; log the degraded mode |
| Required tests | infinite loop; `while True: fork()`; 1 GB allocation; `sys.exit(0)`; huge print; open `~/.ssh/id_rsa`; TCP connect; `os.remove`; 10 MB file write; syntax error |

**Estimated effort (my estimate, not measured):** 1–2 engineering days for runner + watchdog + the test matrix, because the harness protocol and the sandbox profile are small and the verdict mapping already exists in the Lab design.

---

## 8. Cost comparison for this product

Assumptions: single user, Python only, ~10 tests per problem, 10–30 submissions/day ≈ **3,000–9,000 executions/month**.

| Option | Recurring cash | One-off effort | Hidden cost |
|---|---|---|---|
| **A. Process isolation** | **$0** | ~1–2 days | macOS-only protection; memory cap approximate; revisit before hosting |
| **B. Container worker** | **$0** software (podman) | ~3–5 days | 6 GiB VM always on during dev; image upkeep; slower loop; still needs a Linux story for production |
| **C. Hosted judge (Judge0 Cloud)** | **€27/mo (~€324/yr)** or $44.99/mo via RapidAPI; nothing free | ~2–3 days | User code leaves the machine; quota cliffs; vendor dependency |
| **C′. Self-hosted Judge0/Piston** | VPS ~$5–10/mo + patching | ~2–4 days | You now operate a security-sensitive service |
| **C″. OnlineCompiler.io free tier** | $0 up to 100k runs/mo | ~2 days | Third-party data flow; vendor-published numbers; free-tier risk |

For a local single-user MVP, A is the only option that costs nothing, adds no VM, and keeps code on the machine — **provided** the macOS limitations are documented in the UI and the hosted gate is enforced.

---

## 9. What each option cannot do (stated plainly)

- **A:** cannot contain a hostile local attacker, cannot enforce memory natively on macOS (watchdog only), depends on a deprecated Apple facility, and provides no isolation on Linux servers.
- **B:** cannot run without a VM on this laptop, and container-runtime access is itself a privileged surface.
- **C:** cannot guarantee availability, cost, or data locality; free tiers can vanish (Piston, February 2026).

---

## 10. Residual risks and decision triggers

| Risk | Mitigation | Trigger to revisit |
|---|---|---|
| `sandbox-exec` removed in a future macOS | Detect at startup; degrade to limits+watchdog and warn; keep adapter | Startup detects absence |
| Memory watchdog misses a fast allocation | Hard wall-clock + RSS sampling; accept approximation and label it | Any OOM observed on the host |
| User runs destructive code locally | Deny writes; keep DB outside the workdir; run as the same user but with FS denial | Any write-denial bypass found |
| Product becomes hosted or multi-user | **Mandatory** switch to B | First non-loopback deployment |
| Second language added | Container (B) becomes necessary for reproducible toolchains | Any `language != python` |

---

## 11. What would make me change this recommendation

- Owner wants a hosted demo **before** a Linux environment exists → implement B first.
- Owner judges "untrusted local user" a real threat (e.g. shared laptop) → B.
- Memory-limit accuracy matters more than setup cost → B.
- Multi-language support enters the MVP → B.

---

## 12. Status

**OD-2 remains open.** This document recommends A+ (hardened process isolation) for the local MVP with a mandatory move to B before any remote exposure. It does not implement anything, and it does not decide on the owner's behalf. To close OD-2, the owner needs to accept or reject:

1. Hardened process isolation for the local MVP (seatbelt + limits + RSS watchdog).
2. The hard gate: container isolation before any hosted or multi-user use.
3. Approximate (watchdog-based) memory limits on macOS, labelled as approximate in the UI.
