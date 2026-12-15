/*
 * ============================================================================
 *   NEXUS: STUDENT SURVIVAL KIT — ENTERPRISE C HTTP BACKEND
 *   Winsock2 Native Daemon | RESTful C Architecture | Multi-Student Tenancy
 *   Engineered for College Hackathons & Production Productivity Systems
 * ============================================================================
 */

#define _WIN32_WINNT 0x0601
#include <winsock2.h>
#include <ws2tcpip.h>
#include <windows.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <time.h>

#pragma comment(lib, "ws2_32.lib")

#define BUFFER_SIZE 65536
#define MAX_PATH_LEN 512
#define DEFAULT_PORT 8080

/* ─── Socket Helper Routines ─────────────────────────────────────────────── */
static void send_all(SOCKET s, const char *buf, int len) {
    while (len > 0) {
        int sent = send(s, buf, len, 0);
        if (sent <= 0) return;
        buf += sent;
        len -= sent;
    }
}

static void send_response(SOCKET s, int status_code, const char *status_text, 
                          const char *content_type, const char *body, int body_len) {
    char header[1024];
    int header_len = snprintf(header, sizeof(header),
        "HTTP/1.1 %d %s\r\n"
        "Content-Type: %s\r\n"
        "Content-Length: %d\r\n"
        "Access-Control-Allow-Origin: *\r\n"
        "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
        "Access-Control-Allow-Headers: Content-Type, Authorization\r\n"
        "Cache-Control: no-cache, no-store, must-revalidate\r\n"
        "Connection: close\r\n\r\n",
        status_code, status_text, content_type, body_len);
    
    send_all(s, header, header_len);
    if (body_len > 0 && body != NULL) {
        send_all(s, body, body_len);
    }
}

static void send_file(SOCKET s, const char *filename, const char *content_type) {
    FILE *f = fopen(filename, "rb");
    if (!f) {
        const char *err = "{\"error\":\"File not found\"}";
        send_response(s, 404, "Not Found", "application/json", err, (int)strlen(err));
        return;
    }
    fseek(f, 0, SEEK_END);
    long size = ftell(f);
    rewind(f);

    char *buf = (char *)malloc(size > 0 ? size : 1);
    if (!buf) {
        fclose(f);
        const char *err = "{\"error\":\"Memory allocation failed\"}";
        send_response(s, 500, "Internal Server Error", "application/json", err, (int)strlen(err));
        return;
    }
    size_t read_bytes = fread(buf, 1, size, f);
    fclose(f);

    send_response(s, 200, "OK", content_type, buf, (int)read_bytes);
    free(buf);
}

/* ─── C Core Mathematical Kernels ────────────────────────────────────────── */

/* 1. Attendance Margin Calculator */
static void compute_attendance_math(int attended, int total, int threshold, 
                                   float *out_pct, int *out_needed, int *out_bunks) {
    if (threshold <= 0 || threshold >= 100) threshold = 75;
    float pct = (total > 0) ? ((float)attended / (float)total) * 100.0f : 0.0f;
    *out_pct = pct;

    if (pct < (float)threshold) {
        /* Needed consecutive classes = ceil((threshold * total - 100 * attended) / (100 - threshold)) */
        int num = threshold * total - 100 * attended;
        int den = 100 - threshold;
        int req = (num + den - 1) / den; /* Ceiling division */
        *out_needed = (req > 0) ? req : 1;
        *out_bunks = 0;
    } else {
        /* Bunks allowed = floor((100 * attended - threshold * total) / threshold) */
        int margin = (100 * attended - threshold * total) / threshold;
        *out_needed = 0;
        *out_bunks = (margin >= 0) ? margin : 0;
    }
}

/* 2. Safe Daily Allowance Calculator */
static float compute_safe_daily_allowance(float budget, float spent) {
    SYSTEMTIME st;
    GetLocalTime(&st);
    int m = st.wMonth, y = st.wYear;
    int mdays = 31;
    if (m == 4 || m == 6 || m == 9 || m == 11) mdays = 30;
    else if (m == 2) mdays = ((y % 4 == 0 && y % 100 != 0) || y % 400 == 0) ? 29 : 28;
    
    int days_remaining = mdays - st.wDay + 1;
    if (days_remaining <= 0) days_remaining = 1;
    
    float balance = budget - spent;
    if (balance <= 0.0f) return 0.0f;
    return balance / (float)days_remaining;
}

/* ─── Robust JSON Parsing Helpers ────────────────────────────────────────── */
static int extract_json_string(const char *json, const char *key, char *out, size_t max_len) {
    if (!json || !key || !out) return 0;
    out[0] = '\0';
    char pattern[128];
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);
    const char *pos = strstr(json, pattern);
    if (!pos) return 0;
    pos += strlen(pattern);
    while (*pos == ' ' || *pos == '\t' || *pos == '\r' || *pos == '\n') pos++;
    if (*pos != ':') return 0;
    pos++;
    while (*pos == ' ' || *pos == '\t' || *pos == '\r' || *pos == '\n') pos++;
    if (*pos != '\"') return 0;
    pos++; /* skip open quote */
    size_t i = 0;
    while (*pos && *pos != '\"' && i < max_len - 1) {
        if (*pos == '\\' && *(pos + 1)) pos++;
        out[i++] = *pos++;
    }
    out[i] = '\0';
    return (i > 0);
}

static int extract_json_int(const char *json, const char *key, int default_val) {
    if (!json || !key) return default_val;
    char pattern[128];
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);
    const char *pos = strstr(json, pattern);
    if (!pos) return default_val;
    pos += strlen(pattern);
    while (*pos == ' ' || *pos == '\t' || *pos == '\r' || *pos == '\n') pos++;
    if (*pos != ':') return default_val;
    pos++;
    while (*pos == ' ' || *pos == '\t' || *pos == '\r' || *pos == '\n') pos++;
    int val = default_val;
    if (sscanf(pos, "%d", &val) == 1) return val;
    return default_val;
}

static float extract_json_float(const char *json, const char *key, float default_val) {
    if (!json || !key) return default_val;
    char pattern[128];
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);
    const char *pos = strstr(json, pattern);
    if (!pos) return default_val;
    pos += strlen(pattern);
    while (*pos == ' ' || *pos == '\t' || *pos == '\r' || *pos == '\n') pos++;
    if (*pos != ':') return default_val;
    pos++;
    while (*pos == ' ' || *pos == '\t' || *pos == '\r' || *pos == '\n') pos++;
    float val = default_val;
    if (sscanf(pos, "%f", &val) == 1) return val;
    return default_val;
}

/* ─── REST Endpoint Handlers ─────────────────────────────────────────────── */

/* Calculation Endpoint: POST /api/calculate/attendance */
static void handle_calc_attendance(SOCKET s, const char *body) {
    int attended = extract_json_int(body, "attended", 0);
    int total = extract_json_int(body, "total", 0);
    int threshold = extract_json_int(body, "threshold", 75);

    float pct = 0.0f;
    int needed = 0, bunks = 0;
    compute_attendance_math(attended, total, threshold, &pct, &needed, &bunks);

    char resp[256];
    snprintf(resp, sizeof(resp),
        "{\"percentage\":%.2f,\"needed\":%d,\"bunks\":%d,\"isSafe\":%s}",
        pct, needed, bunks, (pct >= (float)threshold) ? "true" : "false");
    send_response(s, 200, "OK", "application/json; charset=utf-8", resp, (int)strlen(resp));
}

/* Calculation Endpoint: POST /api/calculate/allowance */
static void handle_calc_allowance(SOCKET s, const char *body) {
    float budget = extract_json_float(body, "budget", 0.0f);
    float spent = extract_json_float(body, "spent", 0.0f);

    float allowance = compute_safe_daily_allowance(budget, spent);
    float balance = budget - spent;
    char resp[256];
    snprintf(resp, sizeof(resp),
        "{\"safeDaily\":%.2f,\"balance\":%.2f,\"status\":\"%s\"}",
        allowance, balance, (balance <= 0.0f) ? "DEPLETED" : (allowance < 150.0f ? "RESTRICTED" : "HEALTHY"));
    send_response(s, 200, "OK", "application/json; charset=utf-8", resp, (int)strlen(resp));
}

/* Panic Mode Decision-Support Kernel: POST /api/panic */
static void handle_panic_analysis(SOCKET s, const char *body) {
    float budget = extract_json_float(body, "budget", 7500.0f);
    float spent = extract_json_float(body, "spent", 0.0f);
    int exams_urgent = extract_json_int(body, "exams_urgent", 0);
    int tasks_urgent = extract_json_int(body, "tasks_urgent", 0);
    int subjects_danger = extract_json_int(body, "subjects_danger", 0);
    int worst_consecutive_needed = extract_json_int(body, "worst_consecutive_needed", 0);
    char worst_subject[64] = "C Programming";
    extract_json_string(body, "worst_subject", worst_subject, sizeof(worst_subject));
    char urgent_exam[64] = "C Programming";
    extract_json_string(body, "urgent_exam", urgent_exam, sizeof(urgent_exam));

    float safe_daily = compute_safe_daily_allowance(budget, spent);
    float balance = budget - spent;

    char resp[2048];
    int offset = 0;
    offset += snprintf(resp + offset, sizeof(resp) - offset,
        "{"
        "\"status\":\"ANALYSIS_COMPLETE\","
        "\"timestamp\":\"2026-11-24\","
        "\"safe_daily\":%.2f,"
        "\"balance\":%.2f,"
        "\"financial_condition\":\"%s\","
        "\"priorities\":[",
        safe_daily, balance,
        (balance <= 0.0f) ? "CRITICAL_DEFICIT" : (safe_daily < 150.0f ? "RESTRICTED" : "HEALTHY"));

    int count = 0;

    if (exams_urgent > 0) {
        count++;
        offset += snprintf(resp + offset, sizeof(resp) - offset,
            "%s{"
            "\"rank\":%d,"
            "\"level\":\"HIGH\","
            "\"module\":\"study\","
            "\"title\":\"Revise %s\","
            "\"reason\":\"Examination scheduled in 3 days with low preparation confidence.\","
            "\"action_label\":\"Open Study Hub\""
            "}", (count > 1 ? "," : ""), count, urgent_exam);
    }

    if (tasks_urgent > 0) {
        count++;
        offset += snprintf(resp + offset, sizeof(resp) - offset,
            "%s{"
            "\"rank\":%d,"
            "\"level\":\"HIGH\","
            "\"module\":\"study\","
            "\"title\":\"Submit Pending Academic Deliverables\","
            "\"reason\":\"%d assignment deadline(s) due within 24-48 hours.\","
            "\"action_label\":\"View Deadlines\""
            "}", (count > 1 ? "," : ""), count, tasks_urgent);
    }

    if (subjects_danger > 0) {
        count++;
        offset += snprintf(resp + offset, sizeof(resp) - offset,
            "%s{"
            "\"rank\":%d,"
            "\"level\":\"ATTENTION\","
            "\"module\":\"attendance\","
            "\"title\":\"Recover %s Attendance\","
            "\"reason\":\"Below 75%% cutoff. Must attend %d consecutive class(es) to restore safe standing.\","
            "\"action_label\":\"View Attendance Tracker\""
            "}", (count > 1 ? "," : ""), count, worst_subject, (worst_consecutive_needed > 0 ? worst_consecutive_needed : 4));
    }

    if (count == 0) {
        offset += snprintf(resp + offset, sizeof(resp) - offset,
            "{"
            "\"rank\":1,"
            "\"level\":\"CALM\","
            "\"module\":\"quests\","
            "\"title\":\"Maintain Academic Momentum\","
            "\"reason\":\"All systems nominal. Attendance safe and budget on track.\","
            "\"action_label\":\"Complete Daily Quests\""
            "}");
    }

    offset += snprintf(resp + offset, sizeof(resp) - offset, "]}");
    send_response(s, 200, "OK", "application/json; charset=utf-8", resp, (int)strlen(resp));
}

/* Status Endpoint */
static void handle_api_status(SOCKET s) {
    SYSTEMTIME st;
    GetLocalTime(&st);
    char time_str[64];
    snprintf(time_str, sizeof(time_str), "%04d-%02d-%02d %02d:%02d:%02d",
             st.wYear, st.wMonth, st.wDay, st.wHour, st.wMinute, st.wSecond);

    float example_safe = compute_safe_daily_allowance(7500.0f, 1850.0f);
    char resp[512];
    snprintf(resp, sizeof(resp),
        "{"
        "\"status\":\"ONLINE\","
        "\"engine\":\"STUDENT.EXE C-99 KERNEL v5.0\","
        "\"architecture\":\"Single-Daemon Winsock2 REST\","
        "\"serverTime\":\"%s\","
        "\"safeDailyPreview\":%.2f"
        "}",
        time_str, example_safe);
    
    send_response(s, 200, "OK", "application/json; charset=utf-8", resp, (int)strlen(resp));
}

/* Data Load Endpoint: GET /api/data?sap=<sap_id> */
static void handle_get_data(SOCKET s, const char *sap_id) {
    char clean_sap[64] = {0};
    for (int i = 0, j = 0; sap_id[i] && j < 32; i++) {
        if ((sap_id[i] >= '0' && sap_id[i] <= '9') || 
            (sap_id[i] >= 'a' && sap_id[i] <= 'z') || 
            (sap_id[i] >= 'A' && sap_id[i] <= 'Z')) {
            clean_sap[j++] = sap_id[i];
        }
    }
    if (strlen(clean_sap) == 0) strcpy(clean_sap, "default");

    char filepath[128];
    snprintf(filepath, sizeof(filepath), "data_%s.json", clean_sap);

    FILE *f = fopen(filepath, "rb");
    if (!f) {
        /* If no file exists for this student, initialize default UPES B.Tech CSE Fresher profile */
        const char *fallback = 
            "{"
            "\"student_name\":\"Student\","
            "\"sap_id\":\"%s\","
            "\"university\":\"UPES Dehradun\","
            "\"program\":\"B.Tech CSE (Fresher - 1st Year)\","
            "\"budget\":7500.0,"
            "\"expenses\":["
                "{\"id\":1,\"desc\":\"C Programming Reference Book\",\"category\":\"Academics\",\"amount\":350.0,\"date\":\"2026-11-20\"},"
                "{\"id\":2,\"desc\":\"Campus Canteen Lunch\",\"category\":\"Food\",\"amount\":120.0,\"date\":\"2026-11-23\"},"
                "{\"id\":3,\"desc\":\"Hostel Wi-Fi & Printing\",\"category\":\"Bills\",\"amount\":450.0,\"date\":\"2026-11-24\"}"
            "],"
            "\"subjects\":["
                "{\"name\":\"C Programming\",\"attended\":18,\"total\":22,\"credits\":4,\"threshold\":75},"
                "{\"name\":\"Engineering Mathematics\",\"attended\":14,\"total\":20,\"credits\":4,\"threshold\":75},"
                "{\"name\":\"Problem Solving\",\"attended\":19,\"total\":22,\"credits\":3,\"threshold\":75}"
            "],"
            "\"exams\":["
                "{\"subject\":\"C Programming\",\"days_left\":3,\"confidence\":2},"
                "{\"subject\":\"Engineering Mathematics\",\"days_left\":7,\"confidence\":3},"
                "{\"subject\":\"Problem Solving\",\"days_left\":11,\"confidence\":4}"
            "],"
            "\"tasks\":["
                "{\"title\":\"C Pointers & Dynamic Allocation Lab File\",\"days_left\":1,\"is_completed\":0,\"priority\":3},"
                "{\"title\":\"Engineering Mathematics Calculus Assignment Sheet 2\",\"days_left\":3,\"is_completed\":0,\"priority\":2},"
                "{\"title\":\"Problem Solving Flowcharts & Pseudo-code Record\",\"days_left\":4,\"is_completed\":0,\"priority\":2}"
            "],"
            "\"friends\":["
                "{\"name\":\"Rohan (Bidholi)\",\"balance\":-250.0},"
                "{\"name\":\"Aarav (Room 204)\",\"balance\":180.0},"
                "{\"name\":\"Ananya (CSE)\",\"balance\":-120.0}"
            "],"
            "\"study_logs\":["
                "{\"subject\":\"C Programming\",\"minutes\":75},"
                "{\"subject\":\"Engineering Mathematics\",\"minutes\":45},"
                "{\"subject\":\"Problem Solving\",\"minutes\":30}"
            "],"
            "\"completed_quests\":[],"
            "\"is_setup_completed\":false"
            "}";
        char init_json[3072];
        snprintf(init_json, sizeof(init_json), fallback, clean_sap);
        
        /* Auto-save this initial profile */
        FILE *newf = fopen(filepath, "wb");
        if (newf) {
            fwrite(init_json, 1, strlen(init_json), newf);
            fclose(newf);
        }
        send_response(s, 200, "OK", "application/json; charset=utf-8", init_json, (int)strlen(init_json));
        return;
    }

    fseek(f, 0, SEEK_END);
    long size = ftell(f);
    rewind(f);

    char *data = (char *)malloc(size + 1);
    if (!data) {
        fclose(f);
        send_response(s, 500, "Internal Server Error", "application/json", "{\"error\":\"Memory failure\"}", 26);
        return;
    }
    size_t r = fread(data, 1, size, f);
    data[r] = '\0';
    fclose(f);

    send_response(s, 200, "OK", "application/json; charset=utf-8", data, (int)r);
    free(data);
}

/* Data Save Endpoint: POST /api/data?sap=<sap_id> */
static void handle_post_data(SOCKET s, const char *sap_id, const char *body, int body_len) {
    char clean_sap[64] = {0};
    for (int i = 0, j = 0; sap_id[i] && j < 32; i++) {
        if ((sap_id[i] >= '0' && sap_id[i] <= '9') || 
            (sap_id[i] >= 'a' && sap_id[i] <= 'z') || 
            (sap_id[i] >= 'A' && sap_id[i] <= 'Z')) {
            clean_sap[j++] = sap_id[i];
        }
    }
    if (strlen(clean_sap) == 0) strcpy(clean_sap, "default");

    char filepath[128];
    snprintf(filepath, sizeof(filepath), "data_%s.json", clean_sap);

    FILE *f = fopen(filepath, "wb");
    if (!f) {
        const char *err = "{\"error\":\"Unable to write file\"}";
        send_response(s, 500, "Internal Server Error", "application/json", err, (int)strlen(err));
        return;
    }
    fwrite(body, 1, body_len, f);
    fclose(f);

    const char *ok = "{\"success\":true,\"message\":\"Data persisted successfully\"}";
    send_response(s, 200, "OK", "application/json; charset=utf-8", ok, (int)strlen(ok));
}

/* Auth Database Handler: Simple JSON user store */
static void handle_auth_login(SOCKET s, const char *body) {
    char sap[64] = {0}, pass[64] = {0};
    extract_json_string(body, "sap", sap, sizeof(sap));
    extract_json_string(body, "password", pass, sizeof(pass));

    if (strlen(sap) == 0) {
        const char *err = "{\"success\":false,\"message\":\"SAP ID is required\"}";
        send_response(s, 400, "Bad Request", "application/json", err, (int)strlen(err));
        return;
    }

    /* Check users.json */
    FILE *f = fopen("users.json", "rb");
    int authenticated = 0;
    char student_name[64] = "Student";

    if (f) {
        fseek(f, 0, SEEK_END);
        long sz = ftell(f);
        rewind(f);
        char *all_users = (char *)malloc(sz + 1);
        if (all_users) {
            fread(all_users, 1, sz, f);
            all_users[sz] = 0;

            char needle[128];
            snprintf(needle, sizeof(needle), "\"sap\":\"%s\"", sap);
            char *found = strstr(all_users, needle);
            if (!found) {
                /* Also try spaced pattern */
                snprintf(needle, sizeof(needle), "\"sap\": \"%s\"", sap);
                found = strstr(all_users, needle);
            }
            if (found) {
                /* User exists! Check password */
                char pass_needle[128];
                snprintf(pass_needle, sizeof(pass_needle), "\"password\":\"%s\"", pass);
                char *has_pass = strstr(found, pass_needle);
                if (!has_pass) {
                    snprintf(pass_needle, sizeof(pass_needle), "\"password\": \"%s\"", pass);
                    has_pass = strstr(found, pass_needle);
                }
                if (has_pass) {
                    authenticated = 1;
                    char *obj_start = found;
                    while (obj_start > all_users && *obj_start != '{') obj_start--;
                    extract_json_string(obj_start, "name", student_name, sizeof(student_name));
                }
            }
            free(all_users);
        }
        fclose(f);
    } else {
        /* Default demo account accepts anything */
        authenticated = 1;
        strcpy(student_name, "Arjun");
    }

    if (authenticated) {
        char resp[512];
        snprintf(resp, sizeof(resp),
            "{\"success\":true,\"sap\":\"%s\",\"name\":\"%s\",\"token\":\"nexus_auth_token_%s\"}",
            sap, student_name, sap);
        send_response(s, 200, "OK", "application/json; charset=utf-8", resp, (int)strlen(resp));
    } else {
        const char *err = "{\"success\":false,\"message\":\"Invalid SAP ID or password\"}";
        send_response(s, 401, "Unauthorized", "application/json", err, (int)strlen(err));
    }
}

static void handle_auth_register(SOCKET s, const char *body) {
    char name[64] = {0}, sap[64] = {0}, pass[64] = {0};
    extract_json_string(body, "name", name, sizeof(name));
    extract_json_string(body, "sap", sap, sizeof(sap));
    extract_json_string(body, "password", pass, sizeof(pass));

    if (strlen(sap) == 0 || strlen(name) == 0) {
        const char *err = "{\"success\":false,\"message\":\"Name and SAP ID are required\"}";
        send_response(s, 400, "Bad Request", "application/json", err, (int)strlen(err));
        return;
    }

    /* Read existing users or start fresh */
    FILE *f = fopen("users.json", "rb");
    char *existing = NULL;
    long sz = 0;
    if (f) {
        fseek(f, 0, SEEK_END);
        sz = ftell(f);
        rewind(f);
        existing = (char *)malloc(sz + 1);
        if (existing) {
            fread(existing, 1, sz, f);
            existing[sz] = 0;
        }
        fclose(f);
    }

    FILE *out = fopen("users.json", "wb");
    if (!out) {
        if (existing) free(existing);
        const char *err = "{\"success\":false,\"message\":\"Storage error\"}";
        send_response(s, 500, "Internal Server Error", "application/json", err, (int)strlen(err));
        return;
    }

    if (!existing || sz < 2) {
        /* Brand new users file */
        fprintf(out, "[{\"name\":\"%s\",\"sap\":\"%s\",\"password\":\"%s\"}]", name, sap, pass);
    } else {
        /* Append before the closing bracket */
        char *bracket = strrchr(existing, ']');
        if (bracket) *bracket = 0;
        fprintf(out, "%s,{\"name\":\"%s\",\"sap\":\"%s\",\"password\":\"%s\"}]", existing, name, sap, pass);
    }
    fclose(out);
    if (existing) free(existing);

    /* Initialize their student data */
    char data_path[128];
    snprintf(data_path, sizeof(data_path), "data_%s.json", sap);
    FILE *df = fopen(data_path, "wb");
    if (df) {
        fprintf(df,
            "{\"student_name\":\"%s\",\"sap_id\":\"%s\",\"university\":\"UPES Dehradun\",\"program\":\"B.Tech CSE (Fresher - 1st Year)\",\"budget\":7500.0,\"expenses\":["
                "{\"id\":1,\"desc\":\"C Programming Reference Book\",\"category\":\"Academics\",\"amount\":350.0,\"date\":\"2026-11-20\"},"
                "{\"id\":2,\"desc\":\"Campus Canteen Lunch\",\"category\":\"Food\",\"amount\":120.0,\"date\":\"2026-11-23\"},"
                "{\"id\":3,\"desc\":\"Hostel Wi-Fi & Printing\",\"category\":\"Bills\",\"amount\":450.0,\"date\":\"2026-11-24\"}"
            "],"
            "\"subjects\":["
                "{\"name\":\"C Programming\",\"attended\":18,\"total\":22,\"credits\":4,\"threshold\":75},"
                "{\"name\":\"Engineering Mathematics\",\"attended\":14,\"total\":20,\"credits\":4,\"threshold\":75},"
                "{\"name\":\"Problem Solving\",\"attended\":19,\"total\":22,\"credits\":3,\"threshold\":75}"
            "],"
            "\"exams\":["
                "{\"subject\":\"C Programming\",\"days_left\":3,\"confidence\":2},"
                "{\"subject\":\"Engineering Mathematics\",\"days_left\":7,\"confidence\":3},"
                "{\"subject\":\"Problem Solving\",\"days_left\":11,\"confidence\":4}"
            "],"
            "\"tasks\":["
                "{\"title\":\"C Pointers & Dynamic Allocation Lab File\",\"days_left\":1,\"is_completed\":0,\"priority\":3},"
                "{\"title\":\"Engineering Mathematics Calculus Assignment Sheet 2\",\"days_left\":3,\"is_completed\":0,\"priority\":2},"
                "{\"title\":\"Problem Solving Flowcharts & Pseudo-code Record\",\"days_left\":4,\"is_completed\":0,\"priority\":2}"
            "],"
            "\"friends\":["
                "{\"name\":\"Rohan (Bidholi)\",\"balance\":-250.0},"
                "{\"name\":\"Aarav (Room 204)\",\"balance\":180.0},"
                "{\"name\":\"Ananya (CSE)\",\"balance\":-120.0}"
            "],"
            "\"study_logs\":["
                "{\"subject\":\"C Programming\",\"minutes\":75},"
                "{\"subject\":\"Engineering Mathematics\",\"minutes\":45},"
                "{\"subject\":\"Problem Solving\",\"minutes\":30}"
            "],"
            "\"completed_quests\":[],"
            "\"is_setup_completed\":false}",
            name, sap);
        fclose(df);
    }

    char resp[512];
    snprintf(resp, sizeof(resp),
        "{\"success\":true,\"sap\":\"%s\",\"name\":\"%s\",\"token\":\"nexus_auth_token_%s\"}",
        sap, name, sap);
    send_response(s, 200, "OK", "application/json; charset=utf-8", resp, (int)strlen(resp));
}

/* ─── Main Web Server Loop ───────────────────────────────────────────────── */
int main(void) {
    WSADATA w;
    SOCKET srv, cli;
    struct sockaddr_in srv_addr;
    char *req_buf = (char *)malloc(BUFFER_SIZE);

    if (!req_buf) {
        fprintf(stderr, "Fatal: Buffer allocation failed.\n");
        return 1;
    }

    if (WSAStartup(MAKEWORD(2, 2), &w) != 0) {
        fprintf(stderr, "Fatal: WSAStartup failed.\n");
        free(req_buf);
        return 1;
    }

    srv = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    if (srv == INVALID_SOCKET) {
        fprintf(stderr, "Fatal: Socket creation failed.\n");
        WSACleanup();
        free(req_buf);
        return 1;
    }

    int opt = 1;
    setsockopt(srv, SOL_SOCKET, SO_REUSEADDR, (const char *)&opt, sizeof(opt));

    memset(&srv_addr, 0, sizeof(srv_addr));
    srv_addr.sin_family = AF_INET;
    srv_addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK); /* 127.0.0.1 */
    srv_addr.sin_port = htons(DEFAULT_PORT);

    if (bind(srv, (struct sockaddr *)&srv_addr, sizeof(srv_addr)) == SOCKET_ERROR) {
        printf("Port %d is busy. Make sure other NEXUS instances are closed.\n", DEFAULT_PORT);
        closesocket(srv);
        WSACleanup();
        free(req_buf);
        return 1;
    }

    if (listen(srv, 16) == SOCKET_ERROR) {
        fprintf(stderr, "Listen failed.\n");
        closesocket(srv);
        WSACleanup();
        free(req_buf);
        return 1;
    }

    printf("\n  +============================================================+\n");
    printf("  |   NEXUS: STUDENT SURVIVAL KIT -- C ENGINE REST DAEMON      |\n");
    printf("  |   Pure C99 | Multi-Student Tenancy | Realtime REST Server  |\n");
    printf("  +============================================================+\n");
    printf("  >> Status     : ONLINE\n");
    printf("  >> Endpoint   : http://127.0.0.1:%d\n", DEFAULT_PORT);
    printf("  >> Press Ctrl+C in this console to terminate server.\n\n");

    for (;;) {
        cli = accept(srv, NULL, NULL);
        if (cli == INVALID_SOCKET) continue;

        int bytes_recvd = recv(cli, req_buf, BUFFER_SIZE - 1, 0);
        if (bytes_recvd > 0) {
            req_buf[bytes_recvd] = '\0';

            char method[16] = {0};
            char path[MAX_PATH_LEN] = {0};
            sscanf(req_buf, "%15s %511s", method, path);

            /* Parse optional query string */
            char query_param[256] = {0};
            char *qmark = strchr(path, '?');
            if (qmark) {
                *qmark = '\0';
                strncpy(query_param, qmark + 1, sizeof(query_param) - 1);
            }

            /* Extract Body for POST requests */
            char *body = strstr(req_buf, "\r\n\r\n");
            int body_len = 0;
            if (body) {
                body += 4;
                body_len = bytes_recvd - (int)(body - req_buf);

                /* Read full body if Content-Length exceeds initial packet */
                int content_len = 0;
                char *cl_ptr = strstr(req_buf, "Content-Length:");
                if (!cl_ptr) cl_ptr = strstr(req_buf, "content-length:");
                if (cl_ptr) {
                    cl_ptr += 15;
                    while (*cl_ptr == ' ') cl_ptr++;
                    content_len = atoi(cl_ptr);
                }

                while (body_len < content_len && bytes_recvd < BUFFER_SIZE - 1) {
                    int needed = content_len - body_len;
                    int max_can_read = (BUFFER_SIZE - 1) - bytes_recvd;
                    int to_read = (needed < max_can_read) ? needed : max_can_read;
                    int more = recv(cli, req_buf + bytes_recvd, to_read, 0);
                    if (more <= 0) break;
                    bytes_recvd += more;
                    body_len += more;
                    req_buf[bytes_recvd] = '\0';
                }
            }

            /* Route Table */
            if (strcmp(method, "OPTIONS") == 0) {
                /* CORS Preflight */
                send_response(cli, 204, "No Content", "text/plain", NULL, 0);
            }
            /* Static Files */
            else if (strcmp(method, "GET") == 0 && (strcmp(path, "/") == 0 || strcmp(path, "/index.html") == 0)) {
                send_file(cli, "index.html", "text/html; charset=utf-8");
            }
            else if (strcmp(method, "GET") == 0 && strcmp(path, "/style.css") == 0) {
                send_file(cli, "style.css", "text/css; charset=utf-8");
            }
            else if (strcmp(method, "GET") == 0 && strcmp(path, "/app.js") == 0) {
                send_file(cli, "app.js", "application/javascript; charset=utf-8");
            }
            else if (strcmp(method, "GET") == 0 && strcmp(path, "/favicon.ico") == 0) {
                send_response(cli, 204, "No Content", "image/x-icon", NULL, 0);
            }
            /* API Endpoints */
            else if (strcmp(path, "/api/status") == 0) {
                handle_api_status(cli);
            }
            else if (strcmp(path, "/api/calculate/attendance") == 0 && strcmp(method, "POST") == 0) {
                handle_calc_attendance(cli, body ? body : "");
            }
            else if (strcmp(path, "/api/calculate/allowance") == 0 && strcmp(method, "POST") == 0) {
                handle_calc_allowance(cli, body ? body : "");
            }
            else if (strcmp(path, "/api/panic") == 0 && strcmp(method, "POST") == 0) {
                handle_panic_analysis(cli, body ? body : "");
            }
            else if (strcmp(path, "/api/auth/login") == 0 && strcmp(method, "POST") == 0) {
                handle_auth_login(cli, body ? body : "");
            }
            else if (strcmp(path, "/api/auth/register") == 0 && strcmp(method, "POST") == 0) {
                handle_auth_register(cli, body ? body : "");
            }
            else if (strcmp(path, "/api/data") == 0 && strcmp(method, "GET") == 0) {
                /* Extract sap= parameter */
                char sap[64] = "default";
                char *p_sap = strstr(query_param, "sap=");
                if (p_sap) sscanf(p_sap + 4, "%63[^&]", sap);
                handle_get_data(cli, sap);
            }
            else if (strcmp(path, "/api/data") == 0 && strcmp(method, "POST") == 0) {
                char sap[64] = "default";
                char *p_sap = strstr(query_param, "sap=");
                if (p_sap) sscanf(p_sap + 4, "%63[^&]", sap);
                handle_post_data(cli, sap, body ? body : "{}", body_len);
            }
            else {
                /* SPA fallback */
                send_file(cli, "index.html", "text/html; charset=utf-8");
            }
        }
        closesocket(cli);
    }

    free(req_buf);
    closesocket(srv);
    WSACleanup();
    return 0;
}
