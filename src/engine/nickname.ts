const NICKNAME_RE = /^[A-Za-z0-9_-]{2,12}$/

const LEET: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
  '!': 'i',
}

const BLOCKED = [
  'anal',
  'anil',
  'bastard',
  'bitch',
  'boob',
  'bollock',
  'clit',
  'cock',
  'cum',
  'cunt',
  'dick',
  'dildo',
  'fag',
  'fap',
  'homo',
  'horny',
  'jizz',
  'nazi',
  'nigg',
  'penis',
  'porn',
  'pussy',
  'rape',
  'sex',
  'shit',
  'slut',
  'spunk',
  'tit',
  'twat',
  'wank',
  'whore',
  'xxx',
]

export type NicknameResult =
  | { ok: true; name: string }
  | { ok: false; error: string }

export function validateNickname(raw: string): NicknameResult {
  const name = raw.trim()
  if (!NICKNAME_RE.test(name)) {
    return {
      ok: false,
      error: 'Nickname must be 2-12 characters: letters, numbers, _ or - only.',
    }
  }
  const normalized = name
    .toLowerCase()
    .split('')
    .map((c) => LEET[c] ?? c)
    .join('')
  if (BLOCKED.some((word) => normalized.includes(word))) {
    return { ok: false, error: 'Please pick a school-friendly nickname.' }
  }
  return { ok: true, name }
}
