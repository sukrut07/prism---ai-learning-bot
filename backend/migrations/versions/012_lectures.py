"""Teacher lectures and per-member class records."""
import sqlalchemy as sa
from alembic import op

revision = "012_lectures"
down_revision = "011_pathways"


def upgrade():
    op.create_table("class_lectures",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("room", sa.String(40), sa.ForeignKey("classrooms.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("due", sa.Date, nullable=False),
        sa.Column("url", sa.Text, nullable=False),
        sa.Column("seconds", sa.Integer, nullable=False),
        sa.Column("questions", sa.JSON, nullable=False))
    op.create_table("class_progress",
        sa.Column("room", sa.String(40), sa.ForeignKey("classrooms.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("person", sa.String(40), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("revision", sa.Integer, nullable=False),
        sa.Column("data", sa.JSON, nullable=False))


def downgrade():
    op.drop_table("class_progress")
    op.drop_table("class_lectures")
