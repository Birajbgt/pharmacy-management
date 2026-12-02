# Pharmacy Management Project Setup

This guide walks through a complete local setup. The project defaults to SQLite,
so PostgreSQL is not needed to run it locally.

## Requirements

- Python 3.12 or newer
- Git
- Internet access to install the Python packages

PostgreSQL 14 or newer is optional for local use and recommended for production.

## Linux or macOS

Open a terminal and run each command from the directory where you want the
project:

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

When prompted by `createsuperuser`, enter the username, email (if requested),
and password for your local admin account. Django will use the SQLite database
file `db.sqlite3` in the project directory.

## Windows PowerShell

Open PowerShell and run:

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

If PowerShell blocks activation, run
`Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned` in that
PowerShell window and activate again. Alternatively, skip activation and prefix
the Python commands with `.\.venv\Scripts\python.exe`.

## Windows Command Prompt

Open Command Prompt and run:

```bat
git clone https://github.com/Birajbgt/pharmacy-management.git
cd pharmacy-management
py -m venv .venv
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install -r requirements.txt
copy .env.example .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

## Open and initialize the application

After `runserver` starts, leave the terminal open and visit:

- API documentation: <http://127.0.0.1:8000/api/docs/>
- Admin site: <http://127.0.0.1:8000/admin/>

Sign in to Django admin with the superuser credentials created above. For initial
data, create a branch, then medicines and medicine batches. Create or register
staff users and assign each user an appropriate role and branch.

The Django superuser's pharmacy role initially defaults to `STAFF`. In Django
admin, open the user record and set its pharmacy role to `SUPER_ADMIN` to enable
the super-admin dashboard and API permissions. Assign branches to branch admins
and staff as well.

To stop the local server, press `Ctrl+C` in its terminal.

## Start the React frontend

Keep the Django server running. In a second terminal, move to the project root
and run:

```bash
cd frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5173/>. The Vite development server forwards `/api`
requests to the Django server on port `8000`. Keep both terminals open while
using the application. Sign in with the superuser after setting its pharmacy
role to `SUPER_ADMIN` in Django admin, or register a new account (new accounts
have the `STAFF` role).

Build static frontend files with:

```bash
cd frontend
npm run build
```

The build is written to `frontend/dist`. A production web server must serve
these static files and forward API requests to Django; do not use Vite's
development server as a production server.

## Optional PostgreSQL configuration

Use this section only if you want PostgreSQL instead of the default SQLite.
Install and start PostgreSQL, create a database and an account with permission
to use it, then edit `.env`:

```dotenv
DB_ENGINE=postgresql
DB_NAME=pharmacy_db
DB_USER=pharmacy_user
DB_PASSWORD=your-local-database-password
DB_HOST=localhost
DB_PORT=5432
```

Apply migrations and run the project as above. The `psycopg` driver is already
included in `requirements.txt`. Keep `.env` private; never commit real passwords
or production secrets.

## Common commands

Run these commands from the project directory with the virtual environment
activated:

```bash
python manage.py migrate
python manage.py test sales
python manage.py test
python manage.py check
python manage.py makemigrations --check --dry-run
```

The focused `sales` test command covers inventory deduction and rollback on
insufficient stock. The project includes its initial migrations; `migrate`
creates the database tables. Run `makemigrations` only after changing models.

See the [test report](./TEST_REPORT.md) for the latest recorded test and
configuration-check results.
