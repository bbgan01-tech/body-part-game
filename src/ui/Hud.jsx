import { useEffect, useState } from 'react'
import { useGame, say } from '../store'
import { PARTS, BY_ID } from '../data/parts'

const fmt = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`

function Clock() {
  const { phase, t0, tEnd } = useGame()
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(i) }, [])
  return fmt(phase === 'intro' ? 0 : Math.max(0, Math.floor(((tEnd || now) - t0) / 1000)))
}

function Toast() {
  const toast = useGame((s) => s.toast)
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!toast) return
    setShow(true)
    const t = setTimeout(() => setShow(false), 1700)
    return () => clearTimeout(t)
  }, [toast])
  return <div className={`toast ${toast?.type || ''} ${show ? 'show' : ''}`}>{toast?.msg}</div>
}

export default function Hud() {
  const s = useGame()
  const cur = s.phase === 'play' ? BY_ID[s.order[s.idx]] : null
  const [showWin, setShowWin] = useState(false)
  useEffect(() => {
    if (s.phase !== 'win') { setShowWin(false); return }
    const t = setTimeout(() => setShowWin(true), 1600)
    return () => clearTimeout(t)
  }, [s.phase])

  const stars = s.mistakes <= 1 ? 3 : s.mistakes <= 4 ? 2 : 1
  const word = s.phase === 'intro' ? 'Ready?' : s.phase === 'win' ? 'All done!' : s.listen ? '? ? ?' : cur?.word
  const thai = s.phase === 'intro' ? 'พร้อมหรือยัง' : s.phase === 'win' ? 'ประกอบร่างครบแล้ว' : s.listen ? 'ฟังเสียงแล้วหาให้เจอ 🎧' : cur?.th

  return (
    <div className="hud">
      <div className="top">
        <h1 className="logo">Body Parts 3D<small>เกมคำศัพท์ส่วนต่าง ๆ ของร่างกาย</small></h1>

        <div className="mission" key={`${s.idx}-${s.phase}-${s.listen}`}>
          <div>
            <div className="find">Find the… / หาชิ้นส่วนนี้</div>
            <div className="word">{word}</div>
            <div className="thai">{thai}</div>
          </div>
          <button className="speak" title="ฟังเสียง" onClick={() => cur && say(cur.word, true)}>🔊</button>
        </div>

        <div className="stats">
          <div className="pill">⭐ {s.score}</div>
          <div className="pill">⏱ <Clock /></div>
          <div className="progress"><i style={{ width: `${(s.idx / PARTS.length) * 100}%` }} /></div>
        </div>
      </div>

      <Toast />

      <div className="tools">
        <button className="btn" onClick={s.hintMe} disabled={s.phase !== 'play'}>💡 คำใบ้ (-3)</button>
        <button className={`btn ${s.listen ? 'on' : ''}`} onClick={() => s.toggle('listen')}>🎧 โหมดฟัง</button>
        <button className={`btn ${s.learn ? 'on' : ''}`} onClick={() => s.toggle('learn')}>📖 แสดงคำ</button>
        <button className={`btn ${s.sound ? 'on' : ''}`} onClick={() => s.toggle('sound')}>{s.sound ? '🔈 เสียง' : '🔇 ปิดเสียง'}</button>
        <button className="btn" onClick={s.start}>🔄 เริ่มใหม่</button>
      </div>

      {s.phase === 'intro' && (
        <div className="modal">
          <div className="modal-box">
            <h2>Let's Build a Body!</h2>
            <p>ฟังและอ่านคำศัพท์ด้านบน 👀<br />แล้ว <b>ลากชิ้นส่วนจากแท่น</b> ไปวางบน<br /><b>ตำแหน่งที่ถูกต้อง</b> ของร่างกาย</p>
            <p className="sub">💡 ลากพื้นที่ว่างเพื่อหมุนดูโมเดล 3D</p>
            <button className="btn big" onClick={s.start}>▶ เริ่มเล่น</button>
          </div>
        </div>
      )}

      {showWin && (
        <div className="modal">
          <div className="modal-box">
            <h2>Great Job! 🎉</h2>
            <div className="stars">{[1, 2, 3].map((i) => <span key={i} className={i <= stars ? '' : 'off'}>⭐</span>)}</div>
            <p>คะแนน <b>{s.score}</b> · เวลา <b>{fmt(Math.floor((s.tEnd - s.t0) / 1000))}</b> · ผิด <b>{s.mistakes}</b> ครั้ง</p>
            <p className="sub">แตะคำเพื่อฟังเสียงอีกครั้ง 👇</p>
            <div className="chips">
              {PARTS.map((p) => <button key={p.id} className="chip" onClick={() => say(p.word, true)}>{p.word} · {p.th}</button>)}
            </div>
            <button className="btn big" onClick={s.start}>🔄 เล่นอีกครั้ง</button>
          </div>
        </div>
      )}
    </div>
  )
}