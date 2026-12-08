import { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, CheckCircle2, Database, LoaderCircle, ShieldCheck, Trash2 } from 'lucide-react'
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'

type PoseFrame = number[]
type TrainingClip = { id: string; exercise: string; createdAt: number; frames: PoseFrame[] }
const EXERCISES = [
  'Incline push-ups', 'Single-arm shoulder press', 'Tube-band chest press',
  'Band lateral raise', 'Tube-band triceps pressdown', 'Dead bug',
  'Tube-band row', 'Tube-band biceps curl', 'Band face pull', 'Prone W raise',
  'Single-arm hammer curl', 'Side plank from knees', 'Bird dog',
  'Loop-band pull-aparts', 'Loop-band external rotation', 'Glute bridge',
]
const DB_NAME = 'repstandard-ai-training'
const STORE = 'pose-clips'
const openDatabase = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, 1)
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: 'id' })
  }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})
const getClipCount = async () => {
  const db = await openDatabase()
  return new Promise<number>((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).count()
    request.onsuccess = () => { db.close(); resolve(request.result) }
    request.onerror = () => { db.close(); reject(request.error) }
  })
}
const saveClip = async (clip: TrainingClip) => {
  const db = await openDatabase()
  return new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE, 'readwrite').objectStore(STORE).add(clip)
    request.onsuccess = () => { db.close(); resolve() }
    request.onerror = () => { db.close(); reject(request.error) }
  })
}
const deleteClips = async () => {
  const db = await openDatabase()
  return new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE, 'readwrite').objectStore(STORE).clear()
    request.onsuccess = () => { db.close(); resolve() }
    request.onerror = () => { db.close(); reject(request.error) }
  })
}
const extractPose = (landmarks: any[]): PoseFrame => landmarks.flatMap(point => [
  Number(point.x.toFixed(4)), Number(point.y.toFixed(4)),
  Number((point.z ?? 0).toFixed(4)), Number((point.visibility ?? 0).toFixed(3)),
])
const visible = (point: any) => point && (point.visibility ?? 1) > .35
const LINKS: [number, number][] = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]]

export default function AITrainingStudio() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number>(0)
  const activeRef = useRef(false)
  const collectingRef = useRef(false)
  const framesRef = useRef<PoseFrame[]>([])
  const lastFrameRef = useRef(0)
  const exerciseRef = useRef(EXERCISES[0])
  const [exercise, setExercise] = useState(EXERCISES[0])
  const [status, setStatus] = useState<'idle'|'starting'|'live'|'error'>('idle')
  const [message, setMessage] = useState('Start the camera to prepare a local training example.')
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [clips, setClips] = useState(0)
  const [saving, setSaving] = useState(false)

  exerciseRef.current = exercise
  useEffect(() => { getClipCount().then(setClips).catch(() => setMessage('Local dataset storage is unavailable in this browser.')) }, [])

  const stopCamera = () => {
    activeRef.current = false
    collectingRef.current = false
    setRecording(false)
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    landmarkerRef.current?.close()
    landmarkerRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setStatus('idle')
  }
  useEffect(() => () => {
    activeRef.current = false
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach(track => track.stop())
    landmarkerRef.current?.close()
  }, [])

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error')
      setMessage('Camera access requires HTTPS and a supported browser.')
      return
    }
    setStatus('starting')
    setMessage('Requesting camera permission…')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      streamRef.current = stream
      if (!videoRef.current) throw new Error('Camera preview is unavailable.')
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
      setStatus('live')
      setMessage('Camera ready. Select an exercise, then capture a short movement example.')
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
          const points = result.landmarks?.[0]
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height)
            if (points?.length) {
              ctx.strokeStyle = '#c5f36b'; ctx.fillStyle = '#f0ffce'
              ctx.lineWidth = Math.max(2, canvas.width / 420)
              for (const [a,b] of LINKS) {
                const p = points[a], q = points[b]
                if (visible(p) && visible(q)) {
                  ctx.beginPath(); ctx.moveTo(p.x * canvas.width, p.y * canvas.height)
                  ctx.lineTo(q.x * canvas.width, q.y * canvas.height); ctx.stroke()
                }
              }
              for (const point of points) if (visible(point)) {
                ctx.beginPath(); ctx.arc(point.x * canvas.width, point.y * canvas.height, Math.max(3, canvas.width / 180), 0, Math.PI * 2); ctx.fill()
              }
              if (collectingRef.current && performance.now() - lastFrameRef.current >= 66) {
                framesRef.current.push(extractPose(points))
                lastFrameRef.current = performance.now()
                setSeconds(Math.min(4, framesRef.current.length / 15))
                if (framesRef.current.length >= 60) {
                  collectingRef.current = false
                  setRecording(false)
                  setSaving(true)
                  const clip: TrainingClip = {
                    id: crypto.randomUUID(), exercise: exerciseRef.current,
                    createdAt: Date.now(), frames: framesRef.current,
                  }
                  framesRef.current = []
                  saveClip(clip).then(() => {
                    setClips(value => value + 1)
                    setMessage('Example saved locally. You can capture another variation or choose a different exercise.')
                  }).catch(() => setMessage('Could not save this example. Check that your browser allows local site storage.'))
                    .finally(() => setSaving(false))
                }
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(draw)
      }
      rafRef.current = requestAnimationFrame(draw)
    } catch (error) {
      streamRef.current?.getTracks().forEach(track => track.stop())
      streamRef.current = null
      setStatus('error')
      setMessage(error instanceof Error ? error.message : 'Could not start the camera.')
    }
  }

  const capture = () => {
    if (status !== 'live' || recording || saving) return
    framesRef.current = []
    lastFrameRef.current = 0
    collectingRef.current = true
    setSeconds(0)
    setRecording(true)
    setMessage('Capture started. Perform a few comfortable, controlled repetitions in view.')
  }
  const clearDataset = async () => {
    if (!window.confirm('Delete all locally saved AI training examples on this device?')) return
    try { await deleteClips(); setClips(0); setMessage('Local training examples deleted.') }
    catch { setMessage('Could not clear local training storage.') }
  }

  return <section className="ai-studio">
    <div className="ai-studio-head">
      <div><span className="eyebrow">STAGE 2 · AI TRAINING STUDIO</span><h2>Teach RepStandard movement patterns.</h2><p>Capture labelled pose sequences to build an exercise-recognition dataset. This records body landmarks, not video.</p></div>
      <span className={`ai-studio-status ${status}`}>{status === 'live' ? 'CAMERA READY' : status === 'starting' ? 'STARTING' : status === 'error' ? 'ERROR' : 'OFFLINE'}</span>
    </div>
    <div className="ai-studio-controls">
      <label htmlFor="ai-exercise">Exercise being demonstrated</label>
      <select id="ai-exercise" value={exercise} disabled={status === 'live' || recording} onChange={event => setExercise(event.target.value)}>
        {EXERCISES.map(item => <option key={item}>{item}</option>)}
      </select>
    </div>
    <div className="ai-studio-camera">
      <video ref={videoRef} playsInline muted/>
      <canvas ref={canvasRef}/>
      {status !== 'live' && <div className="ai-studio-placeholder"><Camera size={28}/><strong>{status === 'error' ? 'Camera unavailable' : status === 'starting' ? 'Preparing camera' : 'Camera preview'}</strong><span>{message}</span></div>}
      {status === 'live' && <span className="ai-studio-chip"><i/> {recording ? 'CAPTURING POSE DATA' : 'BODY LANDMARK TRACKING'}</span>}
    </div>
    <div className="ai-studio-actions">
      {status === 'live' ? <button className="primary-button" onClick={stopCamera}><CameraOff size={16}/> Stop camera</button> : <button className="primary-button" onClick={startCamera} disabled={status === 'starting'}>{status === 'starting' ? <LoaderCircle className="spin" size={16}/> : <Camera size={16}/>} {status === 'starting' ? 'Starting…' : 'Start training camera'}</button>}
      <button className="ai-capture-button" onClick={capture} disabled={status !== 'live' || recording || saving}><Database size={15}/> {saving ? 'Saving locally…' : recording ? 'Capturing…' : 'Capture 4-second example'}</button>
    </div>
    <div className="ai-capture-progress"><div><strong>{recording ? seconds.toFixed(1) + ' / 4.0 sec' : '4-second movement sample'}</strong><span>{recording ? 'Keep moving naturally inside the camera frame.' : 'Each example contains up to 60 pose frames.'}</span></div><div className="ai-progress-track"><i style={{width: `${Math.min(100, seconds / 4 * 100)}%`}}/></div></div>
    <div className="ai-dataset-row">
      <div><Database size={19}/><span><strong>{clips}</strong><small>Saved examples on this device</small></span></div>
      <button onClick={clearDataset} disabled={clips === 0 || recording || saving}><Trash2 size={14}/> Clear local dataset</button>
    </div>
    <p className="ai-studio-message">{message}</p>
    <p className="ai-studio-privacy"><ShieldCheck size={14}/> Privacy: camera frames are processed in memory. Only pose coordinates and the selected exercise label are stored in this browser's IndexedDB. No video is saved or uploaded.</p>
    <div className="ai-studio-next"><CheckCircle2 size={17}/><span><strong>What this stage does:</strong> collects labelled movement sequences. It does not train a classifier or enable verified automatic rep counting yet; that comes after enough varied examples are collected and tested.</span></div>
  </section>
}
