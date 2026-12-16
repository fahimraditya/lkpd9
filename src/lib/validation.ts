const NAME_PATTERN =
  /^[A-Za-zÀ-ÖØ-öø-ÿĀ-ž.'’-]+(?: [A-Za-zÀ-ÖØ-öø-ÿĀ-ž.'’-]+)+$/

export type NameResult =
  | { ok: true; name: string }
  | { ok: false; message: string }

export function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ')
}

export function validateDisplayName(raw: string): NameResult {
  const name = normalizeName(raw)

  if (name === '') {
    return { ok: false, message: 'Nama asli wajib diisi.' }
  }

  const length = Array.from(name).length
  if (length < 2 || length > 60) {
    return { ok: false, message: 'Nama asli harus 2 sampai 60 huruf.' }
  }

  if (!NAME_PATTERN.test(name)) {
    return {
      ok: false,
      message:
        'Gunakan nama asli minimal dua kata. Hanya huruf, spasi, titik, apostrof, atau tanda hubung.',
    }
  }

  return { ok: true, name }
}

export function suggestedName(raw: string): string {
  return normalizeName(raw).slice(0, 60)
}

export function parseYear(raw: string): { ok: true; year: number | null } | { ok: false; message: string } {
  const value = raw.trim()
  if (value === '') return { ok: true, year: null }

  if (!/^\d{4}$/.test(value)) {
    return { ok: false, message: 'Tahun harus 4 angka antara 1000 dan 2100.' }
  }

  const year = Number(value)
  if (year < 1000 || year > 2100) {
    return { ok: false, message: 'Tahun harus 4 angka antara 1000 dan 2100.' }
  }

  return { ok: true, year }
}
