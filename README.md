# Mini Pharmacy Management Backend

A REST API for managing a multi-branch pharmacy. The project is built with Django
and Django REST Framework and provides JWT authentication, role-aware access,
medicine and batch records, branch inventory, stock movement history, and sales
checkout. A React dashboard provides a basic web interface for those workflows.

## Project overview

The API supports the main pharmacy workflows:

- Register users and authenticate with access and refresh JWTs.
- Assign users roles (`SUPER_ADMIN`, `BRANCH_ADMIN`, or `STAFF`) and optionally
  associate them with a branch. Newly registered users have the `STAFF` role.
- Manage branches, medicines, and medicine batches.
- View branch inventory and stock movement history.
- Add stock and check out sales against available inventory.
- Browse an interactive Swagger UI and generated OpenAPI schema.
- Use the React dashboard to manage records and complete sales with role-aware
  navigation and forms.

### Data and transaction design

- Inventory is unique for each branch and medicine batch; database constraints
  prevent negative stock.
- A sale and its sale items, inventory deductions, and stock movement records
  are handled together in a database transaction.
- Sale processing locks inventory rows before checking and deducting stock.
  PostgreSQL is recommended for production and concurrent sales. SQLite is the
  simplest choice for local development and evaluation.

## Technology

- Python 3.12+
- Django 5.2
- Django REST Framework
- Simple JWT
- SQLite for local development; PostgreSQL 14+ is also supported
- drf-spectacular / Swagger UI

## Local setup

The default configuration uses SQLite. No database server or database password
is required.

### Linux and macOS

From a terminal, run:

```bash
git clone https://github.com/Birajbgt/pharmacy-management.git
cd pharmacy-management
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

### Windows PowerShell

Run these commands from PowerShell:

```powershell
git clone https://github.com/Birajbgt/pharmacy-management.git
cd pharmacy-management
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

### Start the React frontend

Start Django first in one terminal. Open a second terminal at the project root:

```bash
cd frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5173/>. The Vite development server proxies `/api`
requests to Django at `http://127.0.0.1:8000`, so keep both development servers
running. Sign in with a Django superuser or an account created through the
registration form. New registrations receive the `STAFF` role.

To build the frontend for deployment:

```bash
cd frontend
npm run build
```

The generated static assets are placed in `frontend/dist`. Configure the
deployment web server to serve those assets and proxy `/api/` requests to
Django. The development proxy is not a production server.

If PowerShell prevents environment activation, either allow scripts for the
current terminal with `Set-ExecutionPolicy -Scope Process -ExecutionPolicy
RemoteSigned` or invoke the environment's Python directly:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py createsuperuser
.\.venv\Scripts\python.exe manage.py runserver
```

### Open the application

Keep the development server running, then visit:

- Swagger API documentation: <http://127.0.0.1:8000/api/docs/>
- Django admin: <http://127.0.0.1:8000/admin/>
- OpenAPI schema: <http://127.0.0.1:8000/api/schema/>

Log in to Django admin with the superuser created during setup. Create a branch,
then create medicines and batches. Register staff through the API or admin and
assign their role and branch in Django admin as appropriate. A Django
superuser's pharmacy role defaults to `STAFF`; in Django admin, edit that user
and set the pharmacy role to `SUPER_ADMIN` before expecting super-admin access
in the dashboard.

## PostgreSQL setup (optional)

Install and start PostgreSQL, then create a database and a database user with
access to it. For example, from a PostgreSQL prompt as a database administrator:

```sql
CREATE USER pharmacy_user WITH PASSWORD 'choose-a-local-password';
CREATE DATABASE pharmacy_db OWNER pharmacy_user;
```

Edit `.env` and set the matching connection values:

```dotenv
DB_ENGINE=postgresql
DB_NAME=pharmacy_db
DB_USER=pharmacy_user
DB_PASSWORD=choose-a-local-password
DB_HOST=localhost
DB_PORT=5432
```

Then apply migrations and start Django as in the local setup. Keep `.env` private
and do not commit real credentials.

## API reference

All API routes are under `/api/`. Protected endpoints require an access JWT in
the HTTP `Authorization` header. In Swagger UI, use **Authorize** and provide
the access token returned by the token endpoint.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/login/` | Authenticate and obtain access and refresh tokens |
| `POST` | `/api/auth/register/` | Register a basic staff user |
| `GET` | `/api/auth/me/` | Get the authenticated user's profile |
| `GET`, `PATCH` | `/api/auth/users/` | List and update users (super admin only) |
| `POST` | `/api/token/` | Obtain access and refresh tokens |
| `POST` | `/api/token/refresh/` | Refresh an access token |
| `GET`, `POST`, etc. | `/api/branches/` | Manage branches (super admin) |
| `GET`, `POST`, etc. | `/api/medicines/` | Manage medicines (branch admin or super admin) |
| `GET`, `POST`, etc. | `/api/batches/` | Manage medicine batches (branch admin or super admin) |
| `GET` | `/api/inventory/` | List inventory visible to the user's branch |
| `POST` | `/api/inventory/add_stock/` | Add stock (branch admin or super admin) |
| `GET` | `/api/stock-movements/` | List stock movements visible to the user's branch |
| `GET` | `/api/sales/` | List sales visible to the user's branch |
| `POST` | `/api/sales/checkout/` | Create a sale for the user's branch |

Super admins can access data across branches. Other users are scoped to their
assigned branch. Branch creation and management is restricted to super admins.
The frontend hides actions outside the user's role; Django API permissions remain
the enforcement boundary for all data changes.

| Dashboard role | Available workflows |
|---|---|
| Super admin | Manage branches and user roles; manage medicines and batches; view all inventory, movements, and sales; receive stock and check out sales across active branches |
| Branch admin | Manage medicines and batches; view assigned-branch inventory, movements, and sales; receive stock and check out sales for the assigned branch |
| Staff | View assigned-branch inventory, movements, and sales; check out sales for the assigned branch |

### Token example

Send credentials to `POST /api/auth/login/`:

```json
{
  "username": "your-username",
  "password": "your-password"
}
```

Use the returned `access` token to authorize protected API requests.

### Add-stock example

```json
{
  "branch": 1,
  "batch": 1,
  "quantity": 20,
  "note": "Initial stock"
}
```

Send this body to `POST /api/inventory/add_stock/`.

### Sales checkout example

Send this body to `POST /api/sales/checkout/`:

```json
{
  "branch": 1,
  "items": [
    {"batch": 1, "quantity": 2},
    {"batch": 2, "quantity": 1}
  ]
}
```

## Automated tests

The sale workflow tests are kept in [`sales/tests.py`](./sales/tests.py). They
verify that a successful sale deducts inventory and creates a stock movement,
and that an insufficient-stock sale is rejected without changing inventory or
leaving a partial sale in the database.

Run just these focused tests:

```bash
python manage.py test sales
```

Run all project tests and development checks:

```bash
python manage.py test
python manage.py check
python manage.py makemigrations --check --dry-run
```

The initial app migrations are included in the repository. `migrate` applies
them; use `makemigrations` only when you change Django models.

See the [test report](./TEST_REPORT.md) for the latest recorded verification
results and coverage summary.

## Configuration

Environment values are loaded from `.env` when present. `.env.example` contains
the local SQLite defaults. Common settings:

| Variable | Purpose | Default |
|---|---|---|
| `SECRET_KEY` | Django secret key | Development-only fallback |
| `DEBUG` | Enable Django debug mode | `False` |
| `ALLOWED_HOSTS` | Comma-separated allowed hostnames | `localhost,127.0.0.1` |
| `DB_ENGINE` | Database engine: `sqlite` or `postgresql` | `sqlite` |
| `DB_NAME` | SQLite file path or PostgreSQL database name | `db.sqlite3` for SQLite |
| `DB_USER`, `DB_PASSWORD` | PostgreSQL credentials | `postgres`, empty password |
| `DB_HOST`, `DB_PORT` | PostgreSQL address | `localhost`, `5432` |

Do not use the development secret key or `DEBUG=True` in a production deployment.
Configure production secrets, allowed hosts, HTTPS, and database credentials
through the deployment environment.
