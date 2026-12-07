import { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, CheckCircle2, CircleAlert, LoaderCircle, ShieldCheck } from 'lucide-react'
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'

const CONNECTIONS: [number, number][] = [
  [11,12],[11,13],[13,15],[12,14],[14,16],
  [11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],
  [15,17],[15,19],[15,21],[16,18],[16,20],[16,22],
  [27,29],[29,31],[28,30],[30,32]
]

export default function CameraTest() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const frameRef = useRef<number>(0)
  const activeRef = useRef(false)
  const [status, setStatus] = useState<'idle'|'starting'|'tracking'|'error'>('idle')
  const [message, setMessage] = useState('Camera is off. Start the test when you are ready.')
  const [detected, setDetected] = useState(false)

  const stop = () => {
    activeRef.current = false
    cancelAnimationFrame(frameRef.current)
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx && canvasRef.current) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
    setDetected(false)
    setStatus('idle')
    setMessage('Camera is off. Start the test when you are ready.')
  }

  useEffect(() => () => {
    activeRef.current = false
    cancelAnimationFrame(frameRef.current)
    streamRef.current?.getTracks().forEach(track => track.stop())
    landmarkerRef.current?.close()
  }, [])

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error')
      setMessage('Camera access needs a secure connection (HTTPS) and a supported browser.')
      return
    }
    setStatus('starting')
    setMessage('Requesting camera permission…')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }
      })
      streamRef.current = stream
      if (!videoRef.current) throw new Error('Video preview could not be initialized.')
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setMessage('Loading the on-device pose model…')
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      )
      const modelOptions = {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'
        },
        runningMode: 'VIDEO' as const,
        numPoses: 1
      }
      try {
        landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
          ...modelOptions,
          baseOptions: { ...modelOptions.baseOptions, delegate: 'GPU' }
        })
      } catch {
        landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
          ...modelOptions,
          baseOptions: { ...modelOptions.baseOptions, delegate: 'CPU' }
        })
      }
      activeRef.current = true
      setStatus('tracking')
      setMessage('Tracking is active. Move into view and check the landmark overlay.')
      const drawFrame = () => {
        if (!activeRef.current || !videoRef.current || !canvasRef.current || !landmarkerRef.current) return
        const video = videoRef.current
        const canvas = canvasRef.current
        if (video.readyState >= 2) {
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth
            canvas.height = video.videoHeight
          }
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height)
            const result = landmarkerRef.current.detectForVideo(video, performance.now())
            const landmarks = result.landmarks?.[0]
            if (landmarks?.length) {
              setDetected(true)
              ctx.lineWidth = Math.max(2, canvas.width / 420)
              ctx.strokeStyle = '#c5f36b'
              ctx.fillStyle = '#f0ffce'
              for (const [a,b] of CONNECTIONS) {
                const p1 = landmarks[a], p2 = landmarks[b]
                if (p1 && p2 && (p1.visibility ?? 1) > .35 && (p2.visibility ?? 1) > .35) {
                  ctx.beginPath()
                  ctx.moveTo(p1.x * canvas.width, p1.y * canvas.height)
                  ctx.lineTo(p2.x * canvas.width, p2.y * canvas.height)
                  ctx.stroke()
                }
              }
              for (const point of landmarks) {
                if ((point.visibility ?? 1) < .35) continue
                ctx.beginPath()
                ctx.arc(point.x * canvas.width, point.y * canvas.height, Math.max(3, canvas.width / 180), 0, Math.PI * 2)
                ctx.fill()
              }
            } else {
              setDetected(false)
            }
          }
        }
        frameRef.current = requestAnimationFrame(drawFrame)
      }
      frameRef.current = requestAnimationFrame(drawFrame)
    } catch (error) {
      streamRef.current?.getTracks().forEach(track => track.stop())
      streamRef.current = null
      setStatus('error')
      const reason = error instanceof Error ? error.message : 'Unknown camera error.'
      setMessage(reason.includes('Permission') || reason.includes('denied')
        ? 'Camera permission was blocked. Allow camera access in your browser settings, then try again.'
        : `Could not start pose tracking: ${reason}`)
    }
  }

  return <div className="camera-test">
    <div className="camera-heading"><div><span className="eyebrow">STAGE 2 · CAMERA CHECK</span><h2>See your movement.</h2><p>Stand far enough back for your full body to fit in frame. Good lighting helps tracking.</p></div><span className={`camera-status ${status}`}>{status === 'tracking' ? 'LIVE' : status === 'starting' ? 'STARTING' : status === 'error' ? 'CHECK NEEDED' : 'OFF'}</span></div>
    <div className="camera-frame">
      <video ref={videoRef} className="camera-video" playsInline muted/>
      <canvas ref={canvasRef} className="camera-overlay"/>
      {status !== 'tracking' && <div className="camera-placeholder"><div className="camera-placeholder-icon">{status === 'starting' ? <LoaderCircle className="spin" size={28}/> : status === 'error' ? <CircleAlert size={28}/> : <Camera size={28}/>}</div><strong>{status === 'error' ? 'Camera test could not start' : status === 'starting' ? 'Preparing camera' : 'Your camera preview will appear here'}</strong><span>{message}</span></div>}
      {status === 'tracking' && <div className="tracking-chip"><span/> {detected ? 'BODY DETECTED' : 'LOOKING FOR BODY'}</div>}
    </div>
    <div className="camera-controls">
      {status === 'tracking' ? <button className="primary-button camera-button stop-button" onClick={stop}><CameraOff size={16}/> Stop camera</button> : <button className="primary-button camera-button" onClick={start} disabled={status === 'starting'}>{status === 'starting' ? <LoaderCircle className="spin" size={16}/> : <Camera size={16}/>} {status === 'starting' ? 'Starting…' : 'Start camera test'}</button>}
      <div className="camera-message"><ShieldCheck size={16}/><span>{status === 'tracking' ? 'Video is processed in this browser and is not recorded or uploaded by RepStandard.' : message}</span></div>
    </div>
    <div className="camera-checklist"><div className="checklist-title">WHAT TO CHECK</div><div><CheckCircle2 size={16}/> Your full body is visible</div><div><CheckCircle2 size={16}/> The green skeleton follows your movement</div><div><CheckCircle2 size={16}/> Your shoulders, hips, knees and ankles are detected</div></div>
    <p className="camera-disclaimer">This is a tracking test, not a workout or a fitness assessment. Rep counting is not enabled yet. Stop if the camera feels uncomfortable to use.</p>
  </div>
}
