# 🎮 STUDENT.EXE — Student Survival Kit

> **An Integrated Daily Decision & Crisis Management System for College Students**  
> *Survive the Semester. Level Up Your Life.*

![Backend](https://img.shields.io/badge/Backend-C99%20(CLI%20%2B%20HTTP%20Server)-blue?style=flat-square)
![Frontend](https://img.shields.io/badge/Frontend-HTML5%20%7C%20CSS3%20%7C%20JavaScript-yellow?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20Linux%20%7C%20macOS-lightgrey?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)
![Hackathon](https://img.shields.io/badge/Mini%20Hackathon-2026-orange?style=flat-square)

---

## 📌 Project Introduction & Problem Statement

College students constantly juggle **attendance cutoffs (75%)**, **upcoming exams**, **assignment deadlines**, **monthly pocket money**, and **shared friend expenses**. Managing these across scattered notes and separate apps leads to missed deadlines, attendance shortages, and end-of-semester panic.

**STUDENT.EXE** solves this by unifying all core student survival workflows into a single **Dual-Mode System**:
1. **Native C Terminal Engine (`backend/student_survival_kit.c`)** — Pure C99 CLI with ANSI colors, binary persistence (`.dat`), and structured JSON export.
2. **Retro-Game Neo-Brutalist Web Dashboard (`frontend/`)** — Interactive browser UI backed by a lightweight **C99 HTTP/REST server (`backend/nexus_server.c`)**.

---

## 🏆 Hackathon Achievement

> *Official felicitation & announcement details will be updated here.*
- **Event:** Mini Hackathon 2026 — UPES Dehradun (B.Tech CSE)
- **Result:** `[Pending Official Announcement]`
- **Track:** Student Productivity & Crisis Management

---

## 📸 Dashboard Screenshots

> *Add your captured UI & terminal screenshots inside `screenshots/` (`dashboard.png`, `panic-mode.png`, `attendance.png`, `finance.png`) to display them here.*

| Command Center / Dashboard | Panic Mode (Crisis Recovery) |
| :---: | :---: |
| ![Dashboard](screenshots/dashboard.png) | ![Panic Mode](screenshots/panic-mode.png) |

| Attendance & Study Hub | Finance Sentinel & Bill Splitter |
| :---: | :---: |
| ![Attendance](screenshots/attendance.png) | ![Finance](screenshots/finance.png) |

---

## 🎥 Demo Video

- **Live Walkthrough Video:** `[Add YouTube / Loom / LinkedIn Video Link Here]`

---

## ✨ Features & Technology Stack

### Core Survival Modules
1. **Command Center (`[1]`):** Unified overview of remaining monthly budget, overall attendance percentage, and active danger alerts.
2. **Finance Sentinel (`[2]`):** Categorized expense tracking (`Food`, `Academics`, `Bills`, `Groceries`, `Other`), safe daily spending allowance calculator, and a **Friend Bill Splitter**.
3. **Study Hub (`[3]`):** Exam countdowns with confidence ratings (`1–5`) and task/lab deadline tracking (`urgent`, `normal`, `low`).
4. **Attendance Tracker (`[4]`):** Per-subject **75% cutoff** monitor, **safe bunks** calculator, and **consecutive classes needed** recovery calculator.
5. **Daily Quests (`[5]`):** Gamified daily student missions with rewards and completion tracking.
6. **🚨 Panic Mode (`[6]`):** Emergency diagnostic protocol that scans attendance (`< threshold`), imminent exams (`<= 3 days`), daily budget deficit (`<= Rs. 100/day`), and urgent assignments (`<= 1 day`) to output prioritized recovery directives.
7. **Profile Setup Wizard (`[7]`):** Configure student name, SAP ID, university, program, and monthly budget.
8. **Persistence & JSON Export (`[8]`):** Binary state saving (`survival_data_<SAP>.dat`) and structured JSON export (`data_<SAP>.json`).

### Technology Stack
- **Backend / Core Engine:** C99 (`student_survival_kit.c`, `nexus_server.c` with Winsock2/POSIX sockets, `cgi-bin/nexus_api.c`)
- **Frontend UI:** HTML5, CSS3 (Retro-Game Neo-Brutalist theme), Vanilla JavaScript (`index.html`, `style.css`, `app.js`)
- **Data Storage & Exchange:** C Binary File I/O (`.dat`), Text Auth (`credentials.txt`), Structured JSON (`data_<SAP>.json`)

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    U["Student / User"] --> FE["Frontend Dashboard (frontend/index.html, app.js, style.css)"]
    U --> CLI["Native C CLI (backend/student_survival_kit.c)"]
    FE <-->|"HTTP / JSON API"| SRV["C99 REST Server (backend/nexus_server.c)"]
    SRV --> STORE["Binary & JSON Store (.dat / .json / credentials.txt)"]
    CLI --> STORE
    CLI --> PANIC["Panic Mode Crisis Engine"]
    SRV --> PANIC
```

- **Data Structures:** `Subject`, `Expense`, `Friend`, `Exam`, `Task`, `Quest`, `StudentData`.
- **Core Algorithms:** Strict 75% attendance recovery (`calc_consecutive_needed`), safe bunk allowance (`calc_safe_bunks`), daily burn-rate (`calc_safe_daily_limit`), and multi-factor Panic Mode prioritization.
- **Additional Docs:** See [`docs/HACKATHON_VIVA_GUIDE.md`](docs/HACKATHON_VIVA_GUIDE.md) and [`docs/workflow_and_flowchart.html`](docs/workflow_and_flowchart.html).

---

## 🚀 Installation & Running Instructions

### 1. Clone the Repository
```bash
git clone https://github.com/amb3r04/team_student.exe.git
cd team_student.exe
```

### 2. Option A — Run the Native C CLI
**Windows (MinGW / GCC):**
```powershell
cd backend
gcc student_survival_kit.c -o student_survival_kit.exe
.\student_survival_kit.exe
```

**Linux / macOS:**
```bash
cd backend
gcc student_survival_kit.c -o student_survival_kit -lm
./student_survival_kit
```

### 3. Option B — Run the Full Web Dashboard + C99 Server
**Windows (MinGW / GCC):**
```powershell
cd frontend
gcc -std=c99 ..\backend\nexus_server.c -o ..\backend\nexus_server.exe -lws2_32
..\backend\nexus_server.exe
```
*(Or open `frontend/index.html` directly in your browser for standalone frontend mode.)*

---

## 📂 Repository Structure

```text
team_student.exe/
├── backend/
│   ├── student_survival_kit.c   # Native C CLI & Core Survival Kernel (v5.0)
│   ├── nexus_server.c           # C99 HTTP/REST Server for Web UI
│   └── cgi-bin/
│       └── nexus_api.c          # CGI API handler
├── frontend/
│   ├── index.html               # Retro Neo-Brutalist Dashboard UI
│   ├── style.css                # Design tokens & layout styles
│   └── app.js                   # Client logic, state & API integration
├── assets/                      # Pixel art, sprites, icons & presentation assets
├── screenshots/                 # Dashboard & terminal screenshots
├── docs/
│   ├── HACKATHON_VIVA_GUIDE.md  # Full technical & viva defense documentation
│   └── workflow_and_flowchart.html
├── README.md                    # Flagship project documentation
├── .gitignore                   # Excludes binaries, .dat, credentials, & secrets
└── LICENSE                      # MIT License
```

---

## 👥 Team Members & Contributions

| Member | Role | Key Contributions |
| :--- | :--- | :--- |
| **Amber** | Frontend & Backend | Core C kernel architecture, C99 REST server, frontend dashboard integration |
| **Arjun** | Frontend, Backend & Presentation | UI/UX implementation, backend survival modules, hackathon presentation & pitch |
| **Bandhan** | Chat Bot | Conversational assistant / chatbot integration & student support |

---

<p align="center">
  <b>ONE STUDENT. MANY CHALLENGES. ONE STUDENT.EXE.</b>
</p>
