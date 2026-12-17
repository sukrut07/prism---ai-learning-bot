"""Keep a private preferred name separate from the public account handle."""
import sqlalchemy as sa
from alembic import op

revision = "013_preferred_name"
down_revision = "012_lectures"


def upgrade():
    op.add_column("users", sa.Column("preferred_name", sa.String(60)))


def downgrade():
    op.drop_column("users", "preferred_name")
