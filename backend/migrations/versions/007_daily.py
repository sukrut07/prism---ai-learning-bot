"""One authenticated visit per calendar date and an individual focus target."""
from alembic import op
import sqlalchemy as sa

revision = "007_daily"
down_revision = "006_entry_time"


def upgrade():
    op.add_column("users", sa.Column("focus_goal", sa.Integer(), nullable=False, server_default="50"))
    op.create_table(
        "study_visits",
        sa.Column("owner", sa.String(40), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("day", sa.Date(), primary_key=True),
    )


def downgrade():
    op.drop_table("study_visits")
    op.drop_column("users", "focus_goal")
