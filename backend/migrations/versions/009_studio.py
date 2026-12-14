"""Keep assessment keys and shared boards separate from notebook exports."""
from alembic import op
import sqlalchemy as sa

revision = "009_studio"
down_revision = "008_sharing"


def upgrade():
    op.create_table("studio_data",
        sa.Column("book", sa.String(40), sa.ForeignKey("notebooks.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("kind", sa.String(32), primary_key=True),
        sa.Column("content", sa.JSON, nullable=False),
        sa.Column("revision", sa.Integer, nullable=False))


def downgrade():
    op.drop_table("studio_data")
