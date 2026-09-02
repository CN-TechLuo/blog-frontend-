<template>
  <div v-if="visible" class="ai-float" :style="{ left: posX + 'px', top: posY + 'px', width: panelW + 'px', height: panelH + 'px' }" ref="panel">
    <div class="ai-header" @mousedown="startDrag($event, 'move')">
      <span>🤖 AI 智能助手</span>
      <div class="ai-header-actions">
        <el-button size="small" text style="color:#fff" @click="copyConversation">复制全部</el-button>
        <el-button size="small" text style="color:#fff" @click="clearChat">清空</el-button>
        <button class="ai-btn-icon" @click="close">✕</button>
      </div>
    </div>

    <div class="ai-mode-bar">
      <button v-for="m in modes" :key="m.key" :class="['mode-btn', { active: mode === m.key }]" @click="switchMode(m.key)">
        {{ m.icon }} {{ m.label }}
      </button>
    </div>

    <div class="ai-chat" ref="chatBox">
      <div v-for="(msg, i) in messages" :key="i" :class="['msg', msg.role]">
        <div class="msg-avatar">{{ msg.role === 'user' ? '👤' : '🤖' }}</div>
        <div class="msg-body">
          <div v-if="editingIndex === i" class="msg-edit">
            <el-input v-model="editingText" type="textarea" :rows="2" size="small"
              placeholder="修改内容后重新发送..." @keydown.ctrl.enter="confirmEdit(i)" />
            <div class="msg-edit-actions">
              <el-button size="small" type="primary" :loading="aiLoading" @click="confirmEdit(i)">重新发送</el-button>
              <el-button size="small" @click="cancelEdit">取消</el-button>
            </div>
          </div>
          <template v-else>
            <div v-if="msg.role === 'user'" class="msg-bubble msg-plain">{{ msg.content }}</div>
            <div v-else class="msg-bubble markdown-body" v-html="renderMarkdown(msg.content)"></div>
            <div v-if="!msg.streaming && msg.content" class="msg-actions" :class="{ 'always': msg.error }">
              <button class="msg-action-btn" :title="msg.role === 'user' ? '复制' : '复制回答'" @click="copyMsg(msg.content)">
                <el-icon><CopyDocument /></el-icon>
              </button>
              <button v-if="msg.role === 'user'" class="msg-action-btn" title="修改" @click="startEdit(i, msg)">
                <el-icon><EditPen /></el-icon>
              </button>
              <button v-else class="msg-action-btn" :title="msg.error ? '重试' : '重新生成'" @click="retryMsg(i)">
                <el-icon><RefreshRight /></el-icon>
              </button>
            </div>
            <div v-if="msg.error && !msg.streaming" class="msg-error-bar">
              <el-button size="small" type="warning" plain @click="retryMsg(i)">重试</el-button>
            </div>
          </template>
        </div>
      </div>
      <div v-if="aiLoading && !streamingMsg" class="msg ai">
        <div class="msg-avatar">🤖</div>
        <div class="msg-bubble typing"><span></span><span></span><span></span></div>
      </div>
    </div>

    <div class="ai-input">
      <el-input v-model="input" :placeholder="modePlaceholder" @keyup.enter="send" size="small" />
      <el-button v-if="streamingMsg" type="danger" size="small" circle @click="stopStream"><el-icon><Close /></el-icon></el-button>
      <el-button v-else type="primary" size="small" @click="send" :loading="aiLoading" circle><el-icon><Promotion /></el-icon></el-button>
    </div>
    <div class="resize-handle" @mousedown="startDrag($event, 'resize')"></div>
  </div>
</template>

<script>
import http from '@/utils/http'
import { ElMessage } from 'element-plus'
import { Promotion, Close, CopyDocument, EditPen, RefreshRight } from '@element-plus/icons-vue'
import { Marked } from 'marked'
import { markedHighlight } from 'marked-highlight'
import hljs from 'highlight.js'
import DOMPurify from 'dompurify'
import 'highlight.js/styles/github-dark.css'

const marked = new Marked(
  markedHighlight({
    langPrefix: 'hljs language-',
    highlight(code, lang) {
      if (lang && hljs.getLanguage(lang)) {
        try { return hljs.highlight(code, { language: lang }).value } catch (e) {}
      }
      return hljs.highlightAuto(code).value
    }
  })
)
marked.setOptions({ gfm: true, breaks: true })

export default {
  name: 'AiWritingPanel',
  components: { Promotion, Close, CopyDocument, EditPen, RefreshRight },
  props: { modelValue: Boolean },
  emits: ['update:modelValue'],
  data() {
    return {
      visible: false,
      posX: 0, posY: 0, panelW: 420, panelH: 480,
      dragging: false, dragMode: 'move', dragX: 0, dragY: 0, dragW: 0, dragH: 0,
      mode: 'chat', input: '', aiLoading: false,
      streamingMsg: false,
      abortCtrl: null,
      editingIndex: -1,
      editingText: '',
      messages: [],
      modes: [
        { key: 'chat', label: '对话', icon: '💬' },
        { key: 'generate', label: '写作', icon: '✍️' },
        { key: 'polish', label: '润色', icon: '✨' },
        { key: 'grammar', label: '查错', icon: '🔍' },
        { key: 'outline', label: '大纲', icon: '📋' },
        { key: 'summarize', label: '摘要', icon: '📝' },
        { key: 'headline', label: '标题', icon: '📰' },
        { key: 'seo', label: 'SEO', icon: '🎯' },
        { key: 'tags', label: '标签', icon: '🏷️' },
        { key: 'translate', label: '翻译', icon: '🌐' },
        { key: 'social', label: '社交', icon: '📱' },
        { key: 'code', label: '代码', icon: '💻' },
      ],
      modePlaceholders: {
        chat: '输入任何问题，AI 为你解答...',
        generate: '输入关键词，AI 为你生成文章...',
        polish: '粘贴需要润色的文本...',
        summarize: '粘贴需要摘要的文本...',
        tags: '粘贴内容提取标签...',
        code: '描述代码需求，如"用Python写一个爬虫"...',
        translate: '输入要翻译的文本...',
        headline: '粘贴文章内容，AI 优化标题...',
      }
    }
  },
  computed: {
    modePlaceholder() { return this.modePlaceholders[this.mode] || '输入内容...' }
  },
  watch: {
    modelValue(val) {
      this.visible = val
      if (val) {
        const w = window.innerWidth
        const h = window.innerHeight
        this.panelW = Math.max(340, Math.min(600, Math.round(w * 0.28)))
        this.panelH = Math.max(380, Math.min(700, Math.round(h * 0.55)))
        this.posX = w - this.panelW - 20
        this.posY = 80
      }
    },
    messages: {
      deep: true,
      handler() { this.scheduleSave() }
    },
    mode() { this.scheduleSave() }
  },
  mounted() {
    this.restoreHistory()
    window.addEventListener('resize', this.onWindowResize)
  },
  beforeUnmount() {
    this.saveHistory()
    this.abortCtrl && this.abortCtrl.abort()
    document.removeEventListener('mousemove', this.onDrag)
    document.removeEventListener('mouseup', this.stopDrag)
    window.removeEventListener('resize', this.onWindowResize)
  },
  methods: {
    startDrag(e, mode) {
      if (e.target.tagName === 'BUTTON' && mode === 'move') return
      this.dragging = true; this.dragMode = mode
      this.dragX = e.clientX - this.posX
      this.dragY = e.clientY - this.posY
      this.dragW = this.panelW
      this.dragH = this.panelH
      document.addEventListener('mousemove', this.onDrag)
      document.addEventListener('mouseup', this.stopDrag)
    },
    onDrag(e) {
      if (!this.dragging) return
      if (this.dragMode === 'move') {
        // 移动钳制：面板至少保留 60px 在视口内，禁止拖出屏幕
        this.posX = Math.max(60 - this.panelW, Math.min(window.innerWidth - 60, e.clientX - this.dragX))
        this.posY = Math.max(0, Math.min(window.innerHeight - 60, e.clientY - this.dragY))
      } else if (this.dragMode === 'resize') {
        // 缩放钳制：宽 340-700、高 380-视口内；且右/下边缘不超过视口，防止拖出屏幕
        const maxW = Math.min(700, window.innerWidth - this.posX - 10)
        const maxH = Math.min(window.innerHeight - 60, window.innerHeight - this.posY - 10)
        this.panelW = Math.max(340, Math.min(maxW, this.dragW + (e.clientX - (this.posX + this.dragW))))
        this.panelH = Math.max(380, Math.min(maxH, this.dragH + (e.clientY - (this.posY + this.dragH))))
      }
      this.clampToViewport()
    },
    clampToViewport() {
      const minW = Math.min(340, Math.max(200, window.innerWidth - 20))
      const minH = Math.min(380, Math.max(240, window.innerHeight - 60))
      this.panelW = Math.max(minW, Math.min(this.panelW, Math.max(minW, window.innerWidth - 20)))
      this.panelH = Math.max(minH, Math.min(this.panelH, Math.max(minH, window.innerHeight - 60)))
      if (this.panelW <= window.innerWidth - 20) {
        this.posX = Math.max(10, Math.min(this.posX, window.innerWidth - this.panelW - 10))
      } else {
        this.posX = Math.max(60 - this.panelW, Math.min(this.posX, window.innerWidth - 60))
      }
      if (this.panelH <= window.innerHeight - 20) {
        this.posY = Math.max(0, Math.min(this.posY, window.innerHeight - this.panelH - 10))
      } else {
        this.posY = Math.max(0, Math.min(this.posY, window.innerHeight - 60))
      }
    },
    stopDrag() {
      this.dragging = false
      this.clampToViewport()
      document.removeEventListener('mousemove', this.onDrag)
      document.removeEventListener('mouseup', this.stopDrag)
    },
    onWindowResize() {
      this.clampToViewport()
    },
    close() { this.visible = false; this.$emit('update:modelValue', false) },
    switchMode(m) { this.mode = m },
    clearChat() {
      this.stopStream()
      this.messages = []
      try { localStorage.removeItem(this.storageKey()) } catch (e) {}
      ElMessage.success('已清空')
    },
    storageKey() {
      let uid = 'guest'
      try {
        const token = sessionStorage.getItem('token')
        if (token) {
          const payload = JSON.parse(atob(token.split('.')[1]))
          uid = payload.userId || 'guest'
        }
      } catch (e) {}
      return `ai_chat_history_${uid}`
    },
    scheduleSave() {
      clearTimeout(this._saveTimer)
      this._saveTimer = setTimeout(() => this.saveHistory(), 400)
    },
    saveHistory() {
      try {
        const key = this.storageKey()
        if (!this.messages.length) { localStorage.removeItem(key); return }
        const payload = {
          mode: this.mode,
          messages: this.messages.slice(-50).map(m => ({ role: m.role, content: m.content }))
        }
        localStorage.setItem(key, JSON.stringify(payload))
      } catch (e) {}
    },
    restoreHistory() {
      try {
        const raw = localStorage.getItem(this.storageKey())
        if (!raw) return
        const saved = JSON.parse(raw)
        if (saved && Array.isArray(saved.messages)) {
          this.messages = saved.messages
            .filter(m => m && m.role && m.content)
            .map(m => ({ role: m.role, content: m.content }))
        }
        if (saved && saved.mode) this.mode = saved.mode
      } catch (e) {}
    },
    stopStream() {
      if (this.abortCtrl) {
        this.abortCtrl.abort()
        this.abortCtrl = null
      }
      this.streamingMsg = false
      const last = this.messages[this.messages.length - 1]
      if (last && last.role === 'ai') last.streaming = false
    },
    renderMarkdown(text) {
      if (!text) return ''
      try {
        const html = marked.parse(text)
        return DOMPurify.sanitize(html, {
          ADD_TAGS: ['iframe'],
          ADD_ATTR: ['target', 'rel']
        })
      } catch (e) {
        return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      }
    },
    async copyMsg(text) {
      try {
        await navigator.clipboard.writeText(text)
        ElMessage.success('已复制')
      } catch (e) {
        ElMessage.error('复制失败')
      }
    },
    copyConversation() {
      if (!this.messages.length) { ElMessage.warning('暂无对话内容'); return }
      const text = this.messages
        .filter(m => m.content)
        .map(m => (m.role === 'user' ? '我：' : 'AI：') + m.content)
        .join('\n\n')
      this.copyMsg(text)
    },
    scrollToBottom() {
      this.$nextTick(() => { if (this.$refs.chatBox) this.$refs.chatBox.scrollTop = this.$refs.chatBox.scrollHeight })
    },
    buildHistory() {
      return this.messages.slice(-12).map(m => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.content
      }))
    },
    async retryMsg(i) {
      const msg = this.messages[i]
      if (!msg || msg.role !== 'ai') return
      const userMsg = this.messages.slice(0, i).reverse().find(m => m.role === 'user')
      if (!userMsg) return
      this.stopStream()
      this.messages = this.messages.slice(0, i)
      if (this.mode === 'chat') {
        await this.streamChat(userMsg.content)
        return
      }
      await this.sendNonChat(userMsg.content)
    },
    async send() {
      if (!this.input.trim()) return
      const msg = this.input.trim()
      this.input = ''
      this.sendAsUser(msg)
    },
    async sendAsUser(msg) {
      this.messages.push({ role: 'user', content: msg })
      this.scrollToBottom()
      if (this.mode === 'chat') {
        await this.streamChat(msg)
        return
      }
      await this.sendNonChat(msg)
    },
    buildNonChatRequest(mode, msg) {
      let body = {}; let url = ''
      switch (mode) {
        case 'generate': body = { prompt: msg, style: '通用' }; url = '/ai/generate'; break
        case 'polish': body = { content: msg }; url = '/ai/polish'; break
        case 'summarize': body = { content: msg }; url = '/ai/summarize'; break
        case 'tags': body = { content: msg }; url = '/ai/tags'; break
        case 'code': body = { prompt: msg, language: 'Auto' }; url = '/ai/code'; break
        case 'translate': body = { text: msg, targetLang: '翻译为英文' }; url = '/ai/translate'; break
        case 'headline': body = { content: msg }; url = '/ai/headline'; break
        case 'seo': body = { content: msg }; url = '/ai/seo'; break
        case 'outline': body = { prompt: msg }; url = '/ai/outline'; break
        case 'social': body = { content: msg }; url = '/ai/social'; break
        case 'grammar': body = { content: msg }; url = '/ai/grammar'; break
      }
      return { url, body }
    },
    async sendNonChat(msg) {
      this.aiLoading = true
      try {
        const { url, body } = this.buildNonChatRequest(this.mode, msg)
        const r = await http.post(url, body, { timeout: 300000 })
        if (r && r.data.success) {
          this.messages.push({ role: 'ai', content: r.data.data.content || r.data.data })
        } else {
          this.messages.push({ role: 'ai', content: r?.data?.message || '请求失败' })
        }
      } catch (e) {
        const msgText = e.response?.status === 429
          ? 'AI 请求过于频繁，请稍后再试'
          : '请求失败，请检查网络或 API Key 配置'
        this.messages.push({ role: 'ai', content: msgText, error: true })
      } finally {
        this.aiLoading = false
        this.scrollToBottom()
      }
    },
    startEdit(i, msg) {
      if (this.aiLoading) return
      this.stopStream()
      this.editingIndex = i
      this.editingText = msg.content || ''
    },
    cancelEdit() {
      this.editingIndex = -1
      this.editingText = ''
    },
    async confirmEdit(i) {
      const text = this.editingText.trim()
      if (!text) { ElMessage.warning('内容不能为空'); return }
      if (this.aiLoading) return
      this.messages[i].content = text
      this.messages = this.messages.slice(0, i + 1)
      this.editingIndex = -1
      this.editingText = ''
      this.scrollToBottom()
      if (this.mode === 'chat') {
        await this.streamChat(text)
        return
      }
      await this.sendNonChat(text)
    },
    async streamChat(msg) {
      const history = this.buildHistory().slice(0, -1)
      this.streamingMsg = true
      this.aiLoading = true
      const aiMsg = { role: 'ai', content: '', streaming: true }
      this.messages.push(aiMsg)
      this.scrollToBottom()
      this.abortCtrl = new AbortController()
      try {
        const token = sessionStorage.getItem('token') || ''
        const res = await fetch('/api/ai/chat/stream', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ message: msg, history: JSON.stringify(history) }),
          signal: this.abortCtrl.signal
        })
        if (!res.ok || !res.body) {
          const bodyText = res.status === 429 ? 'AI 请求过于频繁，请稍后再试' : `服务异常 (HTTP ${res.status})`
          aiMsg.content = bodyText
          aiMsg.error = true
          return
        }
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buf = ''
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buf += decoder.decode(value, { stream: true })
          const parts = buf.split('\n\n')
          buf = parts.pop()
          for (const part of parts) {
            for (const line of part.split('\n')) {
              if (!line.startsWith('data:')) continue
              const data = line.slice(5).trim()
              if (!data) continue
              if (data === '[DONE]') continue
              if (data.startsWith('[ERROR]')) {
                aiMsg.content = data.slice(8).trim() || 'AI 服务异常'
                aiMsg.error = true
                continue
              }
              aiMsg.content += data
            }
          }
          this.scrollToBottom()
        }
        if (!aiMsg.content) {
          aiMsg.content = 'AI 未返回内容，请重试'
          aiMsg.error = true
        }
      } catch (e) {
        if (e.name === 'AbortError') {
          if (!aiMsg.content) aiMsg.content = '已停止生成'
        } else {
          aiMsg.content = aiMsg.content || '连接中断，请重试'
          aiMsg.error = true
        }
      } finally {
        aiMsg.streaming = false
        this.streamingMsg = false
        this.aiLoading = false
        this.abortCtrl = null
        this.scrollToBottom()
      }
    },
    formatMsg(text) {
      if (!text) return ''
      return String(text)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>')
    }
  }
}
</script>

<style scoped>
.ai-float { position: fixed; z-index: 999; background: #1a1a2e; border-radius: 14px; box-shadow: 0 12px 40px rgba(0,0,0,0.35); overflow: hidden; user-select: none; display: flex; flex-direction: column; }
.ai-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; font-size: 14px; font-weight: 600; cursor: move; flex-shrink: 0; }
.ai-header-actions { display: flex; gap: 6px; align-items: center; }
.ai-btn-icon { width: 24px; height: 24px; border: none; border-radius: 4px; background: rgba(255,255,255,0.2); color: #fff; font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.ai-btn-icon:hover { background: rgba(255,255,255,0.35); }
.ai-mode-bar { display: flex; flex-wrap: wrap; gap: 4px; padding: 8px 10px; background: #16213e; border-bottom: 1px solid #2a2a4a; flex-shrink: 0; }
.mode-btn { padding: 4px 10px; border: 1px solid #2a2a4a; border-radius: 14px; background: transparent; color: #888; font-size: 11px; cursor: pointer; transition: all 0.2s; }
.mode-btn:hover { border-color: #667eea; color: #a0b4ff; }
.mode-btn.active { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; border-color: transparent; }
.ai-chat { flex: 1; overflow-y: auto; padding: 10px; min-height: 200px; max-height: 350px; }
.msg { display: flex; gap: 8px; margin-bottom: 12px; }
.msg.user { flex-direction: row-reverse; }
.msg-avatar { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0; background: #2a2a4a; }
.msg-body { max-width: 82%; display: flex; flex-direction: column; }
.msg.user .msg-body { align-items: flex-end; }
.msg-bubble { padding: 8px 12px; border-radius: 12px; font-size: 13px; line-height: 1.5; word-break: break-word; }
.msg.user .msg-bubble { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; border-bottom-right-radius: 4px; }
.msg.ai .msg-bubble { background: #2a2a4a; color: #ddd; border-bottom-left-radius: 4px; }
.msg-plain { white-space: pre-wrap; }
.msg-actions { display: flex; gap: 2px; margin-top: 4px; opacity: 0; transition: opacity 0.15s ease; }
.msg:hover .msg-actions { opacity: 1; }
.msg-actions.always { opacity: 1; }
.msg-action-btn { border: none; background: rgba(255,255,255,0.06); color: #999; font-size: 11px; cursor: pointer; padding: 3px 6px; border-radius: 4px; display: inline-flex; align-items: center; transition: all 0.15s; }
.msg-action-btn:hover { color: #fff; background: rgba(255,255,255,0.14); }
.msg-error-bar { margin-top: 4px; display: flex; justify-content: flex-end; }
@media (hover: none) { .msg-actions { opacity: 1; } }
.msg-edit { display: flex; flex-direction: column; gap: 6px; min-width: 220px; }
.msg-edit :deep(.el-textarea__inner) { background: #0f3460; border-color: #2a2a4a; color: #fff; font-size: 13px; }
.msg-edit-actions { display: flex; gap: 6px; justify-content: flex-end; }
.msg-bubble :deep(code) { background: rgba(0,0,0,0.3); padding: 2px 6px; border-radius: 4px; font-size: 12px; font-family: 'Consolas', 'Courier New', monospace; }
.msg-bubble :deep(pre) { background: rgba(0,0,0,0.4); padding: 8px; border-radius: 6px; overflow-x: auto; margin: 6px 0; font-size: 12px; }
.msg-bubble :deep(pre code.hljs) { background: transparent; padding: 0; }
.msg-bubble :deep(strong) { color: #ffd700; }
.msg-bubble :deep(h1), .msg-bubble :deep(h2), .msg-bubble :deep(h3), .msg-bubble :deep(h4) { color: #fff; margin: 8px 0 4px; font-size: 14px; }
.msg-bubble :deep(ul), .msg-bubble :deep(ol) { padding-left: 18px; margin: 4px 0; }
.msg-bubble :deep(li) { margin: 2px 0; }
.msg-bubble :deep(table) { border-collapse: collapse; margin: 6px 0; font-size: 12px; }
.msg-bubble :deep(th), .msg-bubble :deep(td) { border: 1px solid #444; padding: 4px 8px; }
.msg-bubble :deep(blockquote) { border-left: 3px solid #667eea; padding-left: 8px; color: #aaa; margin: 6px 0; }
.msg-bubble :deep(a) { color: #7aa2ff; }
.msg-bubble :deep(p) { margin: 4px 0; }
.typing { display: flex; gap: 4px; padding: 12px 16px; }
.typing span { width: 6px; height: 6px; border-radius: 50%; background: #888; animation: bounce 1.4s infinite; }
.typing span:nth-child(2) { animation-delay: 0.2s; }
.typing span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce { 0%,60%,100% { transform: translateY(0); } 30% { transform: translateY(-6px); } }
.ai-input { display: flex; gap: 6px; padding: 10px; border-top: 1px solid #2a2a4a; background: #16213e; flex-shrink: 0; }
.ai-input :deep(.el-input__inner) { background: #0f3460; border-color: #2a2a4a; color: #fff; }
.resize-handle { position: absolute; bottom: 0; right: 0; width: 16px; height: 16px; cursor: nwse-resize; background: linear-gradient(135deg, transparent 50%, rgba(255,255,255,0.15) 50%); border-radius: 0 0 12px 0; }
</style>
