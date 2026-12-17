export interface SubjectResource {
  title: string
  url: string
}

export interface SubjectGroup {
  group: number
  label: string
  subjects: string[]
}

export interface SubjectInfo {
  name: string
  group: number
  templates: SubjectResource[]
  guides: SubjectResource[]
  rqSteps: string[]
}

export const SUBJECT_GROUPS: SubjectGroup[] = [
  { group: 3, label: 'Group 3', subjects: ['Business Management', 'History', 'Global Politics', 'Philosophy'] },
  { group: 4, label: 'Group 4', subjects: ['Physics', 'Biology', 'Chemistry', 'Computer Science'] },
  { group: 5, label: 'Group 5', subjects: ['Math AI', 'Math AA'] },
]

const placeholder = (subject: string, kind: string) =>
  `https://docs.google.com/document/d/REPLACE_WITH_${kind.toUpperCase()}_${subject.toUpperCase().replace(/\\s+/g, '_')}/edit`

export const SUBJECTS: SubjectInfo[] = SUBJECT_GROUPS.flatMap((g) =>
  g.subjects.map((name) => ({
    name,
    group: g.group,
    templates: [
      { title: `Template ${name}`, url: placeholder(name, 'template') },
    ],
    guides: [
      { title: `Panduan lengkap ${name}`, url: placeholder(name, 'guide') },
    ],
    rqSteps: [
      'Tentukan topik luas yang kamu minati dalam subject ini.',
      'Narrow down ke isu spesifik yang bisa diteliti dengan data terbatas.',
      'Rumuskan pertanyaan yang bisa dijawab dengan bukti, bukan opini.',
      'Pastikan pertanyaan mengandung variabel yang bisa diukur atau dibandingkan.',
      'Cek dengan guru pembimbing apakah pertanyaan masuk akal dan realistis.',
    ],
  })),
)

export function findSubject(name: string): SubjectInfo | undefined {
  return SUBJECTS.find((s) => s.name === name)
}

export interface SubjectBackground {
  image: string
  credit: string
  pos: string
}

// One identity colour per subject (mid-tone so it works on both themes).
export const SUBJECT_ACCENTS: Record<string, string> = {
  'Business Management': '#1f7a5c',
  History: '#9a6a2f',
  'Global Politics': '#3a7ca5',
  Philosophy: '#7c5cbf',
  Physics: '#4f46a8',
  Biology: '#4c8a3f',
  Chemistry: '#b6406e',
  'Computer Science': '#12809c',
  'Math AI': '#c2662a',
  'Math AA': '#b23a48',
}

// Real photos per subject, tinted into the LKPD9 palette by CSS overlays.
export const SUBJECT_BACKGROUNDS: Record<string, SubjectBackground> = {
  'Business Management': {
    image:
      '/subjects/business-management.jpg',
    credit: 'Stock market charts illustration · Wikimedia Commons (CC0)',
    pos: 'center 38%',
  },
  History: {
    image:
      '/subjects/history.jpg',
    credit: 'Ggia · Wikimedia Commons',
    pos: 'center 36%',
  },
  'Global Politics': {
    image:
      '/subjects/global-politics.jpg',
    credit: 'Jakub Hałun · Wikimedia Commons',
    pos: 'center 44%',
  },
  Philosophy: {
    image:
      '/subjects/philosophy.jpg',
    credit: 'Roman Suzuki · Wikimedia Commons',
    pos: '70% 26%',
  },
  Physics: {
    image:
      '/subjects/physics.jpg',
    credit: 'David Monniaux · Wikimedia Commons',
    pos: '62% 42%',
  },
  Biology: {
    image:
      '/subjects/biology.jpg',
    credit: 'Matthew T Rader · Wikimedia Commons (CC BY-SA 4.0)',
    pos: 'center 48%',
  },
  Chemistry: {
    image:
      '/subjects/chemistry.jpg',
    credit: 'COD Newsroom · Wikimedia Commons',
    pos: 'center 68%',
  },
  'Computer Science': {
    image: '/subjects/computer-science.jpg',
    credit: 'Lorenzo Cafaro · StockSnap (CC0)',
    pos: 'center 40%',
  },
  'Math AI': {
    image: '/subjects/math-ai.jpg',
    credit: 'Altered Reality · StockSnap (CC0)',
    pos: 'center 40%',
  },
  'Math AA': {
    image:
      '/subjects/math-aa.jpg',
    credit: 'Manuelzapata04 · Wikimedia Commons',
    pos: 'center 42%',
  },
}

// Illustrative strong RQs per subject — patterns to adapt, not to copy.
export const SUBJECT_EXAMPLE_RQS: Record<string, string[]> = {
  'Business Management': [
    'Sejauh mana strategi penetrasi harga memengaruhi pangsa pasar aplikasi dompet digital di Indonesia pada 2020–2024?',
    'Sejauh mana perubahan struktur organisasi memengaruhi inovasi produk pada perusahaan rintisan teknologi?',
  ],
  History: [
    'Sejauh mana kebijakan Tanam Paksa menyebabkan kelaparan dan penurunan populasi di Hindia Belanda pada abad ke-19?',
    'Sejauh mana Perjanjian Versailles menjadi penyebab utama pecahnya Perang Dunia II?',
  ],
  'Global Politics': [
    'Sejauh mana PBB efektif dalam menyelesaikan sengketa perbatasan di Laut Cina Selatan?',
    'Sejauh mana media sosial memengaruhi partisipasi pemilih muda dalam pemilu demokratis?',
  ],
  Philosophy: [
    'Sejauh mana argumen Descartes membuktikan keberadaan Tuhan?',
    'Sejauh mana kebebasan individu dapat dibatasi demi keadilan sosial menurut John Rawls?',
  ],
  Physics: [
    'Sejauh mana variasi sudut peluncuran memengaruhi jarak tempuh proyektil pada gerak parabola?',
    'Sejauh mana intensitas cahaya memengaruhi nilai hambatan fotoresistor dalam rangkaian sederhana?',
  ],
  Biology: [
    'Sejauh mana konsentrasi pupuk organik memengaruhi laju pertumbuhan tanaman sawi?',
    'Sejauh mana aktivitas antibakteri ekstrak daun sirih menghambat pertumbuhan bakteri E. coli?',
  ],
  Chemistry: [
    'Sejauh mana konsentrasi asam sitrat memengaruhi kecepatan pelarutan tablet antasida dalam air?',
    'Sejauh mana suhu memengaruhi laju fermentasi ragi pada adonan roti?',
  ],
  'Computer Science': [
    'Sejauh mana penerapan algoritma pencarian biner meningkatkan kecepatan pencarian data dibandingkan pencarian linear?',
    'Sejauh mana antarmuka berbasis gamifikasi memengaruhi keterlibatan pengguna aplikasi belajar bahasa?',
  ],
  'Math AI': [
    'Sejauh mana model regresi linear dapat memprediksi penjualan berdasarkan anggaran iklan pada data UMKM?',
    'Sejauh mana diagram batang efektif dalam menyajikan data hasil survei kepuasan pelanggan?',
  ],
  'Math AA': [
    'Sejauh mana fungsi eksponensial memodelkan pertumbuhan bakteri pada kultur laboratorium?',
    'Sejauh mana turunan fungsi kuadrat menentukan titik maksimum keuntungan pada model biaya produksi?',
  ],
}

// Advisors listed per subject in Call My Advisor (display data; live
// activation still comes from the database allowlist + advisor opt-in).
export const SUBJECT_ADVISORS: Record<string, string[]> = {
  'Business Management': ['Alvin Kurnipomea M', 'Fahim Raditya'],
  History: ['Rayhan Dzaky N.P'],
  'Global Politics': ['Ello Eratus P'],
  Philosophy: ['Arka Jebran N'],
  Physics: ['Mikail Abimanyu Kenzie', 'Putu Gavin A.S'],
  Biology: ['Yudhistira Dwi H', 'Arka Jebran N'],
  Chemistry: ['Toby Uriel V.S'],
  'Computer Science': ['Fahim Raditya', 'Rayhan Dzaky N.P'],
  'Math AI': ['M. Ammar Amani'],
  'Math AA': ['Fahim Raditya', 'Gilbert Tan'],
}

// Exactly 4 subjects, at least one from each of Groups 3, 4 and 5.
export function subjectSelectionIssue(selected: string[]): string | null {
  if (selected.length !== 4) {
    return `Pilih tepat 4 subject (baru ${selected.length}).`
  }
  for (const group of SUBJECT_GROUPS) {
    if (!selected.some((name) => group.subjects.includes(name))) {
      return `Wajib minimal 1 subject dari ${group.label}.`
    }
  }
  return null
}
