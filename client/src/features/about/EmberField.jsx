import { useEffect, useRef } from 'react'
import { EMBER } from './ui.js'

// Drifting embers on a canvas. Density scales with area, the loop only runs
// while the canvas is on screen, and nothing draws under reduced motion.
export default function EmberField({ density = 1, className = '' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = canvas.getContext('2d')
    let width = 0
    let height = 0
    let embers = []
    let frame = 0
    let visible = false

    const spawn = (anywhere) => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : height + 10,
      r: 0.6 + Math.random() * 2.2,
      vy: 0.25 + Math.random() * 0.9,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.004 + Math.random() * 0.012,
      life: 0.4 + Math.random() * 0.6,
    })

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(90, Math.round((width * height) / 16000 * density))
      embers = Array.from({ length: count }, () => spawn(true))
    }

    const tick = () => {
      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'lighter'
      for (const e of embers) {
        e.y -= e.vy
        e.sway += e.swaySpeed
        e.x += Math.sin(e.sway) * 0.35
        const fade = Math.max(0, Math.min(1, e.y / height)) * e.life
        const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 4)
        glow.addColorStop(0, EMBER)
        glow.addColorStop(1, 'transparent')
        ctx.globalAlpha = fade * (0.6 + Math.sin(e.sway * 3) * 0.4)
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.r * 4, 0, Math.PI * 2)
        ctx.fill()
        if (e.y < -10) Object.assign(e, spawn(false))
      }
      ctx.globalAlpha = 1
      frame = visible ? requestAnimationFrame(tick) : 0
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !frame) frame = requestAnimationFrame(tick)
    })
    visibilityObserver.observe(canvas)

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
    }
  }, [density])

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />
}
