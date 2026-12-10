import { useCallback, useEffect, useSyncExternalStore } from 'react'
import type { GameConnection } from '../engine/transport/GameConnection'
import type { TournamentState } from '../engine/types'

/**
 * Subscribes the UI to a GameConnection. Returns null while an online
 * connection has not received its first state snapshot yet.
 */
export function useGame(conn: GameConnection | null): TournamentState | null {
  const subscribe = useCallback(
    (cb: () => void) => (conn ? conn.subscribe(cb) : () => {}),
    [conn],
  )
  const getSnapshot = useCallback(
    () => (conn && conn.isConnected() ? conn.getState() : null),
    [conn],
  )
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  useEffect(() => {
    conn?.start()
    return () => conn?.stop()
  }, [conn])

  return state
}
