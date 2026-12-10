import { useState } from 'react'
import type { GameConnection } from '../../engine/transport/GameConnection'
import { createWebSocketConnection } from '../../engine/transport/WsGameConnection'
import { validateNickname } from '../../engine/nickname'
import { Button, Panel, SectionTitle } from '../components/ui'

export function JoinScreen({
  conn,
  mode,
  onConnect,
}: {
  conn: GameConnection
  mode: 'local' | 'online'
  onConnect: (conn: GameConnection) => void
}) {
  const [code, setCode] = useState(() => {
    const fromUrl = new URLSearchParams(location.search).get('code')
    if (fromUrl) return fromUrl.toUpperCase().slice(0, 5)
    try {
      return localStorage.getItem('pybug:code') ?? ''
    } catch {
      return ''
    }
  })
  const [nickname, setNickname] = useState(() => {
    try {
      return localStorage.getItem('pybug:name') ?? ''
    } catch {
      return ''
    }
  })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (busy) return
    const check = validateNickname(nickname)
    if (!check.ok) {
      setError(check.error)
      return
    }
    setError(null)
    setBusy(true)
    try {
      const target = mode === 'online' ? createWebSocketConnection(code) : conn
      if (mode === 'online') onConnect(target)
      const result = await target.join(check.name, code)
      if (!result.ok) {
        setError(result.error)
      } else {
        try {
          localStorage.setItem('pybug:code', code.toUpperCase())
          localStorage.setItem('pybug:name', check.name)
        } catch {
          /* storage unavailable */
        }
      }
    } catch {
      setError('Could not connect to the room. Check the code and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex justify-center py-8">
      <Panel className="w-full max-w-md p-6 rise">
        <SectionTitle>Enter the arena</SectionTitle>
        <p className="mt-2 text-sm text-slate-400">
          Spot the bug in broken Python code. Fastest clicker wins.
        </p>
        <label className="mt-6 block text-xs font-bold uppercase tracking-widest text-slate-400">
          Room code
        </label>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 5))}
          onKeyDown={(e) => e.key === 'Enter' && void submit()}
          placeholder="-----"
          className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] text-cyan-200 outline-none placeholder:text-slate-600 focus:border-cyan-400/60"
        />
        <label className="mt-4 block text-xs font-bold uppercase tracking-widest text-slate-400">
          Nickname
        </label>
        <input
          value={nickname}
          onChange={(e) => setNickname(e.target.value.slice(0, 20))}
          onKeyDown={(e) => e.key === 'Enter' && void submit()}
          placeholder="2-12 chars: A-Z 0-9 _ -"
          className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-4 py-3 text-lg text-slate-100 outline-none placeholder:text-slate-600 focus:border-cyan-400/60"
        />
        {error && (
          <p className="mt-3 rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}
        <Button className="mt-5 w-full" disabled={busy} onClick={() => void submit()}>
          {busy ? 'Connecting…' : 'Join Lobby'}
        </Button>
        <p className="mt-4 text-center text-xs text-slate-500">
          {mode === 'online'
            ? 'Ask your teacher for the 5-letter room code.'
            : 'Local sim: the room code is shown in the Host tab.'}
        </p>
      </Panel>
    </div>
  )
}
