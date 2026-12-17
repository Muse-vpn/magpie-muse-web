import { test } from "node:test"
import assert from "node:assert/strict"
import { lastUserTurn, modelOf, parseHints, wrapImagePrompt, wrapVideoPrompt } from "../engine/media.mjs"
import { createServer } from "../engine/server.mjs"

test("modelOf strips provider prefix and defaults to spark", () => {
  assert.equal(modelOf("muse-web/muse-image"), "muse-image")
  assert.equal(modelOf("muse-video"), "muse-video")
  assert.equal(modelOf("whatever"), "muse-spark")
})

test("prompt wrapping and hints", () => {
  assert.match(wrapImagePrompt("柴犬", { aspect: "16:9" }), /全新文生图.*16:9.*柴犬/)
  assert.match(wrapImagePrompt("改夜景", { references: 2 }), /2 张参考图片.*改夜景/)
  assert.match(wrapVideoPrompt("枫叶", { aspect: "9:16", duration: 10 }), /全新文生视频.*10 秒.*9:16.*枫叶/)
  assert.deepEqual(parseHints("海边 20秒 9:16"), { aspect: "9:16", duration: 20 })
  assert.equal(parseHints("99秒").duration, 30)
})

test("lastUserTurn extracts text and reference images", () => {
  const turn = lastUserTurn([
    { role: "user", content: "first" },
    { role: "assistant", content: "ok" },
    { role: "user", content: [
      { type: "text", text: "改成夜景" },
      { type: "image_url", image_url: { url: "data:image/png;base64,AAAA" } },
    ] },
  ])
  assert.equal(turn.text, "改成夜景")
  assert.equal(turn.images.length, 1)
})

test("server: three models, media chat wrap, images endpoint, video task", async () => {
  const seen = []
  const muse = {
    site: "https://muse.ai",
    usageOf: () => null,
    state: () => ({ ready: true }),
    closeTab: async () => {},
    async *chat(acct, prompt, opts) {
      seen.push({ prompt: prompt.full, expectMedia: opts.expectMedia, refs: opts.referenceImages })
      if (opts.expectMedia === "image") yield "![图](http://127.0.0.1/media/abc.png)"
      else if (opts.expectMedia === "video") yield "[视频](http://127.0.0.1/media/abc.mp4)"
      else yield "你好"
    },
  }
  const store = { count: () => 1, handles: () => ["muse-x"], get: (id) => ({ id, label: "t", cookies: {}, cookies_exp: {} }) }
  const server = createServer({ muse, logins: { status: () => null }, store, key: "k", port: 0 })
  await new Promise((r) => server.listen(0, "127.0.0.1", r))
  const base = `http://127.0.0.1:${server.address().port}`
  const headers = { authorization: "Bearer k", "x-muse-account": "muse-x", "content-type": "application/json" }
  try {
    const models = await (await fetch(`${base}/v1/models`, { headers })).json()
    assert.deepEqual(models.data.map((m) => m.id), ["muse-spark", "muse-image", "muse-video"])

    const chat = await (await fetch(`${base}/v1/chat/completions`, {
      method: "POST", headers,
      body: JSON.stringify({ model: "muse-image", stream: false, messages: [{ role: "user", content: "柴犬 16:9" }] }),
    })).json()
    assert.equal(chat.model, "muse-image")
    assert.match(chat.choices[0].message.content, /abc\.png/)
    assert.match(seen.at(-1).prompt, /全新文生图/)
    assert.equal(seen.at(-1).expectMedia, "image")

    const img = await (await fetch(`${base}/v1/images/generations`, {
      method: "POST", headers, body: JSON.stringify({ model: "muse-image", prompt: "枫树" }),
    })).json()
    assert.match(img.data[0].url, /abc\.png/)

    const task = await (await fetch(`${base}/v1/videos`, {
      method: "POST", headers, body: JSON.stringify({ prompt: "枫叶 10秒 16:9" }),
    })).json()
    assert.ok(task.id)
    await new Promise((r) => setTimeout(r, 100))
    const done = await (await fetch(`${base}/v1/videos/${task.id}`, { headers })).json()
    assert.equal(done.status, "succeeded")
    assert.match(done.result.url, /abc\.mp4/)
    assert.match(seen.at(-1).prompt, /全新文生视频/)
  } finally {
    server.close()
  }
})
