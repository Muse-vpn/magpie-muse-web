# Fork 说明（Muse-vpn 维护版）

基于 [JohnWangggg/magpie-muse-web](https://github.com/JohnWangggg/magpie-muse-web) v0.7.5（MIT，保留上游署名与 LICENSE）的 fork，目标是单插件三模型：

- `muse-web/muse-spark`：文本对话 + prompt 工具调用（上游原有）
- `muse-web/muse-image`：文生图 / 参考图编辑（fork 新增）
- `muse-web/muse-video`：文生视频 / 参考图生视频（fork 新增）

登录方式不变：`magpie plugin login muse-web` 后在弹出的浏览器窗口登录 muse.ai，Cookie 只存本机引擎数据目录（0600），无需部署 muse2api、无需填地址/key。

## 安装与试用

```bash
magpie plugin add ./magpie-muse-web-fork   # 或发布后的 github:Muse-vpn/magpie-muse-web
magpie plugin login muse-web               # 浏览器窗口里用小号登录 muse.ai
magpie provider test muse-web muse-spark
```

三个模型各一条测试（在 Magpie 里选模型发送，或经网关调用）：

- 文本：选 `muse-web/muse-spark`，发「用一句话介绍你自己」
- 图文：选 `muse-web/muse-image`，发「一只柴犬坐在枫树下，16:9」（可带参考图）
- 视频：选 `muse-web/muse-video`，发「枫叶飘落，10秒，16:9」（可带参考图）

生图/生视频在聊天页生成，等待为分钟级，流式时有心跳；结果以 markdown 媒体链接返回，大文件（视频）由引擎本机托管在 `http://127.0.0.1:18611/media/<随机名>`。引擎另提供 `POST /v1/images/generations` 与 `POST /v1/videos` + `GET /v1/videos/{id}`。

## 验证状态

- 单元/合同测试全过（61 项，56 过、5 跳过），含新增媒体模块与服务器 mock 测试（三模型列表、生图提示词包装、images 接口、video 任务轮询）。
- Magpie 沙盒：插件可加载、引擎 v0.8.0 可启动、三模型列表可查。
- **真实账号未验证**：浏览器登录、生图/生视频真实生成、参考图上传、原图分辨率提取均为按 muse2api（MIT）实现方式移植的代码路径，需用小号实测确认；不要用主号。

非官方，个人本地自用，账号风险自担。
