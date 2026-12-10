import { useEffect, useSyncExternalStore } from 'react'
import { createLocalConnection, type GameConnection } from '../engine/transport/GameConnection'
import type { TournamentState } from '../engine/types'

const conn: GameConnection = createLocalConnection()

export function useGame(): { state: TournamentState; conn: GameConnection } {
  useEffect(() => {
    conn.start()
    return () => conn.stop()
  }, [])
  const state = useSyncExternalStore(conn.subscribe, conn.getState, conn.getState)
  return { state, conn }
}
