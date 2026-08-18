# ADNOC LogistiQ — Offshore Logistics Operations Platform

A fully interactive **no-backend** demo application for ADNOC Logistics & Services, showcasing an end-to-end offshore logistics workflow across 14 personas and 10 interconnected screens.

## 🚀 Quick Start with Docker

```bash
# Build
docker build -t adnoc-logistiq:latest .

# Run on port 3001
docker run -d -p 3001:80 --name adnoc-logistiq adnoc-logistiq:latest

# Open
open http://localhost:3001
```

## 🧑‍💻 Dev Mode (requires Node.js 18+)

```bash
npm install
npm run dev
# → http://localhost:5173
```

## 🗺️ 10-Step Demo Script

| Step | Persona | Screen | Power Move |
|------|---------|--------|------------|
| 0 | Ops Manager (PER-OPS) | Command Center | KPI tiles, AI alerts, live audit feed |
| 1 | Planner (PER-PLN) | Demand Planning | Submit DEM-2026-1027 |
| 2 | Approver (PER-APR) | My Approvals | 1-click Approve → KPI counter drops |
| 3 | Supply Supervisor (PER-SUP) | Supply Base | CCU-26001 Compliance Hold banner |
| 4 | HSE Inspector (PER-HSE) | Inspection Queue | Pass re-inspection → hold cleared |
| 5 | Voyage Planner (PER-VSL) | Voyage Planning | Release blocked 🔒 until CCU cleared |
| 6 | Jetty Foreman (PER-JTY) | Jetty Operations | Start work order + update tonnage |
| 7 | Marine Ops (PER-MAR) | Live Marine Map | Simulate AIS ping → voyage advances |
| 8 | Billing Clerk (PER-BIL) | Billing Workbench | Validate & submit invoice |
| 9 | Finance (PER-FIN) | Commercial Approvals | Approve + Post to SAP (1.2s sim) |

## 🏗️ Architecture

- **Frontend**: React 18 + Vite + TypeScript + Tailwind CSS
- **State**: Zustand store with `applyTransition` workflow engine
- **Data**: 4,000-line synthetic seed JSON — no backend required
- **Deploy**: Multi-stage Docker (Node 20 build → nginx serve)

## ⚠️ Data Notice

All data is **synthetic/demo only**. No real ADNOC operational, vessel-position, commercial or confidential data is included.
