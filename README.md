# XamX

**A secure examination operations platform, from question preparation to candidate submission.**

XamX brings examination teams into one workspace to prepare and review papers, coordinate centres, manage trustee approvals, release encrypted exam packages, monitor delivery, and investigate integrity incidents. Role-based workspaces help each participant focus on the work assigned to them.

> **Project status:** XamX is an actively developed project. The browser demo uses synthetic data by default. Read [Deployment and verification status](#deployment-and-verification-status) and the [security limitations](#security-and-limitations) before using it with real examinations.

## Product screenshots

### Operations dashboard

The central authority dashboard summarizes the selected examination, release readiness, centre activity, lifecycle progress, compliance checks, and recommended next steps.

![XamX examination operations dashboard](docs/images/xamx-command-centre.png)

### Sign-in and role workspaces

Choose a workspace to see its role-specific workflow. Live deployments authenticate against the configured backend identity; the local demo uses synthetic accounts.

![XamX role selection and sign-in](docs/images/xamx-login.png)

<details>
<summary>More XamX screens</summary>

| Secure release | Investigator workspace |
| --- | --- |
| ![Trustee approvals and release status](docs/images/xamx-secure-release.png) | ![Investigation operations dashboard](docs/images/xamx-investigator.png) |

</details>

## What XamX does

The platform models an examination lifecycle with distinct responsibilities and checkpoints:

1. **Prepare** — manage question-bank workflows and generate candidate papers against configured constraints.
2. **Review fairness** — inspect paper fairness reports before continuing the lifecycle.
3. **Coordinate centres** — allocate papers, support blind A/B/C selection, and track centre readiness.
4. **Protect distribution** — prepare encrypted centre packages and record signed assignment commitments.
5. **Authorize release** — collect independent trustee approvals and enforce the configured quorum and scheduled release gate.
6. **Deliver exams** — provide a centre-local candidate experience, including supported offline operation.
7. **Audit and investigate** — review integrity records, compliance checks, and leak-investigation evidence.

The repository includes a React web application and Python services/modules for the examination API, paper engine, release workflows, integrity records, offline centre operation, time release, and leak intelligence. An optional local Ethereum development chain can anchor integrity records.

## Workspaces

| Workspace | Typical tasks |
| --- | --- |
| Exam Authority | Examination lifecycle, paper generation, fairness, centres, release monitoring, incidents, and compliance |
| Question Setter | Draft, manage, and submit assigned questions |
| Exam Trustee | Review and approve release commitments; inspect approval status and history |
| Centre Superintendent | Centre paper selection, encrypted packages, candidate roster, release, and offline operations |
| Investigator | Evidence review, source attribution, incident intelligence, response recommendations, and integrity records |
| Candidate | Read exam instructions, answer questions, save progress, and submit an examination |
| Platform Maintenance | Separate administrative interface for platform configuration and account governance |

Access is role-scoped in the interface and is expected to be enforced by the backend for live deployments. The local mock environment is for development and demonstration, not a security boundary.

## Run the web demo

### Requirements

- Node.js 22 or later and npm
- Python 3.12 for backend and full-stack development
- Git

### Frontend only

The quickest way to explore the interface is the synthetic-data demo. From the repository root:

```bash
git clone https://github.com/RahulGowda26/XamX.git
cd XamX/frontend
npm ci
cp .env.example .env.local   # optional; the application defaults to mock mode
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). On the sign-in screen, open **Demo Account Directory** to view the synthetic accounts and their demo sign-in details. The directory and quick-switch controls are disabled in live deployment mode.

### Frontend commands

Run these from `frontend/`:

```bash
npm run dev          # Vite development server
npm run lint         # lint the frontend
npm run typecheck    # TypeScript check
npm test             # frontend unit and component tests
npm run build        # production frontend build
npm run test:e2e     # Playwright browser tests
```

For Playwright, install Chromium if a supported system Chrome is not available:

```bash
npx playwright install chromium
```

### Runtime modes

The frontend defaults to `VITE_DATA_MODE=mock` and seeded synthetic fixtures. `frontend/.env.example` documents the development variables. Live mode requires a configured backend and the correct deployment runtime configuration; setting a frontend flag alone does not deploy or secure a live service. See [Deployment](docs/DEPLOYMENT.md) for the supported multi-service setup.

## Run backend services

Install the Python development dependencies from the repository root:

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r backend/requirements-dev.txt
```

For API development, start the central FastAPI application:

```bash
uvicorn backend.api.main:app --reload
```

The API listens on `http://localhost:8000` by default. The full release workflow also involves the centre-local server and independent time service. Follow the [deployment runbook](docs/DEPLOYMENT.md) for configuration, certificates, trustee setup, and service startup. The optional local chain is documented in [blockchain/README.md](blockchain/README.md).

## Architecture at a glance

```text
Browser workspaces (React + TypeScript)
             │
             ▼
Central API ─── Paper engine ─── Fairness and lifecycle checks
   │                                  │
   ├── Release service ◄── trustee approvals + independent time service
   ├── Integrity records ── signed commitments / audit chains / optional chain anchor
   └── Leak intelligence
             │ encrypted centre package
             ▼
Centre-local exam server ─── Candidate exam session
```

Core implementation areas:

- `frontend/` — React, TypeScript, Vite, and Tailwind user interface.
- `backend/api/` — FastAPI application and API composition.
- `backend/paper_engine/` — paper generation and fairness evaluation.
- `backend/release/` and `backend/security/` — approval, encryption, and release workflows.
- `backend/integrity/` — commitments, centre assignment, and audit integrity.
- `backend/leak_intelligence/` — evidence and leak analysis.
- `offline_client/` — centre-local package verification, release, and exam serving.
- `time_service/` — independent time-release service.
- `blockchain/` — optional local development contract for integrity anchoring.
- `docs/` — architecture, API, threat model, testing, and deployment documentation.

The release design uses established cryptographic libraries and primitives, including AES-GCM, X25519, HKDF, and Ed25519. See [Architecture](docs/ARCHITECTURE.md) and [Threat model](docs/THREAT_MODEL.md) for implementation detail and residual risks.

## Testing and quality checks

Frontend checks:

```bash
cd frontend
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Backend tests (from the repository root):

```bash
.venv/bin/pytest -q
```

The full backend suite includes slower integration and scale-simulation tests. Current verification notes and known gaps are tracked in [the handoff log](docs/HANDOFF.md) and [testing guide](docs/TESTING.md).

## Deployment and verification status

The [deployment runbook](docs/DEPLOYMENT.md) describes a TLS-protected, multi-service LAN setup for the central authority, centre server, time service, and trustee signing clients. The project documentation reports single-machine service emulation and automated mock/live-backend acceptance separately from physical device checks.

Physical multi-device operation, target operating systems, and hardware-dependent workflows must be verified in the actual deployment environment. A passing frontend demo or API test does not establish that a real exam deployment is operational. Consult the current status in [docs/HANDOFF.md](docs/HANDOFF.md) before attempting a rehearsal.

## Security and limitations

- The browser demo contains synthetic accounts and exam data. Do not put real candidate information or exam content into demo mode.
- Client-side route checks are not a substitute for backend authorization. Live APIs must enforce identity, role, scope, and lifecycle rules on every protected request.
- Development OTP, biometric, and recovery flows are simulated; they are not real identity verification.
- Browser overlays and capture deterrence do not prevent operating-system screenshots, external cameras, or a compromised device.
- Some deployment components and physical scenarios remain environment-dependent or unverified. The deployment and threat-model documents identify these limitations.
- Trustee approval signing keys can be held on trustee devices; the current documented implementation still has decryption-share custody limitations. Review the deployment runbook before treating the design as production-ready.

## Project documentation

- [Project specification](docs/PROJECT_SPEC.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API contracts](docs/API_CONTRACTS.md)
- [Threat model](docs/THREAT_MODEL.md)
- [Testing and requirements](docs/TESTING.md)
- [Deployment runbook](docs/DEPLOYMENT.md)
- [Current project handoff](docs/HANDOFF.md)

## Contributing

Please read [AGENTS.md](AGENTS.md), [the current handoff](docs/HANDOFF.md), and [the API contracts](docs/API_CONTRACTS.md) before making changes. Keep generated files, credentials, local state, and real exam data out of commits. Run the relevant tests for the area you change.

## License

No license file is currently included. Until the project owner adds one, reuse and redistribution permissions have not been granted.
