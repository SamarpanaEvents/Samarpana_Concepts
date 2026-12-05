import os
from contextlib import asynccontextmanager
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from psycopg import sql
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

load_dotenv(Path(__file__).with_name(".env"))

JSON_COLUMNS = {"items", "packages", "reviews"}


@asynccontextmanager
async def connection():
    async with await psycopg.AsyncConnection.connect(
        os.environ["DATABASE_URL"],
        sslmode="require",
        connect_timeout=10,
        prepare_threshold=None,
        row_factory=dict_row,
    ) as conn:
        yield conn


async def query(statement, params=(), *, conn=None):
    if conn is None:
        async with connection() as active:
            return await query(statement, params, conn=active)
    cursor = await conn.execute(statement, params)
    return await cursor.fetchall() if cursor.description else cursor.rowcount


async def one(statement, params=(), *, conn=None):
    rows = await query(statement, params, conn=conn)
    return rows[0] if rows else None


def value(column, data):
    return Jsonb(data) if column in JSON_COLUMNS else data


async def insert(table, record, *, conn=None, ignore_conflict=False):
    columns = list(record)
    statement = sql.SQL("insert into {} ({}) values ({})").format(
        sql.Identifier("samarpana", table),
        sql.SQL(", ").join(map(sql.Identifier, columns)),
        sql.SQL(", ").join(sql.Placeholder() for _ in columns),
    )
    if ignore_conflict:
        statement += sql.SQL(" on conflict do nothing")
    return await query(statement, [value(k, record[k]) for k in columns], conn=conn)


async def update(table, key, identifier, changes, *, conn=None):
    assignments = sql.SQL(", ").join(
        sql.SQL("{} = %s").format(sql.Identifier(column)) for column in changes
    )
    statement = sql.SQL("update {} set {} where {} = %s").format(
        sql.Identifier("samarpana", table), assignments, sql.Identifier(key)
    )
    return await query(statement, [value(k, v) for k, v in changes.items()] + [identifier], conn=conn)
