import { useState, useCallback, useEffect, useRef } from 'react'

export interface UseSpeechSynthesisReturn {
  isSpeaking: boolean
  isPaused: boolean
  isSupported: boolean
  speak: (text: string) => void
  pause: () => void
  resume: () => void
  cancel: () => void
  voices: SpeechSynthesisVoice[]
  selectedVoice: SpeechSynthesisVoice | null
  setSelectedVoice: (voice: SpeechSynthesisVoice | null) => void
}

export function useSpeechSynthesis(): UseSpeechSynthesisReturn {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)

  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

  // 加载可用的语音
  useEffect(() => {
    if (!isSupported) return

    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices()
      setVoices(availableVoices)

      // 优先选择中文语音
      const chineseVoice =
        availableVoices.find((voice) => voice.lang.startsWith('zh-CN')) ||
        availableVoices.find((voice) => voice.lang.startsWith('zh')) ||
        availableVoices[0]

      if (chineseVoice && !selectedVoice) {
        setSelectedVoice(chineseVoice)
      }
    }

    loadVoices()
    
    // 某些浏览器需要监听 voiceschanged 事件
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices
    }

    return () => {
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = null
      }
    }
  }, [isSupported])

  // 朗读文本
  const speak = useCallback(
    (text: string) => {
      if (!isSupported) {
        console.warn('当前浏览器不支持语音合成')
        return
      }

      // 取消当前朗读
      window.speechSynthesis.cancel()

      const utterance = new SpeechSynthesisUtterance(text)
      utteranceRef.current = utterance

      // 设置语音
      if (selectedVoice) {
        utterance.voice = selectedVoice
      }

      // 设置语音参数
      utterance.rate = 1.0 // 语速
      utterance.pitch = 1.0 // 音调
      utterance.volume = 1.0 // 音量

      // 事件监听
      utterance.onstart = () => {
        setIsSpeaking(true)
        setIsPaused(false)
      }

      utterance.onend = () => {
        setIsSpeaking(false)
        setIsPaused(false)
      }

      utterance.onerror = (event) => {
        console.error('语音合成错误:', event)
        setIsSpeaking(false)
        setIsPaused(false)
      }

      utterance.onpause = () => {
        setIsPaused(true)
      }

      utterance.onresume = () => {
        setIsPaused(false)
      }

      window.speechSynthesis.speak(utterance)
    },
    [isSupported, selectedVoice]
  )

  // 暂停朗读
  const pause = useCallback(() => {
    if (isSupported && isSpeaking) {
      window.speechSynthesis.pause()
    }
  }, [isSupported, isSpeaking])

  // 继续朗读
  const resume = useCallback(() => {
    if (isSupported && isPaused) {
      window.speechSynthesis.resume()
    }
  }, [isSupported, isPaused])

  // 取消朗读
  const cancel = useCallback(() => {
    if (isSupported) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      setIsPaused(false)
    }
  }, [isSupported])

  return {
    isSpeaking,
    isPaused,
    isSupported,
    speak,
    pause,
    resume,
    cancel,
    voices,
    selectedVoice,
    setSelectedVoice,
  }
}
