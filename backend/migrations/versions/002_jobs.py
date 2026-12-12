from alembic import op
from sqlalchemy import Column, ForeignKey, Integer, MetaData, String, Table, Text
revision='002_jobs'
down_revision='001_workspace'
meta=MetaData()
Table("notebooks",meta,Column("id",String(40),primary_key=True))
jobs = Table("jobs",meta,Column("id",String(40),primary_key=True),
             Column("book",ForeignKey("notebooks.id",ondelete="CASCADE"),nullable=False,index=True),
             Column("request_key",String(64),unique=True,nullable=False),Column("prompt",Text,nullable=False),
             Column("state",String(20),nullable=False),Column("updated",Integer,nullable=False),
             Column("attempts",Integer,nullable=False),Column("lease",String(40)),
             Column("result",String(64)),Column("error",Text))

def upgrade():
    jobs.create(op.get_bind())

def downgrade():
    jobs.drop(op.get_bind())
