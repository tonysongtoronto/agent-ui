# Agent UI — 使用说明

React 前端测试界面，配套 `api.py` 后台服务使用。

---

## 目录结构

```
AI_Python/
  mcp-server-template/     ← 后端（已有）
    api.py
    langgraph_parallel_agent.py
    ...
  agent-ui/                ← 前端（本项目）
    src/
      api/client.js        → 所有 API 请求封装
      hooks/useHealth.js   → 健康检查 Hook
      components/
        HealthPanel.jsx    → 服务状态面板
        ChatPanel.jsx      → 单次对话（流式 + 同步）
        BatchPanel.jsx     → 批量测试
        MultiTurnPanel.jsx → 多轮对话时间线
        SessionPanel.jsx   → 会话管理
        MemoryPanel.jsx    → 全局记忆管理
      App.jsx              → 主布局 + 导航
    Dockerfile
    package.json
```

---

## 第一步：确认后端在运行

```powershell
# 在 mcp-server-template 目录下
uvicorn api:app --host 0.0.0.0 --port 8000 --reload
```

访问 http://localhost:8000/health 确认返回 JSON。

---

## 第二步：安装前端依赖

```powershell
# 进入 agent-ui 目录
cd agent-ui
npm install
```

首次安装会下载依赖包（约 1-2 分钟）。

---

## 第三步：启动开发服务器

```powershell
npm run dev
```

看到如下输出即表示成功：
```
  VITE v5.x  ready in xxx ms
  ➜  Local:   http://localhost:3000/
  ➜  Network: http://0.0.0.0:3000/
```

浏览器打开 http://localhost:3000

---

## 第四步：使用说明

### 顶部 Base URL 输入框
- 默认 `http://localhost:8000`
- 如果后端在其他地址，直接修改，按 Enter 生效
- 设置会自动保存到浏览器 localStorage

### 六个面板

| 面板 | 功能 |
|------|------|
| Health | 实时监控后端状态、工具数量、数据库路径 |
| Chat | 单次对话，支持流式/同步切换，多轮记忆 |
| Batch Test | 批量测试，支持顺序/并行执行，进度条 |
| Multi-Turn | 多轮对话时间线，验证跨轮记忆效果 |
| Sessions | 新建/清除会话 Checkpoint |
| Memory | 全局记忆增删查（AsyncSqliteStore） |

---

## 生产构建

```powershell
npm run build
# 生成 dist/ 目录，可部署到任何静态文件服务器
```

---

## Docker 部署（将来）

```bash
# 构建镜像
docker build -t agent-ui .

# 运行（UI 在 3000，后端在 8000）
docker run -d -p 3000:80 agent-ui
```

### docker-compose.yml（前后端一起）

```yaml
version: '3.8'
services:
  api:
    build: ../mcp-server-template
    ports:
      - "8000:8000"
    environment:
      - DEEPSEEK_API_KEY=${DEEPSEEK_API_KEY}
      - CHECKPOINT_DB=/data/checkpoints.db
    volumes:
      - ./data:/data

  ui:
    build: ./agent-ui
    ports:
      - "3000:80"
    depends_on:
      - api
```

```bash
docker-compose up -d
```

---

## 常见问题

**Q: 打开页面后 Health 显示「连接失败」**
A: 确认后端已启动（`uvicorn api:app --port 8000 --reload`），Base URL 正确。

**Q: Chat 发消息没反应**
A: 查看浏览器控制台（F12），通常是 CORS 或后端未就绪。

**Q: npm install 报错**
A: 确认 Node.js >= 18，运行 `node --version` 检查。

**Q: 想改后端地址**
A: 顶部 URL 输入框直接改，或修改 `src/api/client.js` 第 4 行的默认值。
