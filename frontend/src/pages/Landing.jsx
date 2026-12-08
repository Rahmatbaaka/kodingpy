import { Link } from 'react-router-dom';
import {
  BookOpenIcon,
  CheckCircleIcon,
  SketchArrowNote,
  SketchUnderline,
  TerminalIcon,
  TrophyIcon,
} from '../components/SketchIcons';
import './Landing.css';

export default function Landing() {
  return (
    <main className="landing-container">
      <section className="landing-hero" aria-labelledby="landing-hero-title">
        <div>
          <span className="landing-eyebrow">Platform LMS &amp; Arena Python</span>
          <h1 id="landing-hero-title" className="landing-title">
            Kuasai <span className="sketch-highlight">Python</span> dari Modul
            Terarah hingga{' '}
            <span className="landing-underline-wrap">
              Arena Kompetisi
              <SketchUnderline />
            </span>
          </h1>
          <p className="landing-subtitle">
            kodingPy memadukan buku catatan belajar terstruktur (LMS) dan latihan
            pemrograman kompetitif berbasis Python 3. Tulis solusi, uji kasus
            otomatis, dan naikkan rating globalmu.
          </p>

          <div className="landing-cta-row">
            <Link to="/register" className="sketch-btn-primary landing-cta-btn">
              <span>Mulai Daftar Gratis</span>
            </Link>
            <Link to="/problems" className="sketch-btn-secondary landing-cta-btn">
              <TerminalIcon />
              <span>Jelajahi Soal</span>
            </Link>
          </div>

          <div className="landing-arrow-note">
            <span className="landing-arrow-text">
              Rating awal 1200 langsung aktif!
            </span>
            <SketchArrowNote />
          </div>
        </div>

        <aside className="sketch-box landing-preview-card" aria-label="Contoh soal Python">
          <div className="preview-card-header">
            <h2 className="preview-card-title">Latihan #01 — Jumlah Genap</h2>
            <span className="preview-badge">Easy • 1000 ms</span>
          </div>
          <pre className="preview-code-box">
            <code>
              <span className="preview-kw">def</span> hitung_genap(angka):{'\n'}
              {'  '}
              <span className="preview-kw">return</span> sum(x{' '}
              <span className="preview-kw">for</span> x{' '}
              <span className="preview-kw">in</span> angka{' '}
              <span className="preview-kw">if</span> x % 2 == 0){'\n\n'}
              print(hitung_genap([1, 2, 4, 7])){`  `}
              <span className="preview-str"># Output: 6</span>
            </code>
          </pre>
          <div className="preview-footer">
            <span>Status evaluasi: Accepted (4/4 Test Cases)</span>
            <Link to="/leaderboard" className="navbar-link">
              Lihat Peringkat →
            </Link>
          </div>
        </aside>
      </section>

      <section aria-labelledby="features-heading">
        <div className="landing-section-head">
          <h2 id="features-heading" className="landing-section-title">
            Dua Pilar Belajar dalam Satu Ruang
          </h2>
          <p className="landing-section-desc">
            Dirancang untuk mahasiswa dan pembelajar Python agar paham konsep
            sekaligus terlatih menyelesaikan masalah algoritmik.
          </p>
        </div>

        <div className="landing-bento">
          <article className="sketch-box sketch-box-interactive feature-card feature-card-lms">
            <div className="feature-icon-circle">
              <BookOpenIcon />
            </div>
            <span className="feature-tag">LMS Terstruktur</span>
            <h3 className="feature-title">
              Kursus, Modul, dan Latihan Bertahap
            </h3>
            <p className="feature-text">
              Ikuti alur materi dari tingkat Beginner hingga Advanced—lengkap
              dengan catatan teks, video pembelajaran, progres persentase
              otomatis, dan soal latihan di akhir setiap modul.
            </p>
          </article>

          <article className="sketch-box sketch-box-interactive feature-card feature-card-cp">
            <div className="feature-icon-circle">
              <TrophyIcon />
            </div>
            <span className="feature-tag">Competitive Programming</span>
            <h3 className="feature-title">Event &amp; Sistem Rating</h3>
            <p className="feature-text">
              Ikuti kontes ICPC, IOI, atau ujian kelas terjadwal. Setiap
              penyelesaian memengaruhi rating dan posisi di leaderboard global.
            </p>
          </article>

          <article className="sketch-box sketch-box-interactive feature-card feature-card-tilt">
            <div className="feature-icon-circle">
              <TerminalIcon />
            </div>
            <span className="feature-tag">Judge Python 3</span>
            <h3 className="feature-title">Uji Kasus Otomatis</h3>
            <p className="feature-text">
              Kirim kode langsung dari browser dan dapatkan umpan balik waktu
              eksekusi, memori, serta status test case secara instan.
            </p>
          </article>

          <article className="sketch-box sketch-box-interactive feature-card">
            <div className="feature-icon-circle">
              <CheckCircleIcon />
            </div>
            <span className="feature-tag">Editorial &amp; Tag</span>
            <h3 className="feature-title">Pembahasan &amp; Topik</h3>
            <p className="feature-text">
              Telusuri soal berdasarkan tag algoritma dan pelajari editorial
              resmi setelah menyelesaikan tantangan.
            </p>
          </article>

          <article className="sketch-box sketch-box-interactive feature-card">
            <div className="feature-icon-circle">
              <TrophyIcon />
            </div>
            <span className="feature-tag">Leaderboard Global</span>
            <h3 className="feature-title">Pantau Peringkatmu</h3>
            <p className="feature-text">
              Lihat daftar peringkat peserta berdasarkan rating tertinggi dan
              capaian max rating sepanjang waktu.
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
