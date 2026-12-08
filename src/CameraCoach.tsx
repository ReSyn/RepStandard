import { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, CheckCircle2, Clock3, LoaderCircle, Pause, Play, RotateCcw, ShieldCheck } from 'lucide-react'
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'

type Props = { exercise: string; target: number; sets?: number }
type Mode = 'curl' | 'push' | 'press' | 'row' | 'triceps' | 'lateral'
const modeFor = (name: string): Mode | null => {
  const n = name.toLowerCase()
  if (n.includes('single-arm') || n.includes('per side')) return null
  if (n.includes('push-up')) return 'push'
  if (n.includes('biceps curl') || n.includes('hammer curl')) return 'curl'
  if (n.includes('shoulder press')) return 'press'
  if (n.includes('row') || n.includes('face pull')) return 'row'
  if (n.includes('triceps')) return 'triceps'
  if (n.includes('lateral raise')) return 'lateral'
  return null
}
const angle = (a: any, b: any, c: any) => {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x)
  let degrees = Math.abs(radians * 180 / Math.PI)
  if (degrees > 180) degrees = 360 - degrees
  return degrees
}
const visible = (p: any) => !!p && (p.visibility ?? 1) > .35
const armAngleMetric = (landmarks: any[], allowOneSide = false) => {
  const sides = [[11,13,15],[12,14,16]]
  const usable = sides
    .filter(([s,e,w]) => visible(landmarks[s]) && visible(landmarks[e]) && visible(landmarks[w]))
    .map(([s,e,w]) => ({
      score: Math.min(landmarks[s].visibility ?? 1, landmarks[e].visibility ?? 1, landmarks[w].visibility ?? 1),
      value: angle(landmarks[s],landmarks[e],landmarks[w]),
    }))
    .sort((a,b) => b.score - a.score)
  if (!usable.length || (!allowOneSide && usable.length < 2)) return null
  // A side-view push-up often hides the far arm. Track the clearest elbow
  // instead of averaging it with an occluded or poorly estimated far arm.
  return allowOneSide ? usable[0].value : (usable[0].value + usable[1].value) / 2
}
const metricFor = (landmarks: any[], mode: Mode) => {
  if (mode === 'push') return armAngleMetric(landmarks, true)
  if (mode !== 'lateral') return armAngleMetric(landmarks)
  const values = [[11,15],[12,16]].filter(([s,w]) => visible(landmarks[s]) && visible(landmarks[w]))
    .map(([s,w]) => landmarks[s].y - landmarks[w].y)
  return values.length ? Math.max(...values) : null
}
const thresholds: Record<Mode, { low: number; high: number; direction: 'return' | 'lower' }> = {
  curl: { low: 65, high: 145, direction: 'return' },
  push: { low: 140, high: 155, direction: 'return' },
  press: { low: 95, high: 155, direction: 'return' },
  row: { low: 100, high: 155, direction: 'return' },
  triceps: { low: 100, high: 155, direction: 'return' },
  lateral: { low: .02, high: .13, direction: 'lower' },
}

export default function CameraCoach({ exercise, target, sets = 2 }: Props) {
  const mode = modeFor(exercise)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const frameRef = useRef<number>(0)
  const activeRef = useRef(false)
  const armedRef = useRef(false)
  const smoothedMetricRef = useRef<number | null>(null)
  const phaseRef = useRef<'seeking-start'|'ready'|'seeking-end'>('seeking-start')
  const candidateSinceRef = useRef<number | null>(null)
  const lastRepAtRef = useRef(0)
  const repsRef = useRef(0)
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<'idle'|'starting'|'tracking'|'error'>('idle')
  const [message, setMessage] = useState('Start the camera when you are ready.')
  const [detected, setDetected] = useState(false)
  const [debugAngle, setDebugAngle] = useState<number | null>(null)
  const [reps, setReps] = useState(0)
  const [setNumber, setSetNumber] = useState(1)
  const [rest, setRest] = useState(0)
  const [complete, setComplete] = useState(false)
  const [paused, setPaused] = useState(false)
  const targetRef = useRef(target)
  const restRef = useRef(rest)
  const pausedRef = useRef(paused)
  const completeRef = useRef(complete)
  targetRef.current = target
  restRef.current = rest
  pausedRef.current = paused
  completeRef.current = complete

  const stopCamera = () => {
    activeRef.current = false
    cancelAnimationFrame(frameRef.current)
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    landmarkerRef.current?.close()
    landmarkerRef.current = null
    setDetected(false)
    setStatus('idle')
  }
  useEffect(() => () => {
    activeRef.current = false
    cancelAnimationFrame(frameRef.current)
    streamRef.current?.getTracks().forEach(track => track.stop())
    landmarkerRef.current?.close()
  }, [])
  useEffect(() => {
    if (rest <= 0 || paused) return
    const timer = window.setInterval(() => setRest(value => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [rest > 0, paused])
  useEffect(() => {
    if (rest === 0 && status === 'tracking' && repsRef.current >= target && setNumber < sets) {
      repsRef.current = 0
      setReps(0)
      setSetNumber(value => value + 1)
      setRest(75)
      armedRef.current = false
    } else if (rest === 0 && status === 'tracking' && repsRef.current >= target && setNumber >= sets) {
      setComplete(true)
      stopCamera()
    }
  }, [rest, status, setNumber, sets, target, reps])

  const startCamera = async () => {
    if (!mode) return
    smoothedMetricRef.current = null
    phaseRef.current = 'seeking-start'
    candidateSinceRef.current = null
    lastRepAtRef.current = 0
    setDebugAngle(null)
    setOpen(true)
    setStatus('starting')
    setMessage('Requesting camera permission…')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } })
      streamRef.current = stream
      if (!videoRef.current) throw new Error('Camera preview could not be initialized.')
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setMessage('Loading the on-device pose model…')
      const vision = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm')
      const options = {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task' },
        runningMode: 'VIDEO' as const, numPoses: 1,
      }
      try {
        landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, { ...options, baseOptions: { ...options.baseOptions, delegate: 'GPU' } })
      } catch {
        landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, { ...options, baseOptions: { ...options.baseOptions, delegate: 'CPU' } })
      }
      activeRef.current = true
      setStatus('tracking')
      setMessage('Keep the working joints visible. The counter responds to the movement pattern.')
      const draw = () => {
        if (!activeRef.current || !videoRef.current || !canvasRef.current || !landmarkerRef.current) return
        const video = videoRef.current
        const canvas = canvasRef.current
        if (video.readyState >= 2) {
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth; canvas.height = video.videoHeight
          }
          const ctx = canvas.getContext('2d')
          const result = landmarkerRef.current.detectForVideo(video, performance.now())
          const landmarks = result.landmarks?.[0]
          if (ctx) {
            ctx.clearRect(0,0,canvas.width,canvas.height)
            if (landmarks?.length) {
              setDetected(true)
              const metric = metricFor(landmarks, mode)
              setDebugAngle(metric === null ? null : Math.round(metric))
              const t = thresholds[mode]
              const now = performance.now()
              const canCount = restRef.current === 0 && !pausedRef.current && !completeRef.current && repsRef.current < targetRef.current
              if (metric === null) {
                // Lost/occluded joints invalidate the current movement cycle.
                smoothedMetricRef.current = null
                phaseRef.current = 'seeking-start'
                candidateSinceRef.current = null
              } else if (canCount) {
                // Smooth frame-to-frame pose jitter before checking movement phases.
                const previous = smoothedMetricRef.current
                const smooth = previous === null ? metric : previous + 0.25 * (metric - previous)
                smoothedMetricRef.current = smooth
                const startReached = mode === 'lateral' ? smooth <= t.low : smooth <= t.low
                const endReached = mode === 'lateral' ? smooth >= t.high : smooth >= t.high
                const condition = phaseRef.current === 'seeking-start'
                  ? startReached
                  : phaseRef.current === 'ready' ? endReached : startReached
                if (condition) {
                  if (candidateSinceRef.current === null) candidateSinceRef.current = now
                  // A position must remain stable briefly; single-frame spikes are ignored.
                  if (now - candidateSinceRef.current >= 160) {
                    if (phaseRef.current === 'seeking-start') {
                      phaseRef.current = 'ready'
                      candidateSinceRef.current = null
                    } else if (phaseRef.current === 'ready' && endReached) {
                      if (now - lastRepAtRef.current >= 650) {
                        repsRef.current += 1
                        setReps(repsRef.current)
                        lastRepAtRef.current = now
                        phaseRef.current = 'seeking-start'
                      }
                      candidateSinceRef.current = null
                    } else if (phaseRef.current === 'seeking-end' && startReached) {
                      phaseRef.current = 'ready'
                      candidateSinceRef.current = null
                    }
                  }
                } else {
                  candidateSinceRef.current = null
                }
              }
              ctx.lineWidth = Math.max(2,canvas.width/420)
              ctx.strokeStyle = '#007aff'; ctx.fillStyle = '#7db7ff'
              // MediaPipe Pose has 33 landmarks. Draw the face outline,
              // shoulders, arms, torso, legs and feet (not just a few upper-body points).
              const links: [number,number][] = [
                [0,1],[1,2],[2,3],[3,7],[0,4],[4,5],[5,6],[6,8],[9,10],
                [11,12],[11,13],[13,15],[15,17],[15,19],[15,21],
                [12,14],[14,16],[16,18],[16,20],[16,22],
                [11,23],[12,24],[23,24],[23,25],[25,27],[27,29],[29,31],[27,31],
                [24,26],[26,28],[28,30],[30,32],[28,32]
              ]
              for (const [a,b] of links) {
                const p=landmarks[a], q=landmarks[b]
                if (visible(p) && visible(q)) { ctx.beginPath(); ctx.moveTo(p.x*canvas.width,p.y*canvas.height); ctx.lineTo(q.x*canvas.width,q.y*canvas.height); ctx.stroke() }
              }
              for (const p of landmarks) if (visible(p)) { ctx.beginPath(); ctx.arc(p.x*canvas.width,p.y*canvas.height,Math.max(3,canvas.width/180),0,Math.PI*2); ctx.fill() }
            } else setDetected(false)
          }
        }
        frameRef.current = requestAnimationFrame(draw)
      }
      frameRef.current = requestAnimationFrame(draw)
    } catch (error) {
      streamRef.current?.getTracks().forEach(track => track.stop())
      streamRef.current = null
      setStatus('error')
      setMessage(error instanceof Error ? error.message : 'Could not start camera tracking.')
    }
  }
  const close = () => { stopCamera(); setOpen(false); setRest(0) }
  const restart = () => { stopCamera(); setReps(0); repsRef.current=0; setSetNumber(1); setRest(0); setComplete(false); setPaused(false); armedRef.current=false; setStatus('idle'); setOpen(false) }
  const mmss = (seconds: number) => `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`

  if (!mode) return <div className="coach-unavailable"><ShieldCheck size={16}/><span>Camera rep counting isn't reliable for this movement yet. Use the exercise checklist to track it manually.</span></div>
  return <div className="camera-coach">
    {!open && !complete && <button className="coach-start" onClick={startCamera}><Camera size={15}/> Start camera set</button>}
    {complete && <div className="coach-complete"><CheckCircle2 size={18}/><strong>{sets} sets completed · {target} reps each</strong><button onClick={restart}><RotateCcw size={14}/> Repeat</button></div>}
    {open && <div className="coach-panel">
      <div className="coach-top"><div><strong>Live rep counter</strong><small>{exercise} · Set {setNumber} of {sets}</small></div><button onClick={close} aria-label="Close camera"><CameraOff size={16}/></button></div>
      <div className="coach-camera"><video ref={videoRef} playsInline muted/><canvas ref={canvasRef}/><span className="coach-detect">{status === 'starting' ? 'PREPARING' : detected ? 'BODY DETECTED' : 'MOVE INTO VIEW'}</span></div>
      <div className="coach-stats"><div><strong>{reps}/{target}</strong><span>REPS</span></div><div><strong>{Math.max(0,target-reps)}</strong><span>LEFT</span></div><div><strong>{setNumber}/{sets}</strong><span>SET</span></div></div>
      <div className="coach-progress"><i style={{width: `${Math.min(100,reps/target*100)}%`}}/></div>
      {rest > 0 && <div className="coach-rest"><Clock3 size={18}/><div><strong>Rest time</strong><span>Next set starts in {mmss(rest)}</span></div><button onClick={() => setRest(0)}>Skip</button></div>}
      {status === 'starting' && <p className="coach-message"><LoaderCircle className="spin" size={14}/>{message}</p>}
      {status === 'error' && <p className="coach-message">{message}</p>}
      {status === 'tracking' && <p className="coach-message">{detected ? (mode === 'push' ? (debugAngle === null ? 'Show at least one complete shoulder–elbow–wrist chain to the camera.' : `Elbow angle: ${debugAngle}°. Lower until below 140°, then press back up past 155°.`) : 'Camera tracking is active. Keep the movement smooth and visible.') : 'Step back until your upper body is visible.'}</p>}
      <div className="coach-actions">{status === 'tracking' && <button onClick={() => setPaused(v => !v)}>{paused ? <Play size={14}/> : <Pause size={14}/>} {paused ? 'Resume counting' : 'Pause'}</button>}<button onClick={restart}><RotateCcw size={14}/> Reset set</button></div>
      <p className="coach-privacy"><ShieldCheck size={13}/> Processed on this device. No video is recorded or uploaded by RepStandard.</p>
    </div>}
  </div>
}
