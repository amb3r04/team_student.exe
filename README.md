🎮 STUDENT.EXE — Student Survival Kit

An Integrated Daily Decision & Crisis Management System built in C
Survive the Semester. Level Up Your Life.

Language
Kernel
Platform
Project

📖 Overview

College students constantly juggle attendance cutoffs, upcoming exams, assignment deadlines, pocket money, and shared group expenses. Managing everything separately leads to missed deadlines, low attendance, and last-minute stress.

STUDENT.EXE (student_survival_kit.c) brings all of these together into a single, terminal-based Student Survival System written in C—complete with ANSI colorized HUDs, binary & JSON file persistence, and an emergency Panic Mode crisis analyzer.

✨ Core Modules
Key	Module	What It Does
[1]	Command Center	Unified dashboard overview showing budget status, overall attendance, and active danger alerts.
[2]	Finance Sentinel	Tracks monthly budget, categorized expenses (Food, Academics, Bills, Groceries, Other), safe daily spending allowance, and a Friend Bill Splitter.
[3]	Study Hub	Manages exam countdowns with confidence ratings (1–5) and tracks lab/assignment tasks by priority (urgent, normal, low).
[4]	Attendance Tracker	Monitors the 75% attendance cutoff per subject, calculates safe bunks remaining, and computes consecutive classes needed to recover.
[5]	Daily Quests	Gamified daily student missions with rewards and completion tracking.
[6]	🚨 PANIC MODE	Emergency Crisis Recovery Protocol that scans all modules and outputs prioritized action directives.
[7]	Profile Setup Wizard	Configures student name, SAP ID, university, program, and monthly budget (pre-seeded with UPES B.Tech CSE Fresher defaults).
[8]	Save & Export	Persists session state to binary (survival_data_<SAP>.dat) and exports structured data to data_<SAP>.json.
🚨 How Panic Mode Works

When everything hits at once, Panic Mode runs an automated diagnostic across your student telemetry:

Attendance Crisis Check — Flags any subject below its cutoff threshold (default 75%) and calculates the exact number of consecutive classes you must attend with zero bunks.
Imminent Exam Check — Flags exams with <= 3 days left along with your confidence rating (1–5).
Financial Deficit Check — Triggers an alert if your safe daily allowance drops to <= Rs. 100.00/day.
Urgent Assignment Check — Flags incomplete tasks due in <= 1 day.
🛠️ C Concepts & Architecture

student_survival_kit.c is built using core C programming concepts:

Structures (typedef struct): Subject, Expense, Friend, Exam, Task, Quest, and the master StudentData container.
Arrays: Fixed-capacity arrays for subjects (MAX_SUBJECTS 8), expenses (MAX_EXPENSES 30), exams (MAX_EXAMS 8), tasks (MAX_TASKS 15), friends (MAX_FRIENDS 8), and quests (MAX_QUESTS 5).
Functions: Modularized views (show_command_center, show_finance_sentinel, show_study_hub, show_attendance_tracker, show_daily_quests, show_panic_mode) and calculation helpers.
File Handling:
credentials.txt — Student login & registration (fopen, fscanf, fprintf, fclose).
survival_data_<SAP>.dat — Binary persistence (fwrite, fread).
data_<SAP>.json — Structured JSON export (fprintf).
Math & Logic: Safe daily burn rate, bunk allowance formula, and consecutive recovery class calculations.
Cross-Platform Terminal UI: ANSI escape codes with automatic Windows Virtual Terminal Processing (ENABLE_VIRTUAL_TERMINAL_PROCESSING) and POSIX support.
🚀 Getting Started
Prerequisites
A C compiler such as GCC (MinGW on Windows, or gcc/clang on Linux/macOS).
Compile & Run

Linux / macOS:

bash
gcc student_survival_kit.c -o student_survival_kit -lm
./student_survival_kit

Windows (PowerShell / CMD with MinGW):

powershell
gcc student_survival_kit.c -o student_survival_kit.exe
.\student_survival_kit.exe
First-Time Login
Choose Register from the authentication menu and enter your Name, SAP ID, and Password.
Your profile is initialized with default semester data, which you can customize anytime via [7] Configure UPES Fresher Setup / Profile.
Use [8] (or [0] Logout) to save your progress to .dat and .json.
📂 Repository Structure
text
team_student.exe/
├── student_survival_kit.c   # Main C source file (v5.0 Kernel)
└── README.md                # Project documentation
👥 Team STUDENT.EXE
Amber — Frontend, Backend
Arjun — Frontend, Backend, Presentation
Bandhan — Chat Bot

ONE STUDENT. MANY CHALLENGES. ONE STUDENT.EXE.
