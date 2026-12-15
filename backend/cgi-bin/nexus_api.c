#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { const char *name; int attended,total; } Subject;
typedef struct { const char *subject; int days_left, confidence; } Exam;
typedef struct { const char *desc,*category; float amount; } Expense;
typedef struct { const char *title,*category,*assignee; int days_due,completed,priority; } Task;
typedef struct { const char *name,*category; int qty,min; } Inventory;

static Subject subjects[]={{"Data Structures",22,32},{"Operating Systems",28,30},{"Computer Networks",21,28},{"Theory of Computation",17,26}};
static Exam exams[]={{"Operating Systems",2,2},{"Data Structures",5,4},{"Theory of Computation",1,1}};
static Expense expenses[]={{"Zomato Biryani","Food",420},{"Hostel Wi-Fi","Bills",600},{"Tapri Chai & Maggi","Food",160},{"Printouts & Lab File","Academics",250}};
static Task tasks[]={{"DBMS Lab Assignment 3","Assignment","Loqman",1,0,3},{"Project Backend API","Project","Rahul",-1,0,3},{"Submit Gate Pass for Weekend","Personal","Loqman",2,0,1},{"Read OS Memory Management Notes","Personal","Loqman",0,1,2}};
static Inventory inventory[]={{"Bathing Soap / Gel","Toiletries",1,2},{"Maggi Packets","Snacks",4,3},{"Toothpaste","Toiletries",2,1},{"Paracetamol Tablets","Meds",2,4},{"A4 Exam Sheets","Stationery",15,10}};

static float total_spent(void){ float s=0; for(int i=0;i<4;i++) s+=expenses[i].amount; return s; }
static float safe_daily(void){ float bal=7500-total_spent(); int left=30-14; return bal>0?bal/left:0; }
static float score(void){
 float a=0; for(int i=0;i<4;i++) a+=100.0f*subjects[i].attended/subjects[i].total; a/=4;
 float b=safe_daily()>=200?100:(safe_daily()/200)*100; if(b<0)b=0;
 float c=0; for(int i=0;i<3;i++)c+=exams[i].confidence; c=c/(3*5.0f)*100;
 int pending=0,overdue=0; for(int i=0;i<4;i++)if(!tasks[i].completed){pending++;if(tasks[i].days_due<0)overdue++;}
 float th=100-overdue*25-pending*5; if(th<0)th=0; float energy=(5.5f/8)*100; if(energy>100)energy=100;
 float life=th*.6f+energy*.4f; return a*.30f+b*.25f+c*.25f+life*.20f;
}
static float exam_priority(int i){ float urgency=10.0f/(exams[i].days_left+1); float weakness=(6-exams[i].confidence)*2.0f; return urgency+weakness; }
int main(void){
 printf("Content-Type: application/json\r\nAccess-Control-Allow-Origin: *\r\n\r\n");
 printf("{\"student\":\"Loqman\",\"sap\":\"500092341\",\"score\":%.1f,\"streak\":5,\"safeDaily\":%.2f,\"budget\":7500,\"spent\":%.2f,\"sleep\":5.5,\"stress\":3,",score(),safe_daily(),total_spent());
 printf("\"subjects\":["); for(int i=0;i<4;i++){if(i)printf(",");printf("{\"name\":\"%s\",\"attended\":%d,\"total\":%d,\"pct\":%.1f}",subjects[i].name,subjects[i].attended,subjects[i].total,100.0f*subjects[i].attended/subjects[i].total);} printf("],");
 printf("\"exams\":["); for(int i=0;i<3;i++){if(i)printf(",");printf("{\"subject\":\"%s\",\"days\":%d,\"confidence\":%d,\"priority\":%.1f}",exams[i].subject,exams[i].days_left,exams[i].confidence,exam_priority(i));} printf("],");
 printf("\"tasks\":["); for(int i=0;i<4;i++){if(i)printf(",");printf("{\"title\":\"%s\",\"assignee\":\"%s\",\"days\":%d,\"done\":%d,\"priority\":%d}",tasks[i].title,tasks[i].assignee,tasks[i].days_due,tasks[i].completed,tasks[i].priority);} printf("],");
 printf("\"inventory\":["); for(int i=0;i<5;i++){if(i)printf(",");printf("{\"name\":\"%s\",\"category\":\"%s\",\"qty\":%d,\"min\":%d}",inventory[i].name,inventory[i].category,inventory[i].qty,inventory[i].min);} printf("]}");
 return 0;
}
