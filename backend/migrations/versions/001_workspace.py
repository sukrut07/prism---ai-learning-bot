from alembic import op
from sqlalchemy import Column, ForeignKey, Index, Integer, JSON, MetaData, String, Table, Text

revision = '001_workspace'
down_revision = None

meta = MetaData()
users = Table("users", meta, Column("id", String(40), primary_key=True),
              Column("name", String(80), unique=True, nullable=False), Column("password", Text, nullable=False))
sessions = Table("sessions", meta, Column("token", String(64), primary_key=True),
                 Column("user_id", ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
                 Column("expires", Integer, nullable=False))
books = Table("notebooks", meta, Column("id", String(40), primary_key=True),
              Column("owner", ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
              Column("title", String(120), nullable=False))
items = Table("entries", meta, Column("id", String(64), primary_key=True),
              Column("book", ForeignKey("notebooks.id", ondelete="CASCADE"), nullable=False),
              Column("kind", String(40), nullable=False), Column("title", String(200), nullable=False),
              Column("content", JSON, nullable=False), Column("revision", Integer, nullable=False),
              Column("created", Integer, nullable=False))
Index("entry_lookup", items.c.book, items.c.kind, items.c.created)

def upgrade():
    meta.create_all(op.get_bind())

def downgrade():
    meta.drop_all(op.get_bind())
