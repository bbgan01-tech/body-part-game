import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/* ---------- รูปทรงศีรษะ (ทรงไข่ + กราม + คาง) ---------- */
export const HEAD = { c: [0, 1.4, 0], r: [0.128, 0.158, 0.142] }
const tx = (ny) => (ny < 0 ? 1 - 0.32 * ny * ny : 1 - 0.04 * ny * ny) // กรามสอบ
const tz = (ny) => (ny < 0 ? 1 - 0.1 * ny * ny : 1)
const chin = (ny, z0) => (ny < 0 ? 0.07 * -ny * Math.max(0, z0) : 0)   // คางยื่น

// คืนค่าความลึก z ของผิวหน้า ณ ตำแหน่ง (x, y) — ใช้วางตา จมูก ปาก ให้แนบผิว
export function headZ(x, y) {
  const [rx, ry, rz] = HEAD.r
  const ny = (y - HEAD.c[1]) / ry
  const nx = x / rx / tx(ny)
  const z0 = Math.sqrt(Math.max(0, 1 - ny * ny - nx * nx))
  return (z0 * tz(ny) + chin(ny, z0)) * rz
}

export function makeHeadGeometry() {
  let g = new THREE.SphereGeometry(1, 96, 72)
  g.deleteAttribute('normal'); g.deleteAttribute('uv')
  g = mergeVertices(g)
  const p = g.attributes.position, [rx, ry, rz] = HEAD.r
  const skin = new THREE.Color('#efc0a2'), blush = new THREE.Color('#ef9486'), c = new THREE.Color()
  const col = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    let w = 0
    for (const s of [-1, 1]) {           // แก้มระเรื่อ
      const dx = x - s * 0.55, dy = y + 0.22, dz = z - 0.78
      w = Math.max(w, Math.exp(-(dx * dx + dy * dy + dz * dz) / 0.035))
    }
    c.copy(skin).lerp(blush, w * 0.55).toArray(col, i * 3)
    p.setXYZ(i, x * tx(y) * rx, y * ry, (z * tz(y) + chin(y, z)) * rz)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

/* ---------- พื้นผิววาดจากโค้ด ---------- */
function canvasTex(w, h, draw, repeat) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  draw(cv.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat) }
  return t
}

const eyeTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#f4efea'; g.fillRect(0, 0, w, h)
  g.strokeStyle = 'rgba(200,90,90,.12)'
  for (let i = 0; i < 14; i++) {
    let x = 250 + Math.random() * 250, y = Math.random() * h
    g.beginPath(); g.moveTo(x, y)
    for (let k = 0; k < 5; k++) { x += (Math.random() - 0.5) * 30; y += (Math.random() - 0.5) * 30; g.lineTo(x, y) }
    g.stroke()
  }
  const cx = 128, cy = 128
  const gr = g.createRadialGradient(cx, cy, 10, cx, cy, 48)
  gr.addColorStop(0, '#3a2412'); gr.addColorStop(0.4, '#6e4423'); gr.addColorStop(0.78, '#8d5c30')
  gr.addColorStop(0.9, '#2e1a0d'); gr.addColorStop(1, 'rgba(46,26,13,0)')
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 48, 0, Math.PI * 2); g.fill()
  for (let i = 0; i < 90; i++) {         // ลายเส้นใยม่านตา
    const a = Math.random() * Math.PI * 2, r0 = 15 + Math.random() * 4, r1 = 30 + Math.random() * 12
    g.strokeStyle = `rgba(${200 + Math.random() * 55 | 0},${150 + Math.random() * 60 | 0},90,${0.12 + Math.random() * 0.15})`
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
    g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke()
  }
  g.fillStyle = '#080504'; g.beginPath(); g.arc(cx, cy, 15, 0, Math.PI * 2); g.fill()
})
eyeTex.colorSpace = THREE.SRGBColorSpace

const hairBump = canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * w, c = (Math.random() * 255) | 0
    g.strokeStyle = `rgba(${c},${c},${c},.35)`; g.lineWidth = 1 + Math.random() * 1.5
    g.beginPath(); g.moveTo(x, 0)
    g.bezierCurveTo(x + (Math.random() - 0.5) * 20, h * 0.33, x + (Math.random() - 0.5) * 20, h * 0.66, x + (Math.random() - 0.5) * 14, h)
    g.stroke()
  }
})

const knit = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); g.fillStyle = '#b4b4b4'
  for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
    g.beginPath(); g.ellipse(x + 2, y + 4, 1.6, 3.6, -0.5, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.ellipse(x + 6, y + 4, 1.6, 3.6, 0.5, 0, Math.PI * 2); g.fill()
  }
}, [14, 8])

const twill = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a8a8a8'; g.lineWidth = 2
  for (let i = -h; i < w; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke() }
}, [10, 6])

/* ---------- วัสดุ PBR ---------- */
const phys = (o) => new THREE.MeshPhysicalMaterial(o)
const skinProps = { roughness: 0.55, sheen: 0.5, sheenRoughness: 0.5, sheenColor: '#ff9c88', clearcoat: 0.08, clearcoatRoughness: 0.6 }

export const MAT = {
  skin: phys({ color: '#efc0a2', ...skinProps }),
  head: phys({ color: '#ffffff', vertexColors: true, ...skinProps }),
  lid: phys({ color: '#ebb898', ...skinProps, side: THREE.DoubleSide }),
  skinDeep: phys({ color: '#e0a084', ...skinProps }),
  lip: phys({ color: '#d27c78', roughness: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.25 }),
  mouthLine: phys({ color: '#5e2626', roughness: 0.8 }),
  nostril: phys({ color: '#7a3d31', roughness: 0.9 }),
  hair: phys({ color: '#3b2418', roughness: 0.45, bumpMap: hairBump, bumpScale: 0.004, sheen: 1, sheenRoughness: 0.3,
    sheenColor: '#c08a5c', clearcoat: 0.2, clearcoatRoughness: 0.4, side: THREE.DoubleSide }),
  brow: phys({ color: '#3b2418', roughness: 0.7, sheen: 0.6, sheenColor: '#8a5a3a' }),
  eye: phys({ map: eyeTex, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.02 }),
  lash: phys({ color: '#1a100b', roughness: 0.7 }),
  shirt: phys({ color: '#5a9be8', roughness: 0.9, sheen: 1, sheenRoughness: 0.55, sheenColor: '#d6e8ff', bumpMap: knit, bumpScale: 0.0025 }),
  trim: phys({ color: '#ffffff', roughness: 0.85, sheen: 0.8, sheenColor: '#ffffff', bumpMap: knit, bumpScale: 0.002 }),
  print: phys({ color: '#ff7a96', roughness: 0.5, clearcoat: 0.3 }),
  shorts: phys({ color: '#f2b64a', roughness: 0.85, sheen: 0.8, sheenColor: '#fff0c8', bumpMap: twill, bumpScale: 0.002 }),
  sock: phys({ color: '#fafafa', roughness: 0.95, sheen: 1, sheenColor: '#ffffff', bumpMap: knit, bumpScale: 0.002 }),
  stripe: phys({ color: '#7c6cff', roughness: 0.85 }),
  shoe: phys({ color: '#e64e5e', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
  sole: phys({ color: '#f6f3ee', roughness: 0.6 }),
  pedestal: phys({ color: '#ffffff', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 }),
  rim: phys({ color: '#9d8cff', roughness: 0.3, clearcoat: 0.8 }),
  rimHint: phys({ color: '#ff9f43', emissive: '#ff7a00', emissiveIntensity: 0.6, roughness: 0.3 }),
  rimDone: phys({ color: '#4fd1a5', emissive: '#1fae7a', emissiveIntensity: 0.3, roughness: 0.3 }),
  platform: phys({ color: '#f7f5ff', roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
}

// เงาโปร่งแสงของชิ้นที่ยังไม่ได้วาง / ไฮไลต์คำใบ้
export const GHOST = new THREE.MeshStandardMaterial({ color: '#a89bff', emissive: '#6f5cff', emissiveIntensity: 0.35,
  transparent: true, opacity: 0.25, depthWrite: false, roughness: 0.4 })
export const HINT = new THREE.MeshStandardMaterial({ color: '#ffb35c', emissive: '#ff8a1f', emissiveIntensity: 0.8,
  transparent: true, opacity: 0.6, depthWrite: false })