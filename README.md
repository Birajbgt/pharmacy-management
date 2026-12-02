# Mini Pharmacy Management Backend

A Django REST Framework backend for a multi-branch pharmacy. Implements JWT authentication, role-based access, medicines/batches, branch inventory, stock movements, sales invoices, transactional stock deduction, and Swagger docs.

## Requirements
- Python 3.12+
- SQLite for local development (included with Python), or PostgreSQL 14+
- Git

## Setup (macOS/Linux)
```bash
git clone <your-repository-url>
cd pharmacy-management
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```
The example configuration uses SQLite, so no database service or credentials are
needed for local development. To use PostgreSQL, set `DB_ENGINE=postgresql` in `.env`,
enter your PostgreSQL credentials, and create the database:
```sql
CREATE DATABASE pharmacy_db;
```
Then run:
```bash
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```
API docs: http://127.0.0.1:8000/api/docs/

## Authentication
Obtain JWT:
`POST /api/token/` with `{"username":"...","password":"..."}`.
Send `Authorization: Bearer <access>` on protected requests.
Register a basic staff user: `POST /api/auth/register/`. Assign roles and branches through Django admin or a controlled admin endpoint.

## Main endpoints
- `POST /api/auth/register/`, `GET /api/auth/me/`
- `POST /api/token/`, `POST /api/token/refresh/`
- `/api/branches/` (Super Admin)
- `/api/medicines/` (Branch Admin/Super Admin)
- `GET /api/inventory/`
- `POST /api/inventory/add_stock/` body: `branch`, `batch`, `quantity`, optional `note`
- `GET /api/stock-movements/`
- `POST /api/sales/checkout/` body:
```json
{
  "branch": 1,
  "items": [
    {"batch": 1, "quantity": 2},
    {"batch": 2, "quantity": 1}
  ]
}
```
- `GET /api/sales/`
- `GET /api/schema/`, `/api/docs/`

## Important implementation notes
- Sale creation is wrapped in `transaction.atomic`.
- Inventory rows are locked with `select_for_update()` before stock is checked and deducted.
- The database also has a non-negative inventory check constraint and unique branch/batch constraint.
- Sale items and stock movement records are written in the same transaction. Any exception rolls the complete operation back.
- For production, add throttling, audit logging, stricter serializers, pagination, secure deployment settings, and dedicated integration tests using PostgreSQL.
- SQLite is for local development only; PostgreSQL is recommended for production and concurrent sales.

## Testing
```bash
python manage.py test
```

## GitHub
```bash
git init
git add .
git commit -m "Build pharmacy management backend"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```
