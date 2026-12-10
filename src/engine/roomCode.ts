const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'

export function generateRoomCode(rng: () => number = Math.random): string {
  let code = ''
  for (let i = 0; i < 5; i++) {
    code += ALPHABET[Math.floor(rng() * ALPHABET.length)]
  }
  return code
}
