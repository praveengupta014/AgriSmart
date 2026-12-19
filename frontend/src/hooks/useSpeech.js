import { useCallback, useEffect, useRef, useState } from 'react'

// Browser speech APIs — free fallback for Amazon Transcribe / Polly (blueprint §09).
export function useSpeechRecognition(lang) {
  const [listening, setListening] = useState(false)
  const [supported, setSupported] = useState(false)
  const recRef = useRef(null)

  useEffect(() => {
    setSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition))
  }, [])

  const start = useCallback(
    (onResult) => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!SR) return
      const rec = new SR()
      rec.lang = lang
      rec.interimResults = false
      rec.maxAlternatives = 1
      rec.onresult = (e) => onResult(e.results[0][0].transcript)
      rec.onend = () => setListening(false)
      rec.onerror = () => setListening(false)
      recRef.current = rec
      setListening(true)
      rec.start()
    },
    [lang],
  )
  const stop = useCallback(() => recRef.current?.stop(), [])
  return { listening, supported, start, stop }
}

export function speak(text, lang) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === lang)
  if (voice) u.voice = voice
  u.rate = 0.95
  window.speechSynthesis.speak(u)
}
