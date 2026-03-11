# AI 对话助手 - React + Web LLM

基于 React 和 Web LLM 的本地 AI 对话应用，支持完全在浏览器中运行大语言模型，并提供语音输出功能。

## ✨ 特性

- 🚀 **毫秒级响应**：使用 Web LLM 在浏览器中运行模型，无需服务器
- 🎯 **本地运行**：完全在浏览器中运行，保护隐私
- 🔊 **语音输出**：支持语音朗读回复内容，使用浏览器原生 Web Speech API
- 💭 **思考模式**：可选择启用/关闭 AI 的思考过程显示
- 🎨 **现代化 UI**：基于 Ant Design，参考主流 AI 对话产品设计
- 📝 **Markdown 支持**：支持代码高亮和丰富的文本格式
- 📱 **响应式设计**：适配桌面和移动设备

## 🛠️ 技术栈

- **框架**：React 18 + TypeScript
- **构建工具**：Vite
- **UI 库**：Ant Design 5
- **AI 引擎**：@mlc-ai/web-llm
- **语音合成**：Web Speech API (浏览器原生)
- **Markdown 渲染**：react-markdown + react-syntax-highlighter

## 📦 安装

```bash
cd react-chat
npm install
```

## 🚀 运行

```bash
npm run dev
```

应用将在 http://localhost:5173 启动

**重要**：由于 Web LLM 需要使用 WebGPU 和 SharedArrayBuffer，请确保：
1. 使用支持 WebGPU 的现代浏览器（Chrome 113+, Edge 113+）
2. 浏览器启用了必要的安全功能

## 📝 使用说明

### 初次启动

1. 首次启动时，应用会自动下载并加载模型（Qwen2.5-1.5B）
2. 下载进度会在页面中显示
3. 模型加载完成后即可开始对话

### 功能说明

#### 基本对话
- 在输入框中输入消息
- 按 Enter 发送，Shift+Enter 换行
- AI 会实时流式返回回复

#### 语音播放
- 点击消息旁的 🔊 按钮朗读内容
- 支持暂停/继续播放
- 可在右上角切换不同的语音

#### 思考模式
- 开启后，AI 会显示思考过程
- 关闭后，AI 直接给出答案
- 在输入框上方切换

#### 其他功能
- **清空对话**：清除所有历史消息
- **停止生成**：中断当前 AI 回复

## 🎯 模型配置

默认使用 `Qwen2.5-1.5B-Instruct-q4f16_1-MLC` 模型，可以在 [useWebLLM.ts](src/hooks/useWebLLM.ts#L42) 中修改：

```typescript
const selectedModel = 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC'
// 可选其他模型：
// - Qwen3-4B-q4f16_1-MLC
// - Llama-3-8B-Instruct-q4f16_1-MLC
// 等...查看 https://github.com/mlc-ai/web-llm#models
```

## 🔧 构建生产版本

```bash
npm run build
npm run preview
```

## 📁 项目结构

```
react-chat/
├── src/
│   ├── components/
│   │   ├── ChatInterface.tsx      # 主聊天界面组件
│   │   └── ChatInterface.css      # 样式文件
│   ├── hooks/
│   │   ├── useWebLLM.ts          # Web LLM 集成
│   │   └── useSpeechSynthesis.ts # 语音合成功能
│   ├── App.tsx                    # 应用入口
│   ├── App.css
│   ├── main.tsx
│   └── index.css
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 🌐 浏览器兼容性

| 浏览器 | 版本要求 | WebGPU | Web Speech API |
|--------|---------|--------|----------------|
| Chrome | 113+    | ✅     | ✅             |
| Edge   | 113+    | ✅     | ✅             |
| Safari | 未支持   | ❌     | ✅             |
| Firefox| 未支持   | ❌     | ✅             |

## 💡 最佳实践

1. **首次加载**：模型文件较大（约 1-2GB），首次加载需要时间，建议在良好的网络环境下使用
2. **性能要求**：建议使用配备独立显卡的设备以获得最佳性能
3. **内存占用**：运行时会占用较多内存（2-4GB），确保设备有足够可用内存

## 🐛 常见问题

### 问题：模型加载失败
- 检查浏览器是否支持 WebGPU
- 检查网络连接
- 清除浏览器缓存后重试

### 问题：语音不工作
- 确保浏览器允许网站使用语音功能
- 检查系统是否安装了相应语言的语音包

### 问题：响应速度慢
- 确保设备配置足够（推荐使用独立显卡）
- 尝试使用更小的模型
- 关闭其他占用 GPU 的应用

## 📄 许可证

MIT

## 🙏 致谢

- [Web LLM](https://github.com/mlc-ai/web-llm) - 浏览器中运行大语言模型
- [Ant Design](https://ant.design/) - UI 组件库
- [React](https://react.dev/) - 前端框架
