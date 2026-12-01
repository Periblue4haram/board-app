from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import sqlite3
import os
import datetime

DB_PATH = os.environ.get("DB_PATH", "/data/board.db")

app = FastAPI(title="게시판 API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_conn():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_conn()
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            author TEXT NOT NULL DEFAULT '익명',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """
    )
    conn.commit()
    conn.close()


init_db()


class PostCreate(BaseModel):
    title: str
    content: str
    author: Optional[str] = "익명"


class PostUpdate(BaseModel):
    title: str
    content: str


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/posts")
def list_posts():
    conn = get_conn()
    rows = conn.execute(
        "SELECT id, title, author, created_at, updated_at FROM posts ORDER BY id DESC"
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.get("/api/posts/{post_id}")
def get_post(post_id: int):
    conn = get_conn()
    row = conn.execute("SELECT * FROM posts WHERE id = ?", (post_id,)).fetchone()
    conn.close()
    if row is None:
        raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다")
    return dict(row)


@app.post("/api/posts", status_code=201)
def create_post(post: PostCreate):
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    conn = get_conn()
    cur = conn.execute(
        "INSERT INTO posts (title, content, author, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
        (post.title, post.content, post.author, now, now),
    )
    conn.commit()
    new_id = cur.lastrowid
    conn.close()
    return {"id": new_id}


@app.put("/api/posts/{post_id}")
def update_post(post_id: int, post: PostUpdate):
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    conn = get_conn()
    cur = conn.execute("SELECT id FROM posts WHERE id = ?", (post_id,))
    if cur.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다")
    conn.execute(
        "UPDATE posts SET title = ?, content = ?, updated_at = ? WHERE id = ?",
        (post.title, post.content, now, post_id),
    )
    conn.commit()
    conn.close()
    return {"status": "updated"}


@app.delete("/api/posts/{post_id}")
def delete_post(post_id: int):
    conn = get_conn()
    cur = conn.execute("SELECT id FROM posts WHERE id = ?", (post_id,))
    if cur.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다")
    conn.execute("DELETE FROM posts WHERE id = ?", (post_id,))
    conn.commit()
    conn.close()
    return {"status": "deleted"}
