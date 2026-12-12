export interface ArchiveEntry {
  at: number
  roomCode: string
  champion: string
  playerCount: number
  top3: string[]
}

const KEY = 'pybug:archive'
const MAX_ENTRIES = 20

export function readArchive(): ArchiveEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const list = JSON.parse(raw) as ArchiveEntry[]
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function appendArchive(entry: ArchiveEntry): void {
  try {
    const list = readArchive()
    list.unshift(entry)
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_ENTRIES)))
  } catch {
    /* storage unavailable */
  }
}

export function hasRecentArchive(roomCode: string, champion: string): boolean {
  const twelveHours = 12 * 60 * 60 * 1000
  return readArchive().some(
    (entry) => entry.roomCode === roomCode && entry.champion === champion && Date.now() - entry.at < twelveHours,
  )
}
