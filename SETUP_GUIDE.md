# Step-by-step setup

1. Install Python 3.12+ and Git. PostgreSQL is optional for local development.
2. Create a folder named `pharmacy-management` and extract this ZIP into it.
3. Open that folder in VS Code.
4. Create and activate a virtual environment:
   - macOS/Linux: `python3 -m venv .venv && source .venv/bin/activate`
   - Windows PowerShell: `py -m venv .venv; .venv\\Scripts\\Activate.ps1`
5. Install dependencies: `pip install -r requirements.txt`.
6. Copy `.env.example` to `.env`. The example uses SQLite and needs no database setup.
   To use PostgreSQL instead, set `DB_ENGINE=postgresql`, enter your credentials, and
   create a database named `pharmacy_db`.
7. Apply migrations: `python manage.py migrate`.
10. Create the first admin login: `python manage.py createsuperuser`.
11. Start server: `python manage.py runserver`.
12. Visit `http://127.0.0.1:8000/admin/` and create branches, medicines, batches, and users.
13. Visit `http://127.0.0.1:8000/api/docs/` to explore the API.

## Windows note
Use `copy .env.example .env` in Command Prompt, or `Copy-Item .env.example .env` in PowerShell.

## Important first-run sequence
Create a Branch in Django admin, then create users and assign each user a role and branch. Create Medicine records, then MedicineBatch records. Finally, add stock using `POST /api/inventory/add_stock/`.

SQLite is suitable for local development and evaluation. Use PostgreSQL for production,
especially for concurrent sales and row-level inventory locking.
