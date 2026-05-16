// src/api/client.js
// 所有后端接口的封装，baseUrl 从全局 store 读取


let _baseUrl = localStorage.getItem('agentBaseUrl') || 'http://localhost:8000'

export const getBaseUrl = () => _baseUrl
export const setBaseUrl = (url) => {
  _baseUrl = url.replace(/\/$/, '')
  localStorage.setItem('agentBaseUrl', _baseUrl)
}

// ── 通用 fetch 封装 ─────────────────────────────────────
async function request(path, options = {}) {
  const res = await fetch(`${_baseUrl}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })
  if (!res.ok) {
    let detail = `HTTP ${res.status}`
    try { const j = await res.json(); detail = j.detail || detail } catch {}
    throw new Error(detail)
  }
  return res.json()
}

// ── Health ──────────────────────────────────────────────
export const apiHealth = () => request('/health')

// ── Chat（普通，非流式）────────────────────────────────
export const apiChat = (question, thread_id = '') =>
  request('/chat', { method: 'POST', body: JSON.stringify({ question, thread_id }) })

// ── Chat Stream（SSE）──────────────────────────────────
// onToken(token: string, fullText: string) 每个 token 回调
// onDone(threadId: string)  结束回调
// onError(msg: string)      错误回调
// 返回 controller（调用 controller.abort() 可中断）
export function apiChatStream({ question, thread_id = '', onToken, onDone, onError }) {
  const controller = new AbortController()
  const params = new URLSearchParams({ question, thread_id })
  let fullText = ''
  let resolvedThreadId = thread_id

  ;(async () => {
    try {
      const res = await fetch(`${_baseUrl}/chat/stream?${params}`, {
        signal: controller.signal,
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)

      // 从响应 header 读取服务端分配的 thread_id
      const headerTid = res.headers.get('x-thread-id')
      if (headerTid) resolvedThreadId = headerTid

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })

        const lines = buf.split('\n')
        buf = lines.pop() // 保留未完整的行

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6)

       
          
          // ✅ 先判断控制指令，再处理内容
       if (data.startsWith('[DONE')) {
                    const tid = data.includes(':') ? data.split(':')[1].replace(']', '') : resolvedThreadId
                     console.log('onDone tid:', tid)  
                    onDone?.(tid); return
                  }
      if (data.startsWith('[ERROR]')) { onError?.(data.slice(7).trim()); return }
          
          fullText += data       // ← 只有普通 token 才追加
          onToken?.(data, fullText)
        }
      }
      onDone?.(resolvedThreadId)
    } catch (e) {
      if (e.name !== 'AbortError') onError?.(e.message)
    }
  })()

  return controller
}

// ── Session ─────────────────────────────────────────────
export const apiNewSession    = () => request('/session/new', { method: 'POST' })
export const apiClearSession  = (thread_id) => request(`/session/${thread_id}`, { method: 'DELETE' })

// ── Memory ──────────────────────────────────────────────
export const apiListMemory    = () => request('/memory')
export const apiPutMemory     = (key, value) => request('/memory', { method: 'POST', body: JSON.stringify({ key, value }) })
export const apiDeleteMemory  = (key) => request(`/memory/${encodeURIComponent(key)}`, { method: 'DELETE' })
