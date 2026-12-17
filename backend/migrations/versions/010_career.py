"""Account skill evidence and optional public resume."""

from alembic import op
import sqlalchemy as sa

revision = "010_career"
down_revision = "009_studio"


def upgrade():
    op.add_column("users", sa.Column("resume_token", sa.String(64)))
    op.create_table(
        "skill_attempts",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column(
            "owner", sa.String(40), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
        ),
        sa.Column("skill", sa.String(40), nullable=False),
        sa.Column("passed", sa.Integer, nullable=False),
        sa.Column("created", sa.BigInteger, nullable=False),
    )


def downgrade():
    op.drop_table("skill_attempts")
    op.drop_column("users", "resume_token")
