# STUDENT.EXE â€” COMPLETE HACKATHON & VIVA DEFENSE GUIDE
## Designed for UPES B.Tech CSE Freshers | 1st-Year C Programming Hackathon

---

# 1. EXECUTIVE SUMMARY & ELEVATOR PITCH

### What is STUDENT.EXE?
**STUDENT.EXE** is an all-in-one Student Survival & Productivity System built specifically for first-year engineering students (B.Tech CSE at UPES Dehradun). It solves the three biggest everyday crises freshers face:
1. **Attendance Crisis:** Strict 75% cutoff calculation with exact consecutive recovery classes formula.
2. **Financial Scarcity:** Dynamic safe daily spending allowance and hostel roommate bill splitter.
3. **Academic Overwhelm:** Exam countdown with confidence ratings, lab assignment deadlines, and a unified emergency **Panic Mode**.

### The Dual-Mode Architecture (Your Big Selling Point)
The project demonstrates **real-world systems engineering in pure C99**:
- **Mode 1: Native C Terminal Application (`student_survival_kit.c` -> `nexus_cli.exe`)**
  Runs 100% in the command line using standard ANSI C, interactive menus, and **File Handling** (`fopen`, `fread`, `fwrite`, `fprintf`, `fscanf`).
- **Mode 2: Modern Web Interface (`index.html`, `app.js`, `style.css`)**
  A retro-game neo-brutalist dashboard that visualizes the exact same data exported by the C engine.
- **The Bridge:** The C program computes all mathematical models and exports persistent student data files (`data_68743.json` and `survival_data_68743.dat`) using standard C File Handling!

---

# 2. SYLLABUS JUSTIFICATION (HOW TO DEFEND YOUR C CODE)

When the evaluator asks: *"What concepts of C have you used?"*, present this exact table:

| Syllabus Module | Where & How It Is Used in Code |
| :--- | :--- |
| **Data Types & Variables** | `int` (attendance, days), `float` (budget, balances), `char` arrays (names, descriptions). |
| **Control Structures** | `if-else` cascades for threshold checks; `switch-case` for module navigation. |
| **Loops** | `for` loops iterating through subjects, expenses, tasks; `while` loops for interactive menus. |
| **Arrays & Strings** | 1D arrays of structs; `<string.h>` functions: `strcpy()`, `strlen()`, `strcmp()`, `memset()`. |
| **Structures (`struct`)** | `typedef struct` defining `Subject`, `Expense`, `Friend`, `Exam`, `Task`, `Quest`, and `StudentData`. |
| **Functions** | Modular decomposition: math calculation functions, view functions, file handlers. |
| **Pointers** | File pointers (`FILE *fp`), passing struct pointers (`Subject *s`) for clean memory access. |
| **File Handling** | **Text File I/O:** `fscanf()` & `fprintf()` for user authentication (`credentials.txt`).<br>**Binary File I/O:** `fwrite()` & `fread()` for fast offline struct serialization (`survival_data_<sap>.dat`).<br>**Export File I/O:** `fprintf()` writing formatted JSON (`data_<sap>.json`) for the web viewer. |

---

# 3. MATHEMATICAL ALGORITHMS EXPLAINED

### Algorithm 1: Attendance Recovery Formula (Strict 75% Cutoff)
- **Problem:** If a student has attended $A$ classes out of $T$ total held, and their attendance percentage $P = \frac{A}{T} \times 100 < 75\%$, how many consecutive upcoming classes $x$ must they attend with **zero bunks** to reach the 75% cutoff?
- **Mathematical Derivation:**
  $$\frac{A + x}{T + x} \ge \frac{75}{100} = \frac{3}{4}$$
  $$4(A + x) \ge 3(T + x)$$
  $$4A + 4x \ge 3T + 3x$$
  $$x \ge 3T - 4A$$
  In general for any threshold $C\%$ (where $C = 75$):
  $$\frac{A + x}{T + x} \ge \frac{C}{100} \implies 100A + 100x \ge CT + Cx \implies (100 - C)x \ge CT - 100A$$
  $$x = \left\lceil \frac{C \cdot T - 100 \cdot A}{100 - C} \right\rceil$$
- **C Implementation in `student_survival_kit.c`:**
  ```c
  int calc_consecutive_needed(int attended, int total, int threshold) {
      float num = (float)(threshold * total - 100 * attended);
      float den = (float)(100 - threshold);
      if (num <= 0) return 0;
      return (int)ceilf(num / den);
  }
  ```

---

### Algorithm 2: Safe Bunks Available (When Attendance $\ge 75\%$)
- **Problem:** If $P \ge 75\%$, how many classes $b$ can the student safely miss without falling below 75%?
- **Mathematical Derivation:**
  $$\frac{A}{T + b} \ge \frac{C}{100} \implies 100A \ge C(T + b) = CT + Cb \implies Cb \le 100A - CT$$
  $$b = \left\lfloor \frac{100 \cdot A - C \cdot T}{C} \right\rfloor$$
- **C Implementation:**
  ```c
  int calc_safe_bunks(int attended, int total, int threshold) {
      float val = (float)(100 * attended - threshold * total) / (float)threshold;
      if (val < 0) return 0;
      return (int)floorf(val);
  }
  ```

---

### Algorithm 3: Dynamic Safe Daily Allowance
- **Problem:** Fixed daily allowances lead to students running out of money before the end of the month.
- **Formula:**
  $$\text{Total Spent} = \sum_{i=1}^{n} \text{Expense}_i$$
  $$\text{Remaining Balance} = \text{Monthly Budget} - \text{Total Spent}$$
  $$\text{Days Remaining} = \text{Total Days in Month} - \text{Current Day} + 1$$
  $$\text{Safe Daily Allowance} = \frac{\text{Remaining Balance}}{\text{Days Remaining}}$$
- **C Implementation:**
  ```c
  float calc_safe_daily_limit(void) {
      float remaining = g_student.monthly_budget - calc_total_spent();
      int days_left = g_student.days_in_month - g_student.current_day + 1;
      if (days_left <= 0) days_left = 1;
      float daily = remaining / (float)days_left;
      return (daily > 0.0f) ? daily : 0.0f;
  }
  ```

---

### Algorithm 4: Panic Mode Crisis Decision Matrix
Instead of just showing raw data, Panic Mode cross-evaluates **4 risk dimensions** in priority order:
1. **Priority 1 (Debarment Risk):** Any subject where attendance $< 75\%$.
   - Output: Directive to attend exact calculated consecutive classes.
2. **Priority 2 (Academic Failure Risk):** Any upcoming exam where $\text{days\_left} \le 3$ and $\text{confidence} < 3/5$.
   - Output: Emergency revision protocol prioritizing PYQs (Previous Year Questions).
3. **Priority 3 (Financial Starvation Risk):** Safe daily allowance $\le \text{Rs. } 100$.
   - Output: Emergency freeze on non-essential spending + debt collection directive.
4. **Priority 4 (Submission Default Risk):** Any uncompleted assignment where $\text{days\_left} \le 1$.
   - Output: Deadline alert to avoid zero marks in continuous evaluation.

---

# 4. FUNCTION-BY-FUNCTION CODE DICTIONARY

Every single function in **`student_survival_kit.c`** explained:

### A. Authentication & File Handling
1. **`int authenticate_student(const char *sap, const char *pass, char *out_name)`**
   - **Purpose:** Verifies student credentials against `credentials.txt`.
   - **How it works:** Opens `credentials.txt` in read mode (`"r"`), uses `fscanf(fp, "%s %s %[^\n]", ...)` in a `while` loop, and compares the SAP ID and password using `strcmp()`. If found, copies the student's name to `out_name` and returns `1`.
2. **`int register_student(const char *name, const char *sap, const char *pass)`**
   - **Purpose:** Registers a new student account.
   - **How it works:** Opens `credentials.txt` in append mode (`"a+"`), appends the new record using `fprintf(fp, "%s %s %s\n", sap, pass, name)`, and closes the file.
3. **`void save_to_binary(const char *filename)`**
   - **Purpose:** Fast binary serialization of the entire student state.
   - **How it works:** Uses `fopen(filename, "wb")` and writes the entire `StudentData` structure in a single block using `fwrite(&g_student, sizeof(StudentData), 1, fp)`.
4. **`int load_from_binary(const char *filename)`**
   - **Purpose:** Loads student state from binary file.
   - **How it works:** Uses `fopen(filename, "rb")` and reads using `fread(&g_student, sizeof(StudentData), 1, fp)`.
5. **`void export_to_json(const char *filename)`**
   - **Purpose:** Generates a formatted JSON file (`data_68743.json`) for the web viewer.
   - **How it works:** Uses `fopen(filename, "w")` and serializes the structs using standard `fprintf()` loops.

### B. Mathematical Engines
6. **`float calc_total_spent(void)`**
   - Sums `g_student.expenses[i].amount` across all logged expenses.
7. **`float calc_safe_daily_limit(void)`**
   - Divides remaining budget by remaining days in the month.
8. **`float calc_overall_attendance(void)`**
   - Aggregates total classes attended divided by total classes held across all 3 subjects.
9. **`int calc_consecutive_needed(...)`**
   - Implements the mathematical cutoff recovery formula.
10. **`int calc_safe_bunks(...)`**
    - Implements the bunk headroom formula.

### C. UI & Navigation Handlers
11. **`void show_command_center(void)`**
    - Displays overall student status, metrics, nearest exam, and active academic alerts.
12. **`void show_finance_sentinel(void)`**
    - Submenu to view expenses, log a new expense, split a bill with friends, or modify budget.
13. **`void show_study_hub(void)`**
    - Submenu to view exam countdowns, confidence scores, and toggle assignment completion.
14. **`void show_attendance_tracker(void)`**
    - Displays subject table with 75% cutoff status, and lets student mark attended/missed classes.
15. **`void show_daily_quests(void)`**
    - Interactive gamified daily task checklist.
16. **`void show_panic_mode(void)`**
    - Runs the 4-tier emergency crisis radar and outputs prioritized survival directives.
17. **`void show_profile_setup(void)`**
    - Interactive setup wizard allowing freshers to configure their UPES profile, subjects, and budget.

---

# 5. TOP VIVA & HACKATHON QUESTIONS (WITH MODEL ANSWERS)

### Q1: "Why did you choose C programming for this project?"
> *"C is the foundation of computer science and systems programming. In 1st year CSE at UPES, we wanted to build something practical that solves real student problems while mastering foundational C: memory structures, pointers, algorithmic math, and file persistence. By building a dual-mode system, we proved that C is fast and powerful enough to operate both as an offline terminal utility and as a data engine for web applications."*

### Q2: "How does your file handling work?"
> *"We implemented two types of File Handling taught in our syllabus:
> 1. **Text File Handling (`fprintf` / `fscanf`):** In `credentials.txt` for user registration and authentication, and in `export_to_json()` to export formatted data for external display.
> 2. **Binary File Handling (`fwrite` / `fread`):** In `save_to_binary()` and `load_from_binary()` where we serialize the entire `StudentData` struct directly to disk in `survival_data_<sap>.dat`, which ensures zero data corruption and instant load times."*

### Q3: "What happens if a student has 60% attendance?"
> *"Our attendance engine executes `calc_consecutive_needed()`. Using the derived formula $\lceil\frac{75 \cdot \text{total} - 100 \cdot \text{attended}}{25}\rceil$, it tells the student exactly how many consecutive upcoming classes they must attend without missing a single class to cross the 75% UPES threshold."*

### Q4: "How does the Bill Splitter avoid complex debt chains?"
> *"In our finance module, each friend struct maintains a signed floating-point balance. When a shared bill is paid by the student, the bill amount is divided equally among all participants, and each friend's balance is incremented. Positive balances mean they owe the student; negative balances mean the student owes them. This reduces complex $O(N^2)$ debt chains into simple net balances."*

### Q5: "Did you use any third-party libraries?"
> *"No, sir/ma'am. We strictly used the standard ANSI C99 library (`stdio.h`, `stdlib.h`, `string.h`, `math.h`, `time.h`). For the console interface on Windows, we only used `GetStdHandle()` from `windows.h` to enable standard ANSI terminal colors."*
