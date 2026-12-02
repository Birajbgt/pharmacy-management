# Pharmacy Management Test Report

**Run date:** 2026-12-02  
**Environment:** Local development with the project's SQLite configuration

## Result summary

| Check | Command | Result |
|---|---|---|
| Project test suite | `python manage.py test` | **PASS** — 9 tests |
| Django configuration | `python manage.py check` | **PASS** — no issues |
| Migration consistency | `python manage.py makemigrations --check --dry-run` | **PASS** — no model changes detected |
| Frontend dependency install | `cd frontend && npm install` | **PASS** — no vulnerabilities reported |
| React production build | `cd frontend && npm run build` | **PASS** |
| Frontend smoke check | Open `http://127.0.0.1:5173/` and request API through Vite proxy | **PASS** — login page rendered; unauthenticated API request returned expected `401` |

## Test coverage

The automated tests are in [`sales/tests.py`](./sales/tests.py):

1. **Successful checkout:** verifies that a sale reduces inventory, records the expected total, and creates a stock movement.
2. **Insufficient stock:** verifies checkout raises a validation error, leaves inventory unchanged, and does not create a partial sale.

Role-based user management is covered in [`accounts/tests.py`](./accounts/tests.py).
Medicine batch access and creation are covered in [`medicines/tests.py`](./medicines/tests.py).

## Run the checks again

Activate the virtual environment, then run from the project root:

```bash
python manage.py test
python manage.py check
python manage.py makemigrations --check --dry-run
```

The test suite was run with SQLite. PostgreSQL-specific behavior, including
concurrent sale processing and row-level locking, was not exercised in this run.
