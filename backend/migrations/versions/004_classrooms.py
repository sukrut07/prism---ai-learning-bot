from alembic import op
from sqlalchemy import Column, ForeignKey, MetaData, String, Table
revision = "004_classrooms"
down_revision = "003_dashboard_notes"
meta = MetaData()
Table("users", meta, Column("id", String(40), primary_key=True))
classrooms = Table("classrooms", meta,
    Column("id", String(40), primary_key=True),
    Column("owner", ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
    Column("name", String(100), nullable=False), Column("meet", String(100), nullable=False),
    Column("invite", String(32), nullable=False, unique=True))
members = Table("class_members", meta,
    Column("room", ForeignKey("classrooms.id", ondelete="CASCADE"), primary_key=True),
    Column("person", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True))

def upgrade():
    classrooms.create(op.get_bind())
    members.create(op.get_bind())

def downgrade():
    members.drop(op.get_bind())
    classrooms.drop(op.get_bind())
