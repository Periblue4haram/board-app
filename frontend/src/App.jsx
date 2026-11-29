import { useEffect, useState } from 'react'
import './App.css'

const API_BASE = import.meta.env.VITE_API_BASE || '/api'

function App() {
  const [posts, setPosts] = useState([])
  const [selected, setSelected] = useState(null)
  const [mode, setMode] = useState('list') // list | new | edit | view
  const [form, setForm] = useState({ title: '', content: '', author: '' })
  const [error, setError] = useState('')

  const loadPosts = () => {
    fetch(`${API_BASE}/posts`)
      .then((r) => r.json())
      .then(setPosts)
      .catch(() => setError('게시글 목록을 불러오지 못했습니다'))
  }

  useEffect(() => {
    loadPosts()
  }, [])

  const openNew = () => {
    setForm({ title: '', content: '', author: '' })
    setMode('new')
  }

  const openView = (id) => {
    fetch(`${API_BASE}/posts/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setSelected(data)
        setMode('view')
      })
  }

  const openEdit = () => {
    setForm({ title: selected.title, content: selected.content })
    setMode('edit')
  }

  const submitNew = (e) => {
    e.preventDefault()
    fetch(`${API_BASE}/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
      .then((r) => r.json())
      .then(() => {
        loadPosts()
        setMode('list')
      })
      .catch(() => setError('작성에 실패했습니다'))
  }

  const submitEdit = (e) => {
    e.preventDefault()
    fetch(`${API_BASE}/posts/${selected.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: form.title, content: form.content }),
    })
      .then(() => {
        loadPosts()
        openView(selected.id)
      })
      .catch(() => setError('수정에 실패했습니다'))
  }

  const remove = (id) => {
    if (!confirm('정말 삭제하시겠습니까?')) return
    fetch(`${API_BASE}/posts/${id}`, { method: 'DELETE' })
      .then(() => {
        loadPosts()
        setMode('list')
      })
      .catch(() => setError('삭제에 실패했습니다'))
  }

  return (
    <div className="board-wrap">
      <header className="board-header">
        <h1>📋 게시판</h1>
        {mode !== 'list' && (
          <button className="btn ghost" onClick={() => setMode('list')}>
            ← 목록으로
          </button>
        )}
      </header>

      {error && <p className="error">{error}</p>}

      {mode === 'list' && (
        <div>
          <div className="toolbar">
            <button className="btn primary" onClick={openNew}>
              글쓰기
            </button>
          </div>
          <table className="post-table">
            <thead>
              <tr>
                <th>번호</th>
                <th>제목</th>
                <th>작성자</th>
                <th>작성일</th>
              </tr>
            </thead>
            <tbody>
              {posts.length === 0 && (
                <tr>
                  <td colSpan="4" className="empty">
                    게시글이 없습니다
                  </td>
                </tr>
              )}
              {posts.map((p) => (
                <tr key={p.id} onClick={() => openView(p.id)} className="row">
                  <td>{p.id}</td>
                  <td>{p.title}</td>
                  <td>{p.author}</td>
                  <td>{new Date(p.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {mode === 'new' && (
        <form className="post-form" onSubmit={submitNew}>
          <input
            placeholder="작성자"
            value={form.author}
            onChange={(e) => setForm({ ...form, author: e.target.value })}
          />
          <input
            placeholder="제목"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <textarea
            placeholder="내용"
            required
            rows={10}
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
          />
          <button className="btn primary" type="submit">
            등록
          </button>
        </form>
      )}

      {mode === 'view' && selected && (
        <div className="post-view">
          <h2>{selected.title}</h2>
          <p className="meta">
            작성자: {selected.author} · {new Date(selected.created_at).toLocaleString()}
          </p>
          <div className="content">{selected.content}</div>
          <div className="toolbar">
            <button className="btn" onClick={openEdit}>
              수정
            </button>
            <button className="btn danger" onClick={() => remove(selected.id)}>
              삭제
            </button>
          </div>
        </div>
      )}

      {mode === 'edit' && selected && (
        <form className="post-form" onSubmit={submitEdit}>
          <input
            placeholder="제목"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <textarea
            placeholder="내용"
            required
            rows={10}
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
          />
          <button className="btn primary" type="submit">
            저장
          </button>
        </form>
      )}
    </div>
  )
}

export default App
