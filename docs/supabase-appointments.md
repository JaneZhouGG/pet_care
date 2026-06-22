# Supabase Appointments

This project stores booking form submissions in `public.appointments`.

## Table

Migration:

```text
supabase/migrations/202606190001_create_appointments.sql
```

Fields mapped from the website form:

| Form field | Database column |
| --- | --- |
| 家长姓名 | `parent_name` |
| 联系电话 | `phone` |
| 宠物类型 | `pet_type` |
| 预约服务 | `service_type` |
| 备注 | `note` |

The table also stores `status`, `source`, `created_at`, and `updated_at`.

## Backend Write Path

Do not write appointments directly from the browser with the Supabase anon key.
The browser should submit the form to your backend API, and the backend should
insert into PostgreSQL through Supabase Session Pool.

Use the Supabase dashboard connection string for Session Pool mode and store it
only on the backend, for example:

```text
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require
```

Local development reads this value from `.env`:

```text
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require
PORT=8000
```

Start the backend web server with:

```bash
pnpm install
pnpm start
```

The appointment form posts to `POST /api/appointments`. If `DATABASE_URL` is
missing, the page shows a backend configuration error instead of silently doing
nothing.

Example insert SQL:

```sql
insert into public.appointments (
  parent_name,
  phone,
  pet_type,
  service_type,
  note
) values (
  $1,
  $2,
  $3,
  $4,
  $5
) returning id, status, created_at;
```

Use parameterized queries from the backend. Do not concatenate user input into
SQL strings.

## RLS

Row level security is enabled and public direct access is denied. This keeps
the table closed to browser-side Supabase client writes. Backend writes through
a privileged PostgreSQL connection can insert records while keeping database
credentials off the frontend.
