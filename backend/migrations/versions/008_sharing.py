"""Owner-managed notebook invitations and independent viewer memberships."""
from alembic import op
import sqlalchemy as sa

revision = "008_sharing"
down_revision = "007_daily"


def upgrade():
    op.create_table("notebook_invites",
        sa.Column("book", sa.String(40), sa.ForeignKey("notebooks.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("code", sa.String(12), nullable=False, unique=True))
    op.create_table("notebook_members",
        sa.Column("book", sa.String(40), sa.ForeignKey("notebooks.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("person", sa.String(40), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True))
    op.create_index("ix_notebook_members_person", "notebook_members", ["person"])


def downgrade():
    op.drop_table("notebook_members")
    op.drop_table("notebook_invites")
