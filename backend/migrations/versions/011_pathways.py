"""Account-scoped adaptive pathways."""

import sqlalchemy as sa
from alembic import op

revision = "011_pathways"
down_revision = "010_career"


def upgrade():
    op.create_table(
        "pathways",
        sa.Column("owner", sa.String(40), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("revision", sa.Integer, nullable=False),
        sa.Column("data", sa.JSON, nullable=False),
    )


def downgrade():
    op.drop_table("pathways")
