// src/components/SessionPanel.jsx
import { useState } from 'react'
import { Plus, Trash2, RefreshCw, Copy, Check } from 'lucide-react'
import { apiNewSession, apiClearSession } from '../api/client.js'

export default function SessionPanel() {
  const [sessions,  setSessions]  = useState([])
  const [loading,   setLoading]   = useState(false)
  const [clearId,   setClearId]   = useState('')
  const [manualId,  setManualId]  = useState('')
  const [copied,    setCopied]    = useState(null)
  const [log,       setLog]       = useState([])

  const addLog = (type, msg) =>
    setLog(l => [{ type, msg, ts: new Date().toLocaleTimeString() }, ...l].slice(0, 30))

  const createSession = async () => {
    setLoading(true)
    try {
      const res = await apiNewSession()
      setSessions(s => [{ ...res, label:'新会话' }, ...s])
      addLog('ok', `✓ 创建会话：${res.thread_id}`)
    } catch (e) {
      addLog('err', `✗ 创建失败：${e.message}`)
    } finally { setLoading(false) }
  }

  const clearSession = async (tid) => {
    setLoading(true)
    try {
      const res = await apiClearSession(tid)
      addLog(res.success ? 'ok' : 'warn',
        res.success ? `✓ 已清除：${tid}` : `⚠ 清除警告：${res.warning||res.error}`)
      if (res.success) setSessions(s => s.filter(x => x.thread_id !== tid))
    } catch (e) {
      addLog('err', `✗ 清除失败：${e.message}`)
    } finally { setLoading(false) }
  }

  const clearManual = async () => {
    if (!manualId.trim()) return
    await clearSession(manualId.trim())
    setManualId('')
  }

  const copyTid = (tid) => {
    navigator.clipboard.writeText(tid).then(() => {
      setCopied(tid)
      setTimeout(() => setCopied(null), 1500)
    })
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:18 }} className="fade-up">

      {/* Create */}
      <div style={styles.card}>
        <div style={styles.cardTitle}>新建会话</div>
        <p style={styles.desc}>生成新的 thread_id，可复制到聊天面板使用。</p>
        <button onClick={createSession} disabled={loading} style={styles.primaryBtn}>
          {loading ? <span style={styles.spinner}/> : <Plus size={14}/>}
          新建会话
        </button>
      </div>

      {/* Manual clear */}
      <div style={styles.card}>
        <div style={styles.cardTitle}>清除会话历史</div>
        <p style={styles.desc}>输入 thread_id 清除该会话的 checkpoint（不可恢复）。</p>
        <div style={{ display:'flex', gap:8, marginTop:12 }}>
          <input
            value={manualId}
            onChange={e=>setManualId(e.target.value)}
            placeholder="输入 thread_id…"
            style={styles.input}
          />
          <button onClick={clearManual} disabled={!manualId.trim()||loading} style={styles.dangerBtn}>
            <Trash2 size={14}/> 清除
          </button>
        </div>
      </div>

      {/* Session list */}
      {sessions.length > 0 && (
        <div style={styles.card}>
          <div style={styles.cardTitle}>本次创建的会话</div>
          <div style={{ display:'flex', flexDirection:'column', gap:8, marginTop:12 }}>
            {sessions.map(s => (
              <div key={s.thread_id} style={styles.sessionRow}>
                <code style={styles.tid}>{s.thread_id}</code>
                <span style={{ fontSize:11, color:'var(--sub)', fontFamily:'var(--mono)' }}>
                  {new Date(s.created_at * 1000).toLocaleTimeString()}
                </span>
                <button onClick={()=>copyTid(s.thread_id)} style={styles.iconBtn} title="复制">
                  {copied===s.thread_id ? <Check size={13} color="var(--ok)"/> : <Copy size={13}/>}
                </button>
                <button onClick={()=>clearSession(s.thread_id)} disabled={loading} style={styles.iconBtn} title="清除">
                  <Trash2 size={13}/>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Log */}
      {log.length > 0 && (
        <div style={styles.card}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <div style={styles.cardTitle}>操作日志</div>
            <button onClick={()=>setLog([])} style={styles.iconBtn}><Trash2 size={12}/></button>
          </div>
          <div style={{ marginTop:10, display:'flex', flexDirection:'column', gap:4 }}>
            {log.map((l, i) => (
              <div key={i} style={{ fontFamily:'var(--mono)', fontSize:11.5,
                color: l.type==='ok'?'var(--ok)':l.type==='err'?'var(--err)':'var(--warn)',
                display:'flex', gap:8 }}>
                <span style={{ color:'var(--sub)', flexShrink:0 }}>{l.ts}</span>
                <span>{l.msg}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

const styles = {
  card: {
    background:'var(--s1)', border:'1px solid var(--border)',
    borderRadius:'var(--r-lg)', padding:'18px 20px',
  },
  cardTitle: {
    fontFamily:'var(--mono)', fontSize:12, fontWeight:600,
    color:'var(--sub)', letterSpacing:'.06em', textTransform:'uppercase',
    marginBottom:6,
  },
  desc: { fontSize:12.5, color:'var(--sub)', lineHeight:1.6 },
  input: {
    flex:1, padding:'8px 12px', background:'var(--s2)',
    border:'1px solid var(--border)', borderRadius:8,
    color:'var(--text)', fontFamily:'var(--mono)', fontSize:12.5, outline:'none',
  },
  primaryBtn: {
    marginTop:12, display:'inline-flex', alignItems:'center', gap:6,
    padding:'8px 18px', background:'var(--accent)', border:'none',
    borderRadius:8, color:'#fff', cursor:'pointer',
    fontFamily:'var(--sans)', fontSize:13, fontWeight:500,
  },
  dangerBtn: {
    display:'flex', alignItems:'center', gap:6, padding:'8px 14px',
    background:'rgba(248,113,113,.12)', border:'1px solid rgba(248,113,113,.25)',
    borderRadius:8, color:'var(--err)', cursor:'pointer',
    fontFamily:'var(--sans)', fontSize:13, whiteSpace:'nowrap',
  },
  sessionRow: {
    display:'flex', alignItems:'center', gap:10,
    padding:'9px 12px', background:'var(--s2)',
    border:'1px solid var(--border)', borderRadius:8,
  },
  tid: {
    flex:1, fontFamily:'var(--mono)', fontSize:12, color:'var(--accent)',
    overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
  },
  iconBtn: {
    padding:5, background:'none', border:'none',
    color:'var(--sub)', cursor:'pointer', display:'flex',
    borderRadius:6, transition:'color .15s',
  },
  spinner: {
    display:'inline-block', width:12, height:12,
    border:'2px solid rgba(255,255,255,.2)',
    borderTopColor:'#fff', borderRadius:'50%',
    animation:'spin .6s linear infinite',
  },
}
