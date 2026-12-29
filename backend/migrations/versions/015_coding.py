"""Store foreground CodeLab intervals separately from notebook focus logs."""

from alembic import op
import sqlalchemy as sa

revision = "015_coding"
down_revision = "014_launch"


def upgrade():
    op.create_table(
        "coding_intervals",
        sa.Column(
            "owner",
            sa.String(40),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("started", sa.BigInteger(), primary_key=True),
        sa.Column("ended", sa.BigInteger(), nullable=False),
        sa.Column("subject", sa.String(12), nullable=False),
    )


def downgrade():
    op.drop_table("coding_intervals")
