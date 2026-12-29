# Handler: fresh setup with Claude

Handler manages student and teacher details, attendance, and WhatsApp messages to parents of absent students.
This file lets a new owner set up their own copy, with their own accounts and an empty database.

## How to use this file (new owner)

1. Create your own free accounts: [GitHub](https://github.com), [Supabase](https://supabase.com), [Vercel](https://vercel.com).
2. Use Claude Code (or another Claude session that can run commands and push to GitHub).
3. **Install these plugins and sign in to your own accounts. This is required before setup starts.**

| Plugin | Used for |
|---|---|
| **Supabase** | Creating the database and securing it |
| **Vercel** | Publishing the backend |
| **GitHub** | Uploading the code and publishing the website |
| **frontend-design** (optional) | Changing the look of the app |

4. Attach the project zip and send:

> Read SETUP.md in this zip and set up this project on my accounts using the Supabase, Vercel and GitHub plugins. Ask me before creating anything, and tell me which steps I must do myself. Never ask me to paste passwords or tokens into the chat.

No `.env` file is needed. All settings are typed into Vercel and GitHub.

---

## Instructions for Claude

Work through the steps in order and confirm each one works before the next.

### Rules

- **Use the Supabase, Vercel and GitHub plugins (their tools and skills) to do the work.** Check they are available first. If one is missing, ask the owner to install it and sign in, and wait.
- Use only the new owner's accounts. Do not call the previous owner's URLs.
- Ask before creating a project, repository or anything that could cost money.
- The owner types every secret directly into Supabase, Vercel or GitHub. Never ask for one in chat, print one or commit one.
- If a connector cannot do a step, give the owner short click-by-click instructions.

### What is in the project

| Part | Technology | Hosted on |
|---|---|---|
| `backend/` | FastAPI, SQLAlchemy | Vercel |
| `frontend/` | React, Vite, Tailwind | GitHub Pages |
| Database | Postgres | Supabase |
| `.github/workflows/pages.yml` | Publishes the website | GitHub Actions |
| `.github/workflows/messages.yml` | Triggers automatic messages | GitHub Actions |

### Step 1: GitHub

1. Ask the owner to create an empty repository (or create it if your tools allow). GitHub Pages on a free account needs it to be public.
2. Change the values that belong to the previous owner:

| File | Change |
|---|---|
| `.github/workflows/pages.yml` | `BASE_PATH` to `/<repository-name>/`, and the default API URL to the new backend URL |
| `.github/workflows/messages.yml` | The URL to `https://<new-backend>/messages/run` |
| `backend/main.py` | The `github.io` address in `allow_origins` to `https://<github-username>.github.io` |

3. Check that no `.env` file, password or token is in the files, then push to `main`.

### Step 2: Supabase

1. Create a new project (ask for the name and region first; choose one near the school).
2. The owner sets the database password in Supabase and keeps it private.
3. The owner copies the **Session pooler** connection string from **Connect**, changes `postgresql://` to `postgresql+psycopg://`, and puts in the password. This is `DATABASE_URL`. A password with characters such as `@` or `#` must be URL-encoded, so letters and numbers are easiest.
4. Do not create tables by hand. The backend creates them when it first starts.

### Step 3: Vercel (backend)

1. Create a project from the repository with **Root Directory** `backend` and the FastAPI preset.
2. The owner adds these under **Settings > Environment Variables**:

| Name | Value |
|---|---|
| `DATABASE_URL` | From step 2 |
| `SECRET_KEY` | A long random string |
| `ALGORITHM` | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` |
| `ADMIN_USERNAME` | Admin's name |
| `ADMIN_EMAIL` | Admin's login email |
| `ADMIN_PASSWORD` | A strong password |

Set all three `ADMIN_` values **before the first start**. Without them the app creates a public default login.

3. Deploy (redeploy after any variable change). Opening the backend URL should show `Student Management API running`.

#### Email (invitations and forgotten passwords)

1. The owner turns on 2-Step Verification for a Gmail account, then creates an [app password](https://myaccount.google.com/apppasswords).
2. The owner adds these in Vercel and redeploys:

| Name | Value |
|---|---|
| `SMTP_USER` | The Gmail address |
| `SMTP_PASSWORD` | The app password |
| `APP_URL` | `https://<github-username>.github.io/<repository-name>` |

### Step 4: Lock the database

After the first successful start, run this in Supabase (with the owner's permission). The app keeps working, and Supabase's public API can no longer read the data.

```sql
alter table public.users enable row level security;
alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.attendance enable row level security;
alter table public.teacher_attendance enable row level security;
```

The other tables already have it on. Run the Supabase security check afterwards.

### Step 5: Website (GitHub Pages)

1. In the repository: **Settings > Pages > Source: GitHub Actions**.
2. Run the **Deploy frontend to GitHub Pages** workflow.
3. The site is at `https://<github-username>.github.io/<repository-name>/`.

### Step 6: Check it works

- Log in with the admin email and password.
- Add a test student, mark them absent and save.
- Open **Messages**: the student appears, **Remove** and **Add back** work, and settings save.
- Open **Access**, create an OTP, and log in as a temporary user in a private window: only today's attendance should open.
- Delete the test student.

### Step 7: WhatsApp

**Free (works immediately):** the **Open in WhatsApp** button opens the message, and the admin presses send. Nothing to set up.

**Automatic (optional, paid):** uses Meta's WhatsApp Business Cloud API. Set it up only if the owner asks.

1. In [Meta for Developers](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started), the owner sets up WhatsApp Business, a sending number and a payment method.
2. Create a **Utility** template in English and wait for approval:
   `Dear parent, {{1}} (Grade {{2}}) was marked absent on {{3}}. Please contact the school if this is unexpected.`
3. The owner adds these in Vercel, then redeploys:

| Name | Value |
|---|---|
| `WHATSAPP_TOKEN` | Permanent access token |
| `WHATSAPP_PHONE_ID` | Phone number ID |
| `WHATSAPP_TEMPLATE` | Template name |
| `WHATSAPP_LANGUAGE` | Only if the template's language code is not `en` |
| `CRON_SECRET` | A long random string |

4. In GitHub: **Settings > Secrets and variables > Actions**, add `CRON_SECRET` with the same value.
5. On the Messages page, turn automatic sending on and save.

Parents must agree to receive messages. GitHub checks about every 15 minutes and can run late. It pauses schedules on a public repository after 60 days without activity.

Unofficial WhatsApp Web libraries are **not** included.

---

## Good to know

- Every account is an admin, and there is no public sign-up. Admins invite others from the **Access** page.
- Message times use India time, and 10-digit phone numbers get the `91` country code.
- Free Supabase projects pause after a period without use. Vercel's free plan is for non-commercial use.
