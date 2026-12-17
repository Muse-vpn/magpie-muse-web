// Media models for the fork: muse-image / muse-video on the same browser-login
// engine as muse-spark. Generation is the web chat itself (as muse2api does):
// a wrapped prompt goes into the page, the reply's attachment is the result.
export const MODELS = ["muse-spark", "muse-image", "muse-video"]
export const MEDIA_MODELS = { "muse-image": "image", "muse-video": "video" }

export function modelOf(value) {
  const id = String(value || "").split("/").pop().trim()
  return MODELS.includes(id) ? id : "muse-spark"
}

const ASPECTS = ["21:9", "16:9", "4:3", "1:1", "3:4", "9:16"]
export function parseHints(text) {
  const t = String(text || "")
  const aspect = ASPECTS.find((a) => t.includes(a)) || ""
  const m = t.match(/(\d{1,3})\s*(?:秒|s\b|seconds?)/i)
  const duration = m ? Math.min(30, Math.max(4, Number(m[1]))) : 0
  return { aspect, duration }
}

export function wrapImagePrompt(text, { aspect = "", references = 0 } = {}) {
  const body = String(text || "").trim()
  const ratio = aspect ? `，画幅比例 ${aspect}` : ""
  if (references > 0) {
    return `基于我本次上传附带的 ${references} 张参考图片进行生图/编辑，输出一张图片${ratio}：${body}`
  }
  return `全新文生图创作（当前未提供任何参考图，请勿查找历史相册或向用户索要原图，直接根据文字描述从零绘制生成一张全新图片${ratio}）：${body}`
}

export function wrapVideoPrompt(text, { aspect = "", duration = 0, references = 0 } = {}) {
  const body = String(text || "").trim()
  const spec = [duration ? `时长约 ${duration} 秒` : "", aspect ? `画幅比例 ${aspect}` : ""].filter(Boolean).join("，")
  const tail = spec ? `（${spec}）` : ""
  if (references > 0) {
    return `基于我本次上传的 ${references} 张参考图片生成视频（以第一张作为主要起始画面）${tail}：${body}`
  }
  return `全新文生视频创作（当前未提供任何参考素材，请直接根据文字描述从零生成一段全新视频${tail}）：${body}`
}

// Last user turn: text plus reference images (data URLs or https URLs).
export function lastUserTurn(messages) {
  const list = Array.isArray(messages) ? messages : []
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i]
    if (!m || String(m.role || "").toLowerCase() !== "user") continue
    if (typeof m.content === "string") return { text: m.content, images: [] }
    const texts = []
    const images = []
    for (const part of Array.isArray(m.content) ? m.content : []) {
      if (!part || typeof part !== "object") continue
      if (part.type === "text" || part.type === "input_text") texts.push(part.text || "")
      const url = part.image_url?.url || part.url || ""
      if ((part.type === "image_url" || part.type === "input_image" || part.type === "image") && url) images.push(url)
    }
    return { text: texts.join("\n").trim(), images }
  }
  return { text: "", images: [] }
}
