import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Environment, Lightformer, Html } from '@react-three/drei'
import * as THREE from 'three'
import { MAT, GHOST, HINT } from './materials'
import { Base, MODELS, MatMode, ShiftCtx, Shadowed } from './models'
import { PARTS, BY_ID } from '../data/parts'
import { useGame, say, sfx } from '../store'

const TRAY = 0.24
const HIT_GEO = new THREE.SphereGeometry(0.13, 16, 12)
const HIT_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
const { clamp, lerp, damp } = THREE.MathUtils

/* ---------- กล้องปรับตามขนาดจอ ---------- */
function CameraRig() {
  const camera = useThree((s) => s.camera), size = useThree((s) => s.size), controls = useThree((s) => s.controls)
  useEffect(() => {
    const aspect = size.width / size.height, portrait = aspect < 0.9
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const [ty, hh, hw] = portrait ? [0.6, 1.78, 0.85] : [0.74, 1.17, 1.08]
    const dist = Math.max(hh / t, hw / (t * aspect))
    camera.position.set(0, ty + 0.15, dist); camera.far = dist + 20; camera.updateProjectionMatrix()
    if (controls) { controls.target.set(0, ty, 0); controls.update() } else camera.lookAt(0, ty, 0)
  }, [size.width, size.height, controls, camera])
  return null
}

/* ---------- แสงสตูดิโอ ---------- */
function Lights() {
  return (<>
    <hemisphereLight args={['#ffffff', '#d8ccff', 0.35]} />
    <directionalLight position={[1.8, 3.4, 2.8]} intensity={1.7} castShadow
      shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} shadow-normalBias={0.012}>
      <orthographicCamera attach="shadow-camera" args={[-1.7, 1.7, 1.9, -1.4, 0.5, 10]} />
    </directionalLight>
    <directionalLight position={[-2.5, 2, -2.5]} intensity={0.9} color="#c9d4ff" />
    <Environment resolution={256}>
      <Lightformer form="rect" intensity={2} color="#fff4ea" position={[0, 4, 4]} scale={[8, 3, 1]} />
      <Lightformer form="rect" intensity={1.1} color="#ffe2ef" position={[-5, 1.5, 1]} scale={[3, 5, 1]} />
      <Lightformer form="rect" intensity={1.1} color="#dde8ff" position={[5, 1.5, 1]} scale={[3, 5, 1]} />
      <Lightformer form="circle" intensity={1.4} color="#ffffff" position={[0, 6, 0]} scale={4} />
      <Lightformer form="rect" intensity={0.6} color="#cfc6ff" position={[0, -3, 2]} scale={[8, 2, 1]} />
    </Environment>
  </>)
}

function Pulse() {
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    GHOST.opacity = 0.2 + Math.sin(t * 2.5) * 0.07
    HINT.opacity = 0.5 + Math.sin(t * 9) * 0.2
  })
  return null
}

function Stage() {
  return (
    <group position={[0, -0.04, 0]}>
      <mesh receiveShadow material={MAT.platform}><cylinderGeometry args={[0.46, 0.49, 0.08, 96]} /></mesh>
      <mesh position={[0, 0.041, 0]} rotation={[-Math.PI / 2, 0, 0]} material={MAT.rim}><torusGeometry args={[0.455, 0.008, 12, 128]} /></mesh>
    </group>
  )
}

/* ---------- ตัวละคร + ช่องวาง ---------- */
function Slot({ meta }) {
  const placed = useGame((s) => !!s.placed[meta.id]), hint = useGame((s) => s.hint === meta.id)
  const ref = useRef(), pop = useRef(0), Model = MODELS[meta.id]
  const neg = useMemo(() => meta.anchor.map((n) => -n), [meta])
  useEffect(() => { if (placed) pop.current = 1 }, [placed])
  useFrame((_, dt) => {
    if (!ref.current) return
    pop.current = Math.max(0, pop.current - dt * 1.8)
    const p = pop.current
    ref.current.scale.setScalar(1 + Math.sin(p * Math.PI * 3) * p * 0.15)
  })
  const click = (e) => {
    if (!placed) return
    e.stopPropagation(); say(meta.word, true)
    useGame.getState().showToast(`🔊 ${meta.word} = ${meta.th}`, 'info')
  }
  return (
    <group ref={ref} position={meta.anchor} onClick={click}>
      <group position={neg}>
        <MatMode.Provider value={placed ? 'real' : hint ? 'hint' : 'ghost'}>
          <Shadowed cast={placed}><Model /></Shadowed>
        </MatMode.Provider>
      </group>
    </group>
  )
}

function Character() {
  const ref = useRef(), phase = useGame((s) => s.phase)
  useFrame(({ clock }, dt) => {
    const g = ref.current, t = clock.elapsedTime
    if (phase === 'win') { g.rotation.y = Math.sin(t * 3.2) * 0.35; g.position.y = Math.abs(Math.sin(t * 6.4)) * 0.05 }
    else { g.rotation.y = damp(g.rotation.y, 0, 4, dt); g.position.y = damp(g.position.y, 0, 6, dt); g.scale.y = 1 + Math.sin(t * 1.8) * 0.004 }
  })
  return (
    <group ref={ref}>
      <Base />
      {PARTS.map((p) => <Slot key={p.id} meta={p} />)}
    </group>
  )
}

/* ---------- ชิ้นส่วนบนแท่น (ลากได้) ---------- */
function Pedestal({ pos, hint, done }) {
  return (
    <group position={pos}>
      <mesh material={MAT.pedestal} castShadow receiveShadow><cylinderGeometry args={[0.12, 0.13, 0.035, 48]} /></mesh>
      <mesh position={[0, 0.019, 0]} rotation={[-Math.PI / 2, 0, 0]} material={hint ? MAT.rimHint : done ? MAT.rimDone : MAT.rim}>
        <torusGeometry args={[0.11, 0.006, 10, 64]} />
      </mesh>
    </group>
  )
}

function Piece({ meta, home, seed }) {
  const root = useRef(), inner = useRef(), shift = useRef(meta.pack), shake = useRef(0), cleanup = useRef(null)
  const placed = useGame((s) => !!s.placed[meta.id])
  const hint = useGame((s) => s.hint === meta.id)
  const learn = useGame((s) => s.learn)
  const camera = useThree((s) => s.camera), gl = useThree((s) => s.gl), get = useThree((s) => s.get)
  const [dragging, setDragging] = useState(false)
  const [hover, setHover] = useState(false)
  const Model = MODELS[meta.id]
  const base = Math.min(3.5, TRAY / meta.tsize)
  const neg = useMemo(() => meta.anchor.map((n) => -n), [meta])
  const v = useMemo(() => ({
    ray: new THREE.Raycaster(), ndc: new THREE.Vector2(), hit: new THREE.Vector3(), goal: new THREE.Vector3(...home),
    plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), -meta.anchor[2]),   // ลากบนระนาบความลึกเดียวกับจุดวาง
  }), [meta])

  useEffect(() => { v.goal.set(...home); root.current?.position.set(...home) }, [home.join(), placed])
  useEffect(() => () => cleanup.current?.(), [])

  const toWorld = (cx, cy) => {
    const r = gl.domElement.getBoundingClientRect()
    v.ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1)
    v.ray.setFromCamera(v.ndc, camera)
    return v.ray.ray.intersectPlane(v.plane, v.hit)
  }

  const onDown = (e) => {
    if (useGame.getState().phase !== 'play' || placed || cleanup.current) return
    e.stopPropagation()
    const controls = get().controls
    if (controls) controls.enabled = false
    sfx('pick'); setDragging(true); document.body.style.cursor = 'grabbing'
    const p = toWorld(e.nativeEvent.clientX, e.nativeEvent.clientY); if (p) v.goal.copy(p)

    const move = (ev) => { const q = toWorld(ev.clientX, ev.clientY); if (q) v.goal.copy(q) }
    const up = () => {
      cleanup.current()
      if (controls) controls.enabled = true
      document.body.style.cursor = 'auto'; setDragging(false)
      const a = meta.anchor, g = v.goal
      const d = Math.hypot(g.x - a[0], g.y - a[1])
      const onBody = Math.abs(g.x) < 0.42 && g.y > -0.05 && g.y < 1.68
      const zone = d <= meta.tol ? 'spot' : onBody ? 'body' : 'away'
      const ok = useGame.getState().drop(meta.id, zone)
      if (!ok) { v.goal.set(...home); if (zone !== 'away') shake.current = 1 }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    cleanup.current = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      cleanup.current = null
    }
  }

  useFrame(({ clock }, dt) => {
    const g = root.current, s = inner.current
    if (!g || !s) return
    const t = clock.elapsedTime + seed * 1.3
    const k = 1 - Math.exp(-dt * (dragging ? 28 : 10))
    g.position.x += (v.goal.x - g.position.x) * k
    g.position.z += (v.goal.z - g.position.z) * k
    g.position.y += (v.goal.y + (dragging ? 0 : Math.sin(t * 1.7) * 0.012) - g.position.y) * k

    // ยิ่งลากเข้าใกล้ตำแหน่งจริง ชิ้นจะค่อย ๆ กลับเป็นขนาดจริง
    let sc, f = 1
    if (dragging) {
      f = clamp((Math.hypot(v.goal.x - meta.anchor[0], v.goal.y - meta.anchor[1]) - 0.06) / 0.4, 0, 1)
      sc = lerp(1, base * 0.85, f)
    } else sc = base * (hover ? 1.1 : 1) * (hint ? 1 + Math.sin(t * 12) * 0.07 : 1)
    shift.current = lerp(shift.current, meta.pack * f, k)
    s.scale.setScalar(lerp(s.scale.x, sc, k))
    s.rotation.y += ((dragging ? 0 : Math.sin(t * 0.8) * 0.55) - s.rotation.y) * k
    shake.current = Math.max(0, shake.current - dt * 2.2)
    s.rotation.z = Math.sin(shake.current * 40) * 0.25 * shake.current
  })

  return (<>
    <Pedestal pos={[home[0], home[1] - 0.165, home[2]]} hint={hint} done={placed} />
    {!placed && (
      <group ref={root} position={home} onPointerDown={onDown}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); if (!cleanup.current) document.body.style.cursor = 'grab' }}
        onPointerOut={() => { setHover(false); if (!cleanup.current) document.body.style.cursor = 'auto' }}>
        <mesh geometry={HIT_GEO} material={HIT_MAT} />
        <group ref={inner} scale={base}>
          <group position={neg}>
            <ShiftCtx.Provider value={shift}>
              <Shadowed><Model /></Shadowed>
            </ShiftCtx.Provider>
          </group>
        </group>
        {learn && !dragging && (
          <Html center position={[0, -0.21, 0]} zIndexRange={[10, 0]} className="tag">{meta.word}</Html>
        )}
      </group>
    )}
  </>)
}

function Tray() {
  const order = useGame((s) => s.trayOrder)
  const portrait = useThree((s) => s.size.width / s.size.height < 0.9)
  const homes = useMemo(() => order.map((_, i) => portrait
    ? [-0.6 + (i % 5) * 0.3, i < 5 ? -0.22 : -0.55, 0.55]
    : [i % 2 ? 0.82 : -0.82, 1.42 - Math.floor(i / 2) * 0.32, 0.15]), [order, portrait])
  return order.map((id, i) => <Piece key={id} meta={BY_ID[id]} home={homes[i]} seed={i} />)
}

/* ---------- พลุกระดาษ 3D ---------- */
function Confetti() {
  const phase = useGame((s) => s.phase), ref = useRef(), N = 180
  const parts = useMemo(() => Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3() })), [])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    const cols = ['#ff6f9f', '#7c6cff', '#ffd35a', '#4fd1a5', '#4fb2ff'].map((c) => new THREE.Color(c))
    for (let i = 0; i < N; i++) ref.current.setColorAt(i, cols[i % cols.length])
    ref.current.instanceColor.needsUpdate = true
  }, [])
  useEffect(() => {
    if (phase !== 'win') return
    parts.forEach((q) => {
      q.p.set((Math.random() - 0.5) * 2.4, 2 + Math.random() * 1.6, (Math.random() - 0.5) * 1.4)
      q.v.set((Math.random() - 0.5) * 0.3, -(0.5 + Math.random() * 0.6), 0)
      q.r.set(Math.random() * 6, Math.random() * 6, 0)
      q.w.set(2 + Math.random() * 6, 2 + Math.random() * 6, 0)
    })
  }, [phase])
  useFrame(({ clock }, dt) => {
    const m = ref.current
    m.visible = phase === 'win'
    if (!m.visible) return
    parts.forEach((q, i) => {
      q.p.addScaledVector(q.v, dt); q.p.x += Math.sin(clock.elapsedTime * 2 + i) * dt * 0.15
      q.r.x += q.w.x * dt; q.r.y += q.w.y * dt
      dummy.position.copy(q.p); dummy.rotation.copy(q.r); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}>
      <planeGeometry args={[0.035, 0.05]} />
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.5} />
    </instancedMesh>
  )
}

export default function Scene() {
  return (<>
    <CameraRig />
    <OrbitControls makeDefault enablePan={false} enableZoom={false} enableDamping rotateSpeed={0.5}
      minAzimuthAngle={-0.6} maxAzimuthAngle={0.6} minPolarAngle={1.15} maxPolarAngle={1.72} />
    <Lights />
    <Pulse />
    <Stage />
    <Character />
    <Tray />
    <Confetti />
  </>)
}