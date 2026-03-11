import { useState, useRef, useEffect } from 'react'
import {
  Layout,
  Input,
  Button,
  Space,
  Typography,
  Card,
  Spin,
  Alert,
  Tooltip,
  Switch,
  Dropdown,
  Select,
  message as antdMessage,
} from 'antd'
import type { MenuProps } from 'antd'
import {
  SendOutlined,
  DeleteOutlined,
  SoundOutlined,
  PauseCircleOutlined,
  AudioOutlined,
  AudioMutedOutlined,
  StopOutlined,
  UserOutlined,
  RobotOutlined,
  BulbOutlined,
} from '@ant-design/icons'
import ReactMarkdown from 'react-markdown'
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition'
import { useWebLLM, Message } from '../hooks/useWebLLM'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import './ChatInterface.css'

const { Header, Content, Footer } = Layout
const { TextArea } = Input
const { Title, Text } = Typography

function ChatInterface() {
  const [inputValue, setInputValue] = useState('')
  const [enableThinking, setEnableThinking] = useState(true)
  const [autoSendVoice, setAutoSendVoice] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<any>(null)
  const silenceTimerRef = useRef<number | null>(null)

  const {
    messages,
    isLoading,
    isInitializing,
    isSwitchingModel,
    initProgress,
    error,
    currentModel,
    availableModels,
    sendMessage,
    switchModel,
    clearMessages,
    interruptGeneration,
  } = useWebLLM()

  const {
    isSpeaking,
    isPaused,
    isSupported: isSpeechSupported,
    speak,
    pause,
    resume,
    cancel,
    voices,
    selectedVoice,
    setSelectedVoice,
  } = useSpeechSynthesis()

  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition,
    isMicrophoneAvailable,
  } = useSpeechRecognition()

  useEffect(() => {
    if (listening) {
      setInputValue(transcript)
    }
  }, [transcript, listening])

  useEffect(() => {
    if (!listening || !autoSendVoice || !transcript.trim()) {
      if (silenceTimerRef.current) {
        window.clearTimeout(silenceTimerRef.current)
        silenceTimerRef.current = null
      }
      return
    }

    if (silenceTimerRef.current) {
      window.clearTimeout(silenceTimerRef.current)
    }

    silenceTimerRef.current = window.setTimeout(async () => {
      const content = transcript.trim()
      if (!content || isLoading || isInitializing) {
        return
      }

      await SpeechRecognition.stopListening()
      setInputValue('')
      await sendMessage(content, enableThinking)
      resetTranscript()

      setTimeout(() => {
        inputRef.current?.focus()
      }, 100)
    }, 1500)

    return () => {
      if (silenceTimerRef.current) {
        window.clearTimeout(silenceTimerRef.current)
        silenceTimerRef.current = null
      }
    }
  }, [
    transcript,
    listening,
    autoSendVoice,
    isLoading,
    isInitializing,
    sendMessage,
    enableThinking,
    resetTranscript,
  ])

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // 发送消息
  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return

    if (listening) {
      await SpeechRecognition.stopListening()
    }

    const content = inputValue.trim()
    setInputValue('')
    
    await sendMessage(content, enableThinking)
    
    // 聚焦输入框
    setTimeout(() => {
      inputRef.current?.focus()
    }, 100)
  }

  const handleToggleVoiceInput = async () => {
    if (!browserSupportsSpeechRecognition) {
      antdMessage.error('当前浏览器不支持语音输入')
      return
    }

    if (!isMicrophoneAvailable) {
      antdMessage.error('麦克风不可用，请检查浏览器权限')
      return
    }

    if (listening) {
      await SpeechRecognition.stopListening()
      return
    }

    resetTranscript()
    await SpeechRecognition.startListening({
      continuous: true,
      language: 'zh-CN',
    })
  }

  // 处理键盘事件
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // 朗读消息
  const handleSpeak = (text: string) => {
    if (isSpeaking) {
      cancel()
    } else {
      speak(text)
    }
  }

  // 切换语音
  const voiceMenuItems: MenuProps['items'] = voices.map((voice, index) => ({
    key: index.toString(),
    label: `${voice.name} (${voice.lang})`,
    onClick: () => {
      setSelectedVoice(voice)
      antdMessage.success(`已切换为: ${voice.name}`)
    },
  }))

  const getModelGroup = (modelId: string): string => {
    const match = modelId.match(/(\d+(?:\.\d+)?)B/)
    if (!match) return '实验模型'
    const size = Number(match[1])
    if (size <= 2) return '轻量模型 (≤2B)'
    if (size <= 4) return '均衡模型 (3B-4B)'
    if (size <= 8) return '高质量模型 (7B-8B)'
    return '实验模型 (9B+)'
  }

  const getModelSize = (modelId: string): number => {
    const match = modelId.match(/(\d+(?:\.\d+)?)B/)
    return match ? Number(match[1]) : 0
  }

  const groupedModelOptions = availableModels
    .filter((modelId) => modelId.includes('q4f16_1') && getModelSize(modelId) >= 5)
    .reduce<Record<string, { label: string; value: string }[]>>((acc, modelId) => {
      const group = getModelGroup(modelId)
      if (!acc[group]) {
        acc[group] = []
      }
      acc[group].push({ label: modelId, value: modelId })
      return acc
    }, {})

  const modelOptions = Object.entries(groupedModelOptions).map(([label, options]) => ({
    label,
    options: options.sort((a, b) => a.label.localeCompare(b.label)),
  }))

  // 渲染消息
  const renderMessage = (msg: Message) => {
    const isUser = msg.role === 'user'

    return (
      <div
        key={msg.id}
        className={`message-wrapper ${isUser ? 'message-user' : 'message-assistant'}`}
      >
        <div className="message-avatar">
          {isUser ? (
            <UserOutlined style={{ fontSize: 20 }} />
          ) : (
            <RobotOutlined style={{ fontSize: 20 }} />
          )}
        </div>
        <div className="message-content-wrapper">
          <div className="message-header">
            <Text strong>{isUser ? '你' : 'AI 助手'}</Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {new Date(msg.timestamp).toLocaleTimeString()}
            </Text>
          </div>
          
          {/* 显示思考过程 */}
          {!isUser && msg.thinking && (
            <Card
              size="small"
              className="thinking-card"
              title={
                <Space>
                  <BulbOutlined />
                  <span>思考过程</span>
                </Space>
              }
            >
              <Text type="secondary" style={{ fontSize: 13 }}>
                {msg.thinking}
              </Text>
            </Card>
          )}
          
          <div className="message-text">
            <ReactMarkdown>
              {msg.content}
            </ReactMarkdown>
          </div>
          
          {/* 语音播放按钮 */}
          {!isUser && isSpeechSupported && (
            <div className="message-actions">
              <Space>
                <Tooltip title={isSpeaking ? '停止朗读' : '朗读'}>
                  <Button
                    type="text"
                    size="small"
                    icon={isSpeaking ? <StopOutlined /> : <SoundOutlined />}
                    onClick={() => handleSpeak(msg.content)}
                  />
                </Tooltip>
                {isSpeaking && !isPaused && (
                  <Tooltip title="暂停">
                    <Button
                      type="text"
                      size="small"
                      icon={<PauseCircleOutlined />}
                      onClick={pause}
                    />
                  </Tooltip>
                )}
                {isPaused && (
                  <Tooltip title="继续">
                    <Button
                      type="text"
                      size="small"
                      icon={<AudioOutlined />}
                      onClick={resume}
                    />
                  </Tooltip>
                )}
              </Space>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <Layout className="chat-layout">
      <Header className="chat-header">
        <div className="header-content">
          <Title level={3} style={{ margin: 0, color: 'white' }}>
            <RobotOutlined /> AI 对话助手
          </Title>
          <Space>
            <Select
              style={{ width: 320 }}
              value={currentModel}
              options={modelOptions}
              loading={isSwitchingModel}
              onChange={(modelId) => {
                switchModel(modelId)
              }}
              disabled={isInitializing || isLoading}
              placeholder="选择模型"
            />
            {isSpeechSupported && voices.length > 0 && (
              <Dropdown menu={{ items: voiceMenuItems }} placement="bottomRight">
                <Button icon={<SoundOutlined />}>
                  {selectedVoice?.name.split(' ')[0] || '选择语音'}
                </Button>
              </Dropdown>
            )}
            <Tooltip title="清空对话">
              <Button
                icon={<DeleteOutlined />}
                onClick={clearMessages}
                disabled={messages.length === 0}
              >
                清空
              </Button>
            </Tooltip>
          </Space>
        </div>
      </Header>

      <Content className="chat-content">
        {isInitializing ? (
          <div className="loading-container">
            <Spin size="large" />
            <Text style={{ marginTop: 16 }}>{initProgress}</Text>
          </div>
        ) : (
          <>
            {error && (
              <Alert
                message="错误"
                description={error}
                type="error"
                closable
                style={{ margin: '16px 0' }}
              />
            )}

            {messages.length === 0 ? (
              <div className="welcome-container">
                <RobotOutlined style={{ fontSize: 64, color: '#10a37f' }} />
                <Title level={2}>欢迎使用 AI 对话助手</Title>
                <Text type="secondary">
                  基于 Web LLM 技术，完全在浏览器中运行，毫秒级响应
                </Text>
                <div className="feature-cards">
                  <Card size="small">
                    <Space>
                      <RobotOutlined />
                      <span>本地运行</span>
                    </Space>
                  </Card>
                  <Card size="small">
                    <Space>
                      <SoundOutlined />
                      <span>语音播放</span>
                    </Space>
                  </Card>
                  <Card size="small">
                    <Space>
                      <BulbOutlined />
                      <span>思考模式</span>
                    </Space>
                  </Card>
                </div>
              </div>
            ) : (
              <div className="messages-container">
                {messages.map(renderMessage)}
                {isLoading && (
                  <div className="message-wrapper message-assistant">
                    <div className="message-avatar">
                      <RobotOutlined style={{ fontSize: 20 }} />
                    </div>
                    <div className="message-content-wrapper">
                      <Spin size="small" />
                      <Text type="secondary" style={{ marginLeft: 8 }}>
                        正在思考...
                      </Text>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </>
        )}
      </Content>

      <Footer className="chat-footer">
        <div className="input-container">
          <div className="input-toolbar">
            <Space>
              <Text type="secondary">思考模式:</Text>
              <Switch
                checked={enableThinking}
                onChange={setEnableThinking}
                checkedChildren="开启"
                unCheckedChildren="关闭"
              />
              {browserSupportsSpeechRecognition && (
                <Text type={listening ? 'success' : 'secondary'}>
                  {listening ? '语音输入中...' : '语音输入已关闭'}
                </Text>
              )}
              {browserSupportsSpeechRecognition && (
                <>
                  <Text type="secondary">自动发送(1.5秒静音):</Text>
                  <Switch
                    checked={autoSendVoice}
                    onChange={setAutoSendVoice}
                    checkedChildren="开"
                    unCheckedChildren="关"
                  />
                </>
              )}
            </Space>
          </div>
          <div className="input-box">
            <TextArea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="输入消息... (Enter 发送, Shift+Enter 换行)"
              autoSize={{ minRows: 1, maxRows: 6 }}
              disabled={isInitializing || isLoading}
            />
            <div className="input-actions">
              <Tooltip title={listening ? '停止语音输入' : '开始语音输入'}>
                <Button
                  icon={listening ? <AudioMutedOutlined /> : <AudioOutlined />}
                  onClick={handleToggleVoiceInput}
                  disabled={isInitializing || isLoading || !browserSupportsSpeechRecognition}
                >
                  {listening ? '停止语音' : '语音输入'}
                </Button>
              </Tooltip>
              {isLoading ? (
                <Button
                  type="primary"
                  danger
                  icon={<StopOutlined />}
                  onClick={interruptGeneration}
                >
                  停止
                </Button>
              ) : (
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  onClick={handleSend}
                  disabled={!inputValue.trim() || isInitializing}
                >
                  发送
                </Button>
              )}
            </div>
          </div>
        </div>
      </Footer>
    </Layout>
  )
}

export default ChatInterface
