"""Millisecond entry timestamps exceed PostgreSQL INTEGER."""
from alembic import op
import sqlalchemy as sa

revision = "006_entry_time"
down_revision = "005_learning"


def upgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.alter_column("entries", "created", type_=sa.BigInteger())


def downgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.alter_column("entries", "created", type_=sa.Integer())

