export function SetupScreen() {
  return (
    <div className="setup-screen">
      <div className="card setup-card">
        <h1>LKPD9 belum terhubung ke Supabase</h1>
        <p>
          Aplikasi ini membutuhkan dua nilai dari project Supabase kamu. Salin
          <code>.env.example</code> menjadi <code>.env.local</code>, lalu isi:
        </p>
        <ul>
          <li>
            <code>VITE_SUPABASE_URL</code>
          </li>
          <li>
            <code>VITE_SUPABASE_ANON_KEY</code>
          </li>
        </ul>
        <p className="hint">
          Setelah nilai diisi, jalankan ulang server pengembangan.
        </p>
      </div>
    </div>
  )
}