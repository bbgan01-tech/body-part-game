// anchor = จุดศูนย์กลางของชิ้นบนตัวละคร (หน่วยเมตร), tol = ระยะคลาดที่ยอมรับ
// pack = ระยะหดชิ้นคู่ (ซ้าย-ขวา) เข้าหากันตอนอยู่บนแท่น, tsize = ขนาดชิ้นตอนอยู่บนแท่น
export const PARTS = [
    { id: 'hair', word: 'hair', th: 'ผม', anchor: [0, 1.5, -0.01], tol: 0.12, pack: 0, tsize: 0.34 },
    { id: 'eyebrows', word: 'eyebrows', th: 'คิ้ว', anchor: [0, 1.45, 0.125], tol: 0.06, pack: 0.02, tsize: 0.11 },
    { id: 'eyes', word: 'eyes', th: 'ตา', anchor: [0, 1.412, 0.125], tol: 0.06, pack: 0.015, tsize: 0.12 },
    { id: 'ears', word: 'ears', th: 'หู', anchor: [0, 1.375, -0.01], tol: 0.08, pack: 0.1, tsize: 0.1 },
    { id: 'nose', word: 'nose', th: 'จมูก', anchor: [0, 1.376, 0.148], tol: 0.055, pack: 0, tsize: 0.06 },
    { id: 'mouth', word: 'mouth', th: 'ปาก', anchor: [0, 1.329, 0.13], tol: 0.055, pack: 0, tsize: 0.06 },
    { id: 'arms', word: 'arms', th: 'แขน', anchor: [0, 0.87, 0], tol: 0.13, pack: 0.12, tsize: 0.46 },
    { id: 'hands', word: 'hands', th: 'มือ', anchor: [0, 0.585, 0.025], tol: 0.11, pack: 0.2, tsize: 0.14 },
    { id: 'legs', word: 'legs', th: 'ขา', anchor: [0, 0.4, 0], tol: 0.14, pack: 0.02, tsize: 0.64 },
    { id: 'feet', word: 'feet', th: 'เท้า', anchor: [0, 0.05, 0.03], tol: 0.1, pack: 0.02, tsize: 0.26 },
]

export const BY_ID = Object.fromEntries(PARTS.map((p) => [p.id, p]))