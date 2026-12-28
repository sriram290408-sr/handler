# Handler — School Management & Attendance Platform

> A centralized digital platform for managing student information, teacher records, attendance, and parent communication.

## Product Overview

**Handler** is a school administration application designed to make everyday student and staff management more organized and accessible. It brings essential school operations into one place, helping administrators maintain student and teacher information, record daily attendance, understand attendance patterns, and communicate absence updates to parents.

Instead of maintaining separate records and manually coordinating routine updates, school staff can use Handler as a shared digital workspace for these activities.

## Why Handler?

Schools handle information and daily activities that need to be accurate, easy to retrieve, and consistently maintained. Handler supports this work through a straightforward digital workflow.

The platform helps a school to:

- Maintain student profiles and parent contact information in one place.
- Organize teacher details, subjects, and assigned classes.
- Record student and teacher attendance by date.
- Review daily attendance totals and attendance trends.
- Identify students marked absent on a particular day.
- Coordinate absence notifications to parents through WhatsApp.
- Manage messaging schedules, working days, and student-specific exclusions.
- View key school information through a centralized dashboard.

## Who Uses Handler?

### School administrators

Administrators use Handler to maintain school records and coordinate routine operations.

Typical activities:
- View the school dashboard and enrollment information.
- Register students and maintain their profiles.
- Add teacher information and assigned classes.
- Review attendance records and reports.
- Configure parent absence-message settings.
- Manage the daily attendance communication process.

### Teachers and attendance staff

Staff responsible for attendance can use the platform to record and review daily attendance.

Typical activities:
- Select the attendance date.
- View the relevant student or teacher records.
- Mark attendance as present, absent, or leave.
- Save attendance records in bulk.
- Review attendance information for a selected day.

### Parents

Parents are the intended recipients of student absence updates. When the school's WhatsApp messaging integration is configured, Handler can send absence notifications to the registered parent contact number using the school's configured message template.

## Core Product Modules

### 1. Dashboard

The dashboard gives administrators a quick view of important school information.

It brings together:
- Total student enrollment.
- Student distribution across standards.
- Today's attendance summary.
- Present, absent, and leave totals.
- Attendance percentage.
- Monthly attendance trends and average attendance.

**Value:** Administrators can understand the current attendance picture and enrollment overview without manually combining information from separate records.

### 2. Student Management

The Student Management module provides a centralized record for each student.

Student profiles can include:
- Student name and father's name.
- Gender and date of birth.
- Standard and medium of instruction.
- School name.
- Community and blood group.
- Address and parent contact number.
- Parent occupation.

Administrators can add new students, view records, search and filter the student list, update profile information, and manage student records.

**Value:** Student information is organized in a consistent format and can be retrieved when needed for school administration and attendance activities.

### 3. Teacher Management

The Teacher Management module maintains teacher information and teaching assignments.

Teacher profiles can include:
- Name and contact information.
- Gender and qualification.
- Years of experience.
- Email address and residential address.
- Subjects handled.
- Assigned classes.

Administrators can add, view, search, filter, update, and manage teacher records.

**Value:** The school can maintain a structured view of its teaching staff, their subjects, and class responsibilities.

### 4. Student Attendance

The Student Attendance module supports daily attendance recording for enrolled students.

Staff can:
1. Select the date.
2. View the student attendance list.
3. Mark each student as **Present**, **Absent**, or **Leave**.
4. Save attendance records together.
5. Review the saved daily attendance summary.

The application also provides student attendance analysis, including:
- Total session days.
- Days present, absent, and on leave.
- Overall attendance percentage.
- Month-wise attendance breakdown.
- Highest and lowest attendance months.

**Value:** Daily attendance becomes a structured digital record, while historical summaries help staff understand attendance patterns over time.

### 5. Teacher Attendance

The Teacher Attendance module records daily attendance for teachers.

Staff can record whether a teacher is present, absent, or on leave, and review attendance for a selected date.

**Value:** Teacher attendance is maintained alongside student attendance within the same school administration platform.

### 6. Parent Absence Messaging

The Parent Messaging module connects attendance information with parent communication.

It helps staff identify students marked absent and prepare or send absence notifications through WhatsApp.

The module includes:
- Absence records for a selected date.
- Parent contact information associated with student records.
- Student-specific messaging exclusions.
- Working-day configuration.
- Scheduled sending time.
- Editable message template.
- Automatic messaging enablement.
- Message attempt logging and retry handling.

When the Meta WhatsApp Cloud API integration is configured, the backend can send messages using the school's approved WhatsApp template. The scheduled GitHub Actions workflow checks the backend periodically, while the backend determines whether messages are due according to the configured schedule.

The frontend also supports opening a WhatsApp message manually for communication.

**Value:** Schools can connect the daily attendance process with timely parent communication, helping parents stay informed when a student is recorded as absent.

### 7. Attendance Settings and Message Preferences

The messaging settings allow administrators to configure how absence notifications fit the school's routine.

Settings include:
- Working days.
- Preferred message time.
- Message content/template.
- Automatic sending status.
- Students excluded from notifications.

**Value:** The communication schedule can reflect the school's operating days and preferred process.

## Typical Daily Workflow

The following example shows how Handler supports a school's daily attendance process.

1. **Maintain records:** The administrator registers students and teachers and keeps their details up to date.
2. **Record attendance:** Attendance staff open the attendance module and mark students as present, absent, or on leave.
3. **Save attendance:** The records are saved for the selected date.
4. **Review the summary:** Staff and administrators view the daily attendance totals and percentage.
5. **Identify absentees:** The messaging module uses the attendance records to identify students marked absent.
6. **Notify parents:** According to the configured process, staff can open WhatsApp manually or use the configured automatic WhatsApp integration.
7. **Review attendance patterns:** Administrators can use the dashboard and student attendance analysis to review trends over time.

## Product Benefits

| Area | How Handler helps |
|---|---|
| Student records | Keeps student profiles organized in one digital system |
| Teacher records | Maintains staff details, subjects, and class assignments |
| Daily attendance | Provides a consistent process for recording attendance |
| Attendance insights | Presents daily summaries and month-wise attendance patterns |
| Parent communication | Connects absence records with WhatsApp notifications |
| Scheduling | Lets administrators configure working days and message times |
| Administration | Brings important school information into one application |

## Technology Behind the Product

Handler uses a modern web application architecture.

| Layer | Technology | Role |
|---|---|---|
| Frontend | React and Vite | Provides the user interface and application screens |
| UI styling | Tailwind CSS | Supports a consistent, responsive interface |
| Charts | Recharts | Displays attendance and enrollment information |
| Backend | Python and FastAPI | Handles application logic and API requests |
| Data validation | Pydantic | Validates incoming and outgoing application data |
| Database access | SQLAlchemy | Connects application operations to database records |
| Database | PostgreSQL | Stores users, student records, teacher records, attendance, and messaging data |
| Authentication | JWT and password hashing | Supports secure sign-in and protected application access |
| Hosting | Vercel and GitHub Pages | Hosts the backend API and frontend application |
| Messaging | Meta WhatsApp Cloud API | Delivers configured WhatsApp template messages |
| Automation | GitHub Actions | Runs frontend deployment and scheduled messaging checks |

## Application Structure

Handler separates the user interface, application services, and data storage into distinct layers.

```text
                 HANDLER APPLICATION
                         |
             +-----------+-----------+
             |                       |
        React Frontend           FastAPI Backend
             |                       |
      Admin Dashboard          Application Services
      Student Management       Authentication
      Teacher Management       Student & Teacher APIs
      Student Attendance      Attendance & Reporting
      Teacher Attendance     Parent Messaging
      Message Settings              |
             |                       |
             +---------- API --------+
                                     |
                              PostgreSQL Database
                                     |
                         +-----------+-----------+
                         |                       |
                   School Records          Attendance Data
                                                 |
                                          WhatsApp Service
                                                 |
                                         Meta WhatsApp API

                 GitHub Actions
                 - Frontend deployment
                 - Scheduled message checks
```

## Product Use Case

**Example: Daily student absence follow-up**

A school has several students enrolled across different standards. At the beginning of the school day, attendance staff record each student's attendance in Handler.

Once attendance is saved, the school can review the number of students present, absent, and on leave. Students marked absent can be displayed in the Parent Messaging module. The school can then communicate with their parents through WhatsApp, using the configured template and contact details.

At the end of the month, the administrator can review attendance trends and individual student attendance percentages to understand participation across the academic session.

This connects three important activities in one workflow:

**Student Records → Daily Attendance → Parent Communication**

## Product Vision

Handler aims to make routine school administration more organized by bringing student information, teacher information, attendance tracking, attendance insights, and parent absence communication together in one accessible platform.

Its central purpose is simple:

**Help schools manage essential records, track daily attendance, understand attendance patterns, and keep parents informed through a connected digital workflow.**

---

*Handler — A centralized digital workspace for school records, attendance, and parent communication.*
