# Handler: guided setup with Claude

Handler manages student and teacher records, attendance, parent messages and staff access.
This guide lets a new owner set up their own copy, with their own accounts and an empty database, with Claude guiding every step.

## Start here (new owner)

**1. Create free accounts:** [GitHub](https://github.com), [Supabase](https://supabase.com), [Vercel](https://vercel.com), and a Gmail address the app can send mail from.

**2. Install these plugins in Claude and sign in to your own accounts.**

| Plugin | Used for |
|---|---|
| **Supabase** | Creating and securing the database |
| **Vercel** | Publishing the backend |
| **GitHub** | Uploading the code and publishing the website |
| **frontend-design** (optional) | Changing how the app looks |

Claude Code, or another Claude session that can run commands and push to GitHub, can do the most for you. If you can't install a plugin, Claude guides you through that part by hand.

**3. Attach the project zip and send this message:**

> Read SETUP.md in this zip and help me set up this project on my own accounts. Use the Supabase, Vercel and GitHub plugins. Guide me one step at a time, wait for me to finish each step, and ask me before creating anything. Never ask me to paste passwords or tokens into the chat.

No `.env` file is needed. All settings are typed into Vercel and GitHub.

## What you get

| Feature | What it does |
|---|---|
| Dashboard | Enrollment and attendance summaries |
| Students and teachers | Records, search, filters |
| Attendance | Present, Absent and Leave by date |
| Messages | WhatsApp messages to parents of absent students, with per-student removal |
| Admins | Invite by email, list and remove |
| Forgot password | Login code by email, then a new password or keep the old one |
| Temporary access | Mobile number and OTP, today's attendance only, for 30 minutes |
| Phones | Every page fits a phone screen |

---

## Instructions for Claude

You are guiding a new owner who may not be technical.

### How to guide

- Start by saying which steps you will do and which the owner must do, and check which plugins are available.
- Do **one step at a time**. Say what it is for, do it or give numbered click-by-click instructions, then check it worked before moving on.
- Use plain words. If a screen differs from this guide, check the current documentation or ask for a screenshot (with secrets hidden).
- At the start of each step, show the progress, for example "Step 3 of 8".

### Rules

- Use only the new owner's accounts. Never call the previous owner's website or backend.
- Ask before creating a project or repository, or anything that could cost money.
- The owner types every secret directly into Supabase, Vercel, GitHub or Google. Never ask for one in chat, print one or commit one.

### What is in the project

| Part | Technology | Hosted on |
|---|---|---|
| `backend/` | FastAPI, SQLAlchemy | Vercel |
| `frontend/` | React, Vite, Tailwind | GitHub Pages |
| Database | Postgres | Supabase |
| `.github/workflows/pages.yml` | Publishes the website | GitHub Actions |
| `.github/workflows/messages.yml` | Triggers automatic messages | GitHub Actions |

### Step 1: GitHub

1. Create an empty repository (GitHub Pages on a free account needs it to be public). If you can't create it, guide the owner.
2. Change the values that belong to the previous owner:

| File | Change |
|---|---|
| `.github/workflows/pages.yml` | `BASE_PATH` to `/<repository-name>/`, and the default API URL to the new backend URL |
| `.github/workflows/messages.yml` | The URL to `https://<new-backend>/messages/run` |
| `backend/main.py` | The `github.io` address in `allow_origins` to `https://<github-username>.github.io` |
| `backend/config.py` | `app_url` to `https://<github-username>.github.io/<repository-name>` |

3. Check that no password or token is in the files, then push to `main`. Without push access, give the owner the edited zip and have them publish it with [GitHub Desktop](https://desktop.github.com), making sure the `.github` folder is included.

The backend address is known only after step 3, so come back and update it then.

### Step 2: Supabase database

1. Create a new project (ask for the name and region; choose one near the school).
2. The owner sets the database password and keeps it private. Letters and numbers only is easiest.
3. The owner clicks **Connect**, copies the **Session pooler** string, changes `postgresql://` to `postgresql+psycopg://` and puts in the password. This is `DATABASE_URL`.
4. Don't create tables by hand. The backend creates them when it first starts.

### Step 3: Vercel backend

1. Create a project from the repository with **Root Directory** `backend` and the FastAPI preset.
2. The owner adds these under **Settings > Environment Variables**:

| Name | Value |
|---|---|
| `DATABASE_URL` | From step 2 |
| `SECRET_KEY` | A long random string |
| `ALGORITHM` | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` |
| `ADMIN_USERNAME` | First admin's name |
| `ADMIN_EMAIL` | First admin's email |
| `ADMIN_PASSWORD` | A strong password |

Set the three `ADMIN_` values **before the first start**. Without them the app creates a public default login. They are used only while the database has no users.

3. Deploy. The backend address should show `Student Management API running`.

### Step 4: Lock the database

After the first successful start, run this in Supabase with the owner's permission. The app keeps working, and Supabase's public API can no longer read the data.

```sql
alter table public.users enable row level security;
alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.attendance enable row level security;
alter table public.teacher_attendance enable row level security;
```

The other tables already have it on. Run the Supabase security check afterwards.

### Step 5: Website

1. In the repository: **Settings > Pages > Source: GitHub Actions**.
2. Run the **Deploy frontend to GitHub Pages** workflow.
3. The site is at `https://<github-username>.github.io/<repository-name>/`.

### Step 6: Email (invitations and forgot password)

Connecting Gmail to Claude does **not** do this. The website needs its own app password, which only the owner can create.

1. The owner turns on **2-Step Verification** in [Google security settings](https://myaccount.google.com/security).
2. The owner opens [App passwords](https://myaccount.google.com/apppasswords), names it `Handler`, and copies the 16-letter password.
3. The owner adds these in Vercel, then redeploys:

| Name | Value |
|---|---|
| `SMTP_USER` | The Gmail address |
| `SMTP_PASSWORD` | The app password |
| `APP_URL` | `https://<github-username>.github.io/<repository-name>` |

4. Test **Forgot password** with the admin email and check the spam folder.

### Step 7: Check everything

Go through this list with the owner:

- [ ] Log in as the first admin.
- [ ] Add a test student, mark them absent and save.
- [ ] **Messages:** the student appears; **Remove** and **Add back** work.
- [ ] **Access:** invite a second email, open the link, choose a password, log in. Then remove that admin.
- [ ] **Access:** create an OTP and log in as **Temporary user** in a private window. Only today's attendance opens.
- [ ] Open the site on a phone.
- [ ] Delete the test student.

### Step 8: WhatsApp

**Free, works immediately:** **Open in WhatsApp** opens the message and the admin presses send.

**Automatic, optional and paid:** uses Meta's WhatsApp Business Cloud API. Set it up only if the owner asks.

1. In [Meta for Developers](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started), set up WhatsApp Business, a sending number and a payment method.
2. Create a **Utility** template in English and wait for approval:
   `Dear parent, {{1}} (Grade {{2}}) was marked absent on {{3}}. Please contact the school if this is unexpected.`
3. Add these in Vercel, then redeploy:

| Name | Value |
|---|---|
| `WHATSAPP_TOKEN` | Permanent access token |
| `WHATSAPP_PHONE_ID` | Phone number ID |
| `WHATSAPP_TEMPLATE` | Template name |
| `WHATSAPP_LANGUAGE` | Only if the template's language code is not `en` |
| `CRON_SECRET` | A long random string |

4. In GitHub: **Settings > Secrets and variables > Actions**, add `CRON_SECRET` with the same value.
5. On the Messages page, turn automatic sending on and save.

Parents must agree to receive messages. GitHub checks about every 15 minutes, can run late, and pauses schedules on a public repository after 60 days without activity. Unofficial WhatsApp Web libraries are **not** included.

---

## If something goes wrong

| Problem | Check |
|---|---|
| Website shows 404 | Pages source is **GitHub Actions**, and `BASE_PATH` matches the repository name |
| "Network error" on log in | The backend address in `pages.yml` and the `github.io` address in `main.py` |
| Backend error 500 | Vercel logs, and the format of `DATABASE_URL` |
| No email arrives | `SMTP_USER`, `SMTP_PASSWORD`, a redeploy, and the spam folder |
| Email link opens the wrong site | `APP_URL` |

## Good to know

- Every account is an admin, and there is no public sign-up.
- Times use India time, and 10-digit phone numbers get the `91` country code.
- Free Supabase projects pause after a period without use. Vercel's free plan is for non-commercial use.
