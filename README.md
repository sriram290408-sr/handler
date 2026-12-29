# Handler — School Management & Attendance Platform

<p align="center">
  <img src="./assets/handler-readme-banner.svg" alt="Handler school management and attendance platform" width="100%" />
</p>

A centralized digital platform for managing student information, teacher records, daily attendance, attendance insights, and parent communication.

## About Handler

Handler helps schools organize essential administrative activities in one accessible application. School administrators and staff can maintain student and teacher records, record daily attendance, review attendance summaries, and coordinate absence notifications to parents through WhatsApp.

The platform connects three important school workflows:

**Student Records → Daily Attendance → Parent Communication**

## Key Features

### Dashboard
Get a consolidated view of school activity, including:
- Total student enrollment.
- Student distribution across standards.
- Today's attendance summary.
- Present, absent, and leave counts.
- Attendance percentages.
- Monthly attendance trends and average attendance.

### Student Management
Maintain student profiles in one place, including:
- Student and parent details.
- Gender and date of birth.
- Standard, medium, and school name.
- Community and blood group.
- Address and parent contact number.
- Parent occupation.

Create, view, search, filter, update, and manage student records.

### Teacher Management
Organize staff information and teaching assignments:
- Teacher name and contact details.
- Gender, qualification, and experience.
- Email and address.
- Subjects handled.
- Assigned classes.

Create, view, search, filter, update, and manage teacher records.

### Student Attendance
Record daily student attendance with three statuses:
- **Present**
- **Absent**
- **Leave**

Select an attendance date, update student statuses, and save records together. Review daily summaries and individual attendance analysis, including session days, attendance totals, overall percentage, and month-wise breakdowns.

### Teacher Attendance
Record and review teacher attendance by date using Present, Absent, and Leave statuses.

### Temporary Attendance Access
An administrator can let another person mark today's student attendance:
- Enter their mobile number and create a one-time OTP, then share it with them.
- They log in under **Temporary user** with the number and OTP within 30 minutes.
- They get 30 minutes from login, see only today's student attendance, and can mark Present or Absent.
- The administrator can end the access at any time.

### Admin Accounts
- Invite another admin by email; they choose their own password from the link.
- See every admin and pending invitation, and remove them.
- **Forgot password:** get a login code by email, then set a new password or keep the old one.

### Parent Absence Messaging
Connect attendance records with parent communication through WhatsApp.

The messaging workflow includes:
- Identifying students marked absent on a selected date.
- Using parent contact details from student records.
- Configuring working days and preferred sending time.
- Managing the message template.
- Excluding selected students when required.
- Enabling scheduled message processing.
- Recording message attempts and handling retries.

With Meta WhatsApp Cloud API credentials and an approved message template configured, Handler can send absence notifications through WhatsApp. Staff can also open WhatsApp manually to communicate with parents.

### Messaging Preferences
Administrators can configure the school's working days, message schedule, message template, automatic sending preference, and student-specific exclusions.

## How It Works

A typical daily workflow in Handler:

1. **Maintain school records** — Add student and teacher profiles.
2. **Record attendance** — Select the date and mark students as Present, Absent, or Leave.
3. **Save attendance** — Store the daily attendance records.
4. **Review the dashboard** — View attendance totals, percentages, and school enrollment information.
5. **Identify absentees** — Open the Parent Messaging module to view students marked absent.
6. **Communicate with parents** — Use manual WhatsApp communication or the configured automatic messaging workflow.
7. **Review attendance trends** — Use attendance analysis and monthly summaries to understand patterns.

## Who Is It For?

| User | How they use Handler |
|---|---|
| School administrators | Manage records, review dashboards, configure messaging, and oversee attendance |
| Teachers and attendance staff | Record and review daily student and teacher attendance |
| Parents | Receive absence notifications through the school's configured WhatsApp communication process |

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 18, Vite | Web application interface |
| Styling | Tailwind CSS | Responsive user interface styling |
| Charts | Recharts | Attendance and enrollment visualizations |
| Backend | Python, FastAPI | Application APIs and business logic |
| Validation | Pydantic | Request and response data validation |
| ORM | SQLAlchemy | Database access and models |
| Database | PostgreSQL | Persistent application data |
| Authentication | JWT, bcrypt | Sign-in and password security |
| Frontend hosting | GitHub Pages | Hosts the web application |
| Backend hosting | Vercel | Hosts the API |
| Parent messaging | Meta WhatsApp Cloud API | WhatsApp template notifications |
| Automation | GitHub Actions | Frontend deployment and scheduled messaging checks |

## Architecture Overview

```text
                         HANDLER
                            |
                  +---------+---------+
                  |                   |
             React Frontend       FastAPI Backend
                  |                   |
          +-------+-------+     +-----+----------------+
          |       |       |     |     |       |        |
       Dashboard Students Teachers Auth Attendance Messaging
          |       |       |     |     |       |
          +-------+-------+-----+-----+-------+
                            |
                       SQLAlchemy
                            |
                       PostgreSQL
                            |
                      WhatsApp Service
                            |
                    Meta WhatsApp API

                  GitHub Actions
                  - Frontend deployment
                  - Scheduled message checks
```

## Project Structure

```text
handler/
├── .github/
│   └── workflows/
│       ├── pages.yml
│       └── messages.yml
├── backend/
│   ├── core/
│   ├── models/
│   ├── routers/
│   ├── schemas/
│   ├── services/
│   ├── main.py
│   ├── config.py
│   ├── database.py
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   └── services/
│   ├── package.json
│   └── vite.config.js
├── SETUP.md
└── README.md
```

## Getting Started

For the complete environment setup, deployment instructions, and configuration details, refer to **[SETUP.md](./SETUP.md)**.

### Prerequisites

- Python 3.10 or later (use the version specified by the backend deployment configuration, if different).
- Node.js 22 (used by the frontend deployment workflow).
- npm.
- PostgreSQL database.
- Git.

### Application Configuration

The application uses environment variables for database connectivity, authentication, administrator setup, frontend API configuration, scheduled messaging, and optional WhatsApp integration.

Common configuration variables include:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SECRET_KEY` | JWT signing secret |
| `ALGORITHM` | JWT signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Authentication token lifetime |
| `ADMIN_USERNAME` | Initial administrator username |
| `ADMIN_EMAIL` | Initial administrator email |
| `ADMIN_PASSWORD` | Initial administrator password |
| `SMTP_USER` | Gmail address that sends invitations and login codes |
| `SMTP_PASSWORD` | Gmail app password for that address |
| `APP_URL` | Website address used in email links |
| `VITE_API_BASE_URL` | Backend API URL used by the frontend build |
| `CRON_SECRET` | Secret used by the scheduled messaging workflow |
| `WHATSAPP_TOKEN` | Meta WhatsApp API access token |
| `WHATSAPP_PHONE_ID` | WhatsApp Cloud API phone-number ID |
| `WHATSAPP_TEMPLATE` | Approved WhatsApp message template |
| `WHATSAPP_LANGUAGE` | WhatsApp template language |

Set the required values in your local environment or hosting provider's environment settings. Never commit actual credentials, tokens, or database passwords to the repository.

## Deployment

The repository includes GitHub Actions workflows for:
- Building and deploying the frontend to GitHub Pages.
- Triggering scheduled absence-message processing through the deployed backend.

The backend is designed for deployment on Vercel, with PostgreSQL used for persistent storage. Refer to [SETUP.md](./SETUP.md) for the project's deployment procedure and required environment configuration.

## Product Value

Handler brings essential school administration workflows into one connected digital platform:

- **Organized information:** Keep student and teacher records accessible in a structured format.
- **Simplified attendance:** Record daily attendance and review it by date.
- **Clear attendance insights:** Understand attendance levels through summaries and monthly trends.
- **Connected communication:** Link student absence records with parent WhatsApp notifications.
- **Centralized administration:** Access key school information and operational modules from one application.

## Product Vision

Handler aims to make everyday school administration more organized by connecting school records, attendance tracking, attendance insights, and parent communication in a single digital workspace.

**Handler — Simplifying School Records, Attendance Management, and Parent Communication.**
