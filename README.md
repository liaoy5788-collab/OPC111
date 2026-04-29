# AURA · AI 私人造型师

> 基于多 Agent 协作架构的 AI 穿搭助手，解决「衣柜满、不会搭、看不到效果」的核心痛点。

![AURA Demo](https://img.shields.io/badge/AI-多Agent协作-gold) ![Claude](https://img.shields.io/badge/Powered%20by-Claude%20API-black) ![License](https://img.shields.io/badge/License-MIT-green)

---

## ✨ 功能特性

- **数字衣橱**：上传衣物照片，AI 自动识别单品类型
- **多 Agent 协作**：4 个专属 Agent 串行+并行协作生成搭配方案
- **个性化推荐**：基于场合、风格偏好、心情的智能匹配
- **专业造型建议**：AI 造型师给出点评与提升技巧
- **搭配契合度评分**：可视化展示搭配质量

---

## 🤖 多 Agent 架构

```
用户输入
    │
    ▼
┌─────────────────────┐
│  Agent 1: 风格分析   │ ← 建立用户体型/肤色/风格画像
└──────────┬──────────┘
           │
    ▼
┌─────────────────────┐
│  Agent 2: 场景规划   │ ← 结合天气/日历/活动场合
└──────────┬──────────┘
           │
    ▼
┌─────────────────────┐
│  Agent 3: 视觉生成   │ ← 从衣橱中组合最优搭配
└──────────┬──────────┘
           │
    ▼
┌─────────────────────┐
│  Agent 4: 造型顾问   │ ← 生成专业建议 + 评分
└─────────────────────┘
           │
    ▼
  完整造型方案输出
```

---

## 🚀 快速开始

### 方式一：直接打开（推荐）

无需安装任何依赖，直接用浏览器打开 `index.html` 即可运行。

```bash
git clone https://github.com/你的用户名/aura-ai-stylist.git
cd aura-ai-stylist
open index.html   # macOS
# 或双击 index.html 用浏览器打开
```

### 方式二：本地服务器

```bash
# Python
python3 -m http.server 3000

# Node.js
npx serve .

# 然后访问 http://localhost:3000
```

---

## ⚙️ 配置 API Key

本项目使用 Anthropic Claude API。

1. 前往 [console.anthropic.com](https://console.anthropic.com) 获取 API Key
2. 打开 `src/app.js`，在请求头中添加你的 key：

```js
headers: {
  'Content-Type': 'application/json',
  'x-api-key': 'sk-ant-xxxxxxx',   // 填入你的 API Key
  'anthropic-version': '2023-06-01'
},
```

> ⚠️ **注意**：生产环境请勿将 API Key 暴露在前端代码中，建议通过后端代理转发请求。

---

## 📁 项目结构

```
aura-ai-stylist/
├── index.html          # 主页面
├── src/
│   ├── style.css       # 样式（Editorial Luxury 设计风格）
│   └── app.js          # 核心逻辑 + 多 Agent 调用
└── README.md
```

---

## 🛠 技术栈

| 技术 | 用途 |
|------|------|
| 原生 HTML/CSS/JS | 零依赖，轻量运行 |
| Claude API (claude-sonnet) | 衣物识别 + 造型建议生成 |
| FileReader API | 本地图片读取与预览 |
| CSS Animations | 流畅的 Agent 执行动效 |

---

## 📊 Token 消耗估算

| 操作 | 预计 Token |
|------|-----------|
| 单件衣物识别 | ~500 tokens |
| 造型顾问建议生成 | ~800 tokens |
| 单次完整交互 | ~10,000–20,000 tokens |

---

## 🗺 未来规划

- [ ] 接入真实天气 API（自动获取当地天气）
- [ ] 虚拟试穿效果图生成（文生图模型集成）
- [ ] 衣橱数据持久化存储
- [ ] 历史搭配记录与收藏
- [ ] 「以图搜搭」功能（街拍复刻）
- [ ] 小红书风格分享卡片导出

---

## 📄 License

MIT © 2025 AURA
