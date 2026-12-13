"""Versioned learning state, notebook-linked notes and shared deadlines."""
from alembic import op
import sqlalchemy as sa

revision = "005_learning"
down_revision = "004_classrooms"


def upgrade():
    op.create_table("study_state",
        sa.Column("book", sa.String(40), sa.ForeignKey("notebooks.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("data", sa.JSON, nullable=False),
        sa.Column("revision", sa.Integer, nullable=False),
        sa.Column("updated", sa.BigInteger, nullable=False))
    op.add_column("dashboard_notes", sa.Column("book", sa.String(40)))
    op.add_column("dashboard_notes", sa.Column("tags", sa.String(240)))
    op.create_table("assignments",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("room", sa.String(40), sa.ForeignKey("classrooms.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("due", sa.String(10), nullable=False),
        sa.Column("material", sa.Text, nullable=False))


def downgrade():
    op.drop_table("assignments")
    op.drop_column("dashboard_notes", "tags")
    op.drop_column("dashboard_notes", "book")
    op.drop_table("study_state")

