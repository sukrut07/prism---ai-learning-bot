from alembic import op
import sqlalchemy as sa

revision = "003_dashboard_notes"
down_revision = "002_jobs"

def upgrade():
    op.create_table("dashboard_notes",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("owner", sa.String(40), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("body", sa.Text, nullable=False),
        sa.Column("revision", sa.Integer, nullable=False))
    op.create_index("ix_dashboard_notes_owner", "dashboard_notes", ["owner"])

def downgrade():
    op.drop_table("dashboard_notes")
