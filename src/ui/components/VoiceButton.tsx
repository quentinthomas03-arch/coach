import { useVoiceToggle } from '../hooks/voice'

export function VoiceButton() {
  const [on, toggle] = useVoiceToggle()
  return (
    <button className="text-sm underline text-muted min-h-[40px]" aria-pressed={on} onClick={toggle}>
      {on ? '🔊 Voix activée' : '🔇 Voix coupée'}
    </button>
  )
}
