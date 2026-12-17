from alembic import context
from backend.db import engine

if engine is None:
    raise RuntimeError("Set a PostgreSQL DATABASE_URL before migrating a hosted deployment.")

with engine.begin() as connection:
    context.configure(connection=connection)
    with context.begin_transaction():
        context.run_migrations()
