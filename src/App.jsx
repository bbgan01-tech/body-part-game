import { Canvas } from '@react-three/fiber'
import Scene from './three/Scene.jsx'
import Hud from './ui/Hud.jsx'

export default function App() {
  return (
    <div className="app">
      <Canvas shadows dpr={[1, 2]} camera={{ fov: 32, near: 0.05, far: 50, position: [0, 1, 4] }}>
        <Scene />
      </Canvas>
      <Hud />
    </div>
  )
}