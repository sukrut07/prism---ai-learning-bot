"""Opt-in Launchpad snapshots. Private drafts remain in the versioned pathway."""

from alembic import op
import sqlalchemy as sa

revision = "014_launch"
down_revision = "013_preferred_name"


def upgrade():
    op.create_table(
        "launch_shares",
        sa.Column(
            "owner",
            sa.String(40),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("token", sa.String(64), unique=True, nullable=False),
        sa.Column("expires", sa.BigInteger()),
        sa.Column("snapshot", sa.JSON(), nullable=False),
    )


def downgrade():
    op.drop_table("launch_shares")
