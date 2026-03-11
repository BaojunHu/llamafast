import { useState, useEffect, useCallback, useRef } from 'react'
import * as webllm from '@mlc-ai/web-llm'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  thinking?: string
}

export interface UseWebLLMReturn {
  messages: Message[]
  isLoading: boolean
  isInitializing: boolean
  isSwitchingModel: boolean
  initProgress: string
  error: string | null
  currentModel: string
  availableModels: string[]
  sendMessage: (content: string, enableThinking?: boolean) => Promise<void>
  switchModel: (modelId: string) => Promise<void>
  clearMessages: () => void
  interruptGeneration: () => void
}

export function useWebLLM(): UseWebLLMReturn {
  const defaultModel = 'Qwen2.5-7B-Instruct-q4f16_1-MLC'
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)
  const [isSwitchingModel, setIsSwitchingModel] = useState(false)
  const [initProgress, setInitProgress] = useState('准备初始化模型...')
  const [error, setError] = useState<string | null>(null)
  const [currentModel, setCurrentModel] = useState(defaultModel)
  const [availableModels] = useState<string[]>(() => {
    const modelList = webllm.prebuiltAppConfig?.model_list || []
    return modelList
      .map((item) => item.model_id)
      .filter((id): id is string => typeof id === 'string' && id.length > 0)
  })
  
  const engineRef = useRef<webllm.MLCEngineInterface | null>(null)
  const initStartedRef = useRef(false)
  const messagesRef = useRef<Message[]>([])

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  // 初始化 LLM 引擎
  useEffect(() => {
    if (initStartedRef.current) {
      return
    }
    initStartedRef.current = true

    let cancelled = false

    const initEngine = async () => {
      try {
        setIsInitializing(true)
        setInitProgress('开始加载模型...')
        
        const initProgressCallback = (report: webllm.InitProgressReport) => {
          setInitProgress(report.text)
        }

        const engine = await webllm.CreateMLCEngine(defaultModel, {
          initProgressCallback,
        })

        if (cancelled) {
          return
        }

        engineRef.current = engine
        setIsInitializing(false)
        setInitProgress('模型加载完成！')
      } catch (err) {
        if (cancelled) {
          return
        }
        console.error('初始化模型失败:', err)
        setError(err instanceof Error ? err.message : '初始化失败')
        setIsInitializing(false)
      }
    }

    initEngine()

    return () => {
      cancelled = true
    }
  }, [])

  // 处理思考内容
  const parseThinkingContent = (content: string): { thinking: string; response: string } => {
    const thinkRegex = /<think>(.*?)<\/think>\n?\n?/s
    const match = content.match(thinkRegex)
    
    if (match) {
      const thinking = match[1].trim()
      const response = content.replace(thinkRegex, '').trim()
      return { thinking, response }
    }
    
    return { thinking: '', response: content }
  }

  // 发送消息
  const sendMessage = useCallback(
    async (content: string, enableThinking: boolean = true) => {
      if (!engineRef.current || isLoading) return

      const userMessage: Message = {
        id: Date.now().toString(),
        role: 'user',
        content,
        timestamp: Date.now(),
      }

      setMessages((prev) => [...prev, userMessage])
      setIsLoading(true)
      setError(null)

      try {
        // 构建历史消息
        const historyMessages: webllm.ChatCompletionMessageParam[] = messagesRef.current
          .filter((msg) => typeof msg.content === 'string' && msg.content.trim().length > 0)
          .map((msg) => ({
            role: msg.role,
            content: msg.content,
          }))

        const request: webllm.ChatCompletionRequestStreaming = {
          stream: true,
          stream_options: { include_usage: true },
          messages: [
            ...historyMessages,
            {
              role: 'user',
              content,
            },
          ],
          extra_body: {
            enable_thinking: enableThinking,
          },
        }

        const asyncChunkGenerator = await engineRef.current.chat.completions.create(request)
        
        let fullContent = ''
        const assistantMessageId = Date.now().toString() + '-assistant'

        for await (const chunk of asyncChunkGenerator) {
          const delta = chunk.choices[0]?.delta?.content || ''
          fullContent += delta

          // 实时更新消息
          const { thinking, response } = parseThinkingContent(fullContent)
          
          setMessages((prev) => {
            const existing = prev.find((m) => m.id === assistantMessageId)
            const newMessage: Message = {
              id: assistantMessageId,
              role: 'assistant',
              content: response,
              timestamp: Date.now(),
              thinking: thinking || undefined,
            }

            if (existing) {
              return prev.map((m) => (m.id === assistantMessageId ? newMessage : m))
            }
            return [...prev, newMessage]
          })

          if (chunk.usage) {
            console.log('Token 使用情况:', chunk.usage)
          }
        }
      } catch (err) {
        console.error('生成回复失败:', err)
        setError(err instanceof Error ? err.message : '生成回复失败')
      } finally {
        setIsLoading(false)
      }
    },
    [isLoading]
  )

  const switchModel = useCallback(async (modelId: string) => {
    if (!modelId || modelId === currentModel || !engineRef.current) {
      return
    }

    try {
      if (isLoading) {
        engineRef.current.interruptGenerate()
        setIsLoading(false)
      }

      setIsSwitchingModel(true)
      setIsInitializing(true)
      setInitProgress(`切换模型中: ${modelId}`)
      setError(null)

      await engineRef.current.reload(modelId)

      setCurrentModel(modelId)
      setMessages([])
      setInitProgress('模型切换完成！')
    } catch (err) {
      console.error('切换模型失败:', err)
      setError(err instanceof Error ? err.message : '切换模型失败')
    } finally {
      setIsSwitchingModel(false)
      setIsInitializing(false)
    }
  }, [currentModel, isLoading])

  // 清空消息
  const clearMessages = useCallback(() => {
    setMessages([])
  }, [])

  // 中断生成
  const interruptGeneration = useCallback(() => {
    if (engineRef.current && isLoading) {
      engineRef.current.interruptGenerate()
      setIsLoading(false)
    }
  }, [isLoading])

  return {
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
  }
}
