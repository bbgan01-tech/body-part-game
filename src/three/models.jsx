import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { MAT, GHOST, HINT, HEAD, headZ, makeHeadGeometry } from './materials'

export const MatMode = createContext('real')            // 'real' | 'ghost' | 'hint'
export const ShiftCtx = createContext({ current: 0 })   // หดชิ้นคู่เข้าหากันตอนอยู่บนแท่น
const useM = () => {
  const mode = useContext(MatMode)
  return (k) => (mode === 'real' ? MAT[k] : mode === 'hint' ? HINT : GHOST)
}

const SPH = new THREE.SphereGeometry(1, 40, 28)
const UP = new THREE.Vector3(0, 1, 0)
const P = (x, y, o = 0) => [x, y, headZ(x, y) + o]   // จุดบนผิวหน้า

/* ---------- ตัวช่วย ---------- */
export function Shadowed({ cast = true, children }) {
  const ref = useRef()
  useLayoutEffect(() => {
    ref.current.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = true } })
  })
  return <group ref={ref}>{children}</group>
}

function Sym({ children }) {           // สร้างซ้าย-ขวาแบบสมมาตร
  const sh = useContext(ShiftCtx), a = useRef(), b = useRef()
  useFrame(() => { if (a.current) { a.current.position.x = -sh.current; b.current.position.x = sh.current } })
  return (<>
    <group ref={a}>{children}</group>
    <group ref={b} scale={[-1, 1, 1]}>{children}</group>
  </>)
}

function Ell({ p = [0, 0, 0], s, r, q, mat }) {
  const rot = q ? { quaternion: q } : { rotation: r || [0, 0, 0] }
  return <mesh geometry={SPH} position={p} scale={s} material={mat} {...rot} />
}

function Limb({ from, to, r1, r2 = r1, caps = true, mat }) {
  const t = useMemo(() => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a)
    return { mid: a.clone().lerp(b, 0.5).toArray(), len: d.length(), q: new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()) }
  }, [from.join(), to.join()])
  return (<>
    <mesh position={t.mid} quaternion={t.q} material={mat}><cylinderGeometry args={[r2, r1, t.len, 32]} /></mesh>
    {caps && (<>
      <mesh geometry={SPH} position={from} scale={r1} material={mat} />
      <mesh geometry={SPH} position={to} scale={r2} material={mat} />
    </>)}
  </>)
}

function Tube({ pts, r, mat }) {
  const geo = useMemo(() => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 12, false), [JSON.stringify(pts), r])
  useEffect(() => () => geo.dispose(), [geo])
  return (<>
    <mesh geometry={geo} material={mat} />
    <mesh geometry={SPH} position={pts[0]} scale={r} material={mat} />
    <mesh geometry={SPH} position={pts[pts.length - 1]} scale={r} material={mat} />
  </>)
}

/* ---------- ลำตัวพื้นฐาน (โครงที่รอประกอบ) ---------- */
export function Base() {
  const g = useMemo(() => {
    const lathe = (pts) => { const l = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 72); l.scale(1, 1, 0.68); return l }
    const heart = new THREE.Shape()
    heart.moveTo(0, -0.027)
    heart.bezierCurveTo(-0.036, 0, -0.022, 0.027, 0, 0.011)
    heart.bezierCurveTo(0.022, 0.027, 0.036, 0, 0, -0.027)
    return {
      head: makeHeadGeometry(),
      torso: lathe([[0.001, 0.74], [0.156, 0.74], [0.158, 0.8], [0.15, 0.9], [0.153, 1.0], [0.162, 1.08], [0.152, 1.13], [0.118, 1.17], [0.065, 1.2], [0.001, 1.21]]),
      pelvis: lathe([[0.001, 0.655], [0.12, 0.66], [0.148, 0.7], [0.149, 0.77], [0.145, 0.79], [0.001, 0.8]]),
      collar: new THREE.TorusGeometry(0.054, 0.01, 12, 48),
      heart: new THREE.ExtrudeGeometry(heart, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 3, curveSegments: 24 }),
    }
  }, [])
  return (
    <Shadowed>
      <mesh geometry={g.head} position={HEAD.c} material={MAT.head} />
      <mesh position={[0, 1.235, -0.012]} material={MAT.skin}><cylinderGeometry args={[0.043, 0.047, 0.13, 32]} /></mesh>
      <mesh geometry={g.torso} material={MAT.shirt} />
      <mesh geometry={g.collar} position={[0, 1.2, -0.006]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.78, 1]} material={MAT.trim} />
      <mesh geometry={g.heart} position={[0, 0.985, 0.099]} material={MAT.print} />
      <mesh geometry={g.pelvis} material={MAT.shorts} />
      <Sym>
        <Ell p={[0.148, 1.105, 0]} s={[0.06, 0.058, 0.056]} mat={MAT.shirt} />
        <Limb from={[0.16, 1.1, 0]} to={[0.19, 0.995, 0.001]} r1={0.058} r2={0.05} caps={false} mat={MAT.shirt} />
        <Limb from={[0.19, 0.995, 0.001]} to={[0.1915, 0.988, 0.001]} r1={0.0505} caps={false} mat={MAT.trim} />
        <Limb from={[0.075, 0.72, 0]} to={[0.08, 0.585, 0.003]} r1={0.072} r2={0.066} caps={false} mat={MAT.shorts} />
      </Sym>
    </Shadowed>
  )
}

/* ---------- ชิ้นส่วนที่ต้องลากวาง ---------- */
function Hair() {
  const m = useM()
  const { cap, locks } = useMemo(() => {
    const cap = new THREE.SphereGeometry(1, 72, 36, 0, Math.PI * 2, 0, Math.PI * 0.56)
    const locks = []
    for (let i = 0; i < 20; i++) {
      const phi = (i / 20) * Math.PI * 2 + 0.08
      const out = new THREE.Vector3(-Math.cos(phi), 0, Math.sin(phi))
      const tan = new THREE.Vector3(0, -1, 0).addScaledVector(out, 0.25).normalize()
      locks.push({ p: out.clone().multiplyScalar(0.93).toArray(), q: new THREE.Quaternion().setFromUnitVectors(UP, tan),
        s: [0.16, 0.24 + ((i * 37) % 10) / 100, 0.16] })
    }
    return { cap, locks }
  }, [])
  return (
    <group position={[0, 1.408, -0.006]} rotation={[-0.78, 0, 0]} scale={[0.137, 0.167, 0.151]}>
      <mesh geometry={cap} material={m('hair')} />
      {locks.map((l, i) => <Ell key={i} p={l.p} q={l.q} s={l.s} mat={m('hair')} />)}
      <Ell p={[0.1, 0.94, 0.1]} s={[0.35, 0.12, 0.3]} r={[0.2, 0, 0.1]} mat={m('hair')} />
    </group>
  )
}

function Eyebrows() {
  const m = useM()
  const pts = useMemo(() => [P(0.026, 1.446, 0.003), P(0.05, 1.455, 0.004), P(0.074, 1.449, 0.002)], [])
  return <Sym><Tube pts={pts} r={0.0042} mat={m('brow')} /></Sym>
}

function Eyes() {
  const m = useM()
  const g = useMemo(() => {
    const R = 0.0225, thU = Math.PI * 0.283, thL = Math.PI * 0.74
    const lash = new THREE.TorusGeometry(R * Math.sin(thU), 0.0011, 6, 40, Math.PI); lash.rotateZ(Math.PI)
    return {
      upper: new THREE.SphereGeometry(R, 40, 16, 0, Math.PI * 2, 0, thU),
      lower: new THREE.SphereGeometry(R * 0.99, 40, 10, 0, Math.PI * 2, thL, Math.PI - thL),
      lash, lashPos: [0, R * Math.cos(thU) * Math.cos(0.3), R * Math.cos(thU) * Math.sin(0.3)],
      c: P(0.047, 1.412, -0.0105),
    }
  }, [])
  return (
    <Sym>
      <group position={g.c}>
        <mesh geometry={SPH} scale={0.021} rotation={[0, -0.06, 0]} material={m('eye')} />
        <mesh geometry={g.upper} rotation={[0.3, 0, 0]} material={m('lid')} />
        <mesh geometry={g.lower} rotation={[-0.3, 0, 0]} material={m('lid')} />
        <mesh geometry={g.lash} position={g.lashPos} rotation={[-Math.PI / 2 + 0.3, 0, 0]} material={m('lash')} />
      </group>
    </Sym>
  )
}

function Ears() {
  const m = useM()
  const helix = useMemo(() => { const t = new THREE.TorusGeometry(1, 0.22, 12, 40, Math.PI * 1.5); t.rotateZ(-Math.PI / 2); return t }, [])
  return (
    <Sym>
      <group position={[0.126, 1.375, -0.01]} rotation={[0, -0.32, -0.06]}>
        <Ell p={[0.005, 0, 0]} s={[0.009, 0.03, 0.02]} mat={m('skinDeep')} />
        <mesh geometry={helix} position={[0.01, 0.002, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.02, 0.03, 0.02]} material={m('skin')} />
        <Ell p={[0.006, -0.027, 0.003]} s={[0.008, 0.011, 0.01]} mat={m('skin')} />
        <Ell p={[0.009, -0.004, 0.015]} s={[0.005, 0.007, 0.005]} mat={m('skin')} />
      </group>
    </Sym>
  )
}

function Nose() {
  const m = useM()
  const v = useMemo(() => ({ a: P(0, 1.41, -0.003), b: P(0, 1.374, 0.011), tip: P(0, 1.368, 0.011),
    ala: P(0.012, 1.3635, 0.004), hole: P(0.007, 1.3585, 0.006) }), [])
  return (<>
    <Limb from={v.a} to={v.b} r1={0.0075} r2={0.0105} mat={m('skin')} />
    <Ell p={v.tip} s={[0.0125, 0.0115, 0.0115]} mat={m('skin')} />
    <Sym>
      <Ell p={v.ala} s={[0.0085, 0.0075, 0.0085]} r={[0, 0.4, 0]} mat={m('skin')} />
      <Ell p={v.hole} s={[0.0035, 0.002, 0.0042]} mat={m('nostril')} />
    </Sym>
  </>)
}

function Mouth() {
  const m = useM()
  const v = useMemo(() => ({
    up: [P(-0.024, 1.336, 0.002), P(-0.011, 1.333, 0.006), P(0, 1.3315, 0.007), P(0.011, 1.333, 0.006), P(0.024, 1.336, 0.002)],
    low: [P(-0.019, 1.33, 0.002), P(-0.009, 1.3225, 0.0065), P(0, 1.321, 0.0075), P(0.009, 1.3225, 0.0065), P(0.019, 1.33, 0.002)],
    line: [P(-0.026, 1.3345, 0), P(0, 1.3275, 0.004), P(0.026, 1.3345, 0)],
  }), [])
  return (<>
    <Tube pts={v.line} r={0.0018} mat={m('mouthLine')} />
    <Tube pts={v.up} r={0.0048} mat={m('lip')} />
    <Tube pts={v.low} r={0.0068} mat={m('lip')} />
  </>)
}

function Arms() {
  const s = useM()('skin')
  return (
    <Sym>
      <Limb from={[0.182, 1.09, 0]} to={[0.212, 0.86, 0.002]} r1={0.037} r2={0.031} mat={s} />
      <Limb from={[0.212, 0.86, 0.002]} to={[0.234, 0.655, 0.024]} r1={0.03} r2={0.0245} mat={s} />
      <Ell p={[0.221, 0.8, 0.008]} s={[0.031, 0.055, 0.03]} r={[0.1, 0, 0.1]} mat={s} />
    </Sym>
  )
}

const FINGERS = [{ z: 0.021, l: 0.032, r: 0.0068 }, { z: 0.008, l: 0.037, r: 0.0072 }, { z: -0.005, l: 0.034, r: 0.0069 }, { z: -0.017, l: 0.027, r: 0.006 }]
function Hands() {
  const s = useM()('skin')
  return (
    <Sym>
      <group position={[0.238, 0.602, 0.022]}>
        <Ell s={[0.0155, 0.037, 0.03]} mat={s} />
        {FINGERS.map((f, i) => (
          <Limb key={i} from={[-0.001, -0.026, f.z]} to={[-0.009, -0.026 - f.l, f.z + 0.003]} r1={f.r} r2={f.r * 0.85} mat={s} />
        ))}
        <Limb from={[-0.006, 0.004, 0.024]} to={[-0.013, -0.026, 0.038]} r1={0.0085} r2={0.007} mat={s} />
      </group>
    </Sym>
  )
}

function Legs() {
  const m = useM()
  return (
    <Sym>
      <Limb from={[0.077, 0.7, 0]} to={[0.08, 0.39, 0.008]} r1={0.056} r2={0.042} mat={m('skin')} />
      <Limb from={[0.08, 0.39, 0.008]} to={[0.081, 0.1, 0]} r1={0.04} r2={0.029} mat={m('skin')} />
      <Ell p={[0.081, 0.29, -0.01]} s={[0.04, 0.075, 0.04]} mat={m('skin')} />
      <Limb from={[0.081, 0.165, 0.001]} to={[0.081, 0.075, 0.003]} r1={0.0345} r2={0.0335} caps={false} mat={m('sock')} />
      <Limb from={[0.081, 0.15, 0.001]} to={[0.081, 0.14, 0.001]} r1={0.0355} caps={false} mat={m('stripe')} />
    </Sym>
  )
}

function Feet() {
  const m = useM()
  return (
    <Sym>
      <group position={[0.081, 0, 0]}>
        <Limb from={[0, 0.098, -0.008]} to={[0, 0.058, -0.006]} r1={0.037} r2={0.045} caps={false} mat={m('shoe')} />
        <Ell p={[0, 0.05, 0.028]} s={[0.046, 0.042, 0.09]} mat={m('shoe')} />
        <RoundedBox args={[0.1, 0.022, 0.2]} radius={0.009} smoothness={4} position={[0, 0.011, 0.028]} material={m('sole')} />
        <Ell p={[0, 0.03, 0.088]} s={[0.044, 0.022, 0.034]} mat={m('sole')} />
        {[[0.0905, 0.04], [0.0875, 0.062]].map(([y, z], i) => (
          <mesh key={i} position={[0, y, z]} rotation={[0.25 + i * 0.15, 0, 0]} material={m('sole')}>
            <boxGeometry args={[0.03, 0.005, 0.007]} />
          </mesh>
        ))}
      </group>
    </Sym>
  )
}

export const MODELS = { hair: Hair, eyebrows: Eyebrows, eyes: Eyes, ears: Ears, nose: Nose, mouth: Mouth, arms: Arms, hands: Hands, legs: Legs, feet: Feet }