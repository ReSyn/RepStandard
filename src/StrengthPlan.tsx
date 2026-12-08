import { useState } from 'react'
import { Check, Clock3, Dumbbell, ShieldCheck } from 'lucide-react'

type Exercise = { name: string; dose: string; cue: string; easier: string; section: string }
type Session = { id: string; title: string; focus: string; duration: string; exercises: Exercise[] }

const sessions: Session[] = [
  {
    id: 'A', title: 'Session A', focus: 'Push strength + core stability', duration: 'About 15–20 min',
    exercises: [
      { name: 'Incline push-ups', dose: '6–10 controlled reps', cue: 'Use a sturdy counter or wall. Keep your body in one line and lower only as far as feels comfortable.', easier: 'Make the incline higher or use wall push-ups.', section: 'Upper body' },
      { name: 'Wall slides', dose: '8–10 slow reps', cue: 'Keep your back comfortable against the wall. Slide your arms upward only through a pain-free range.', easier: 'Move through a smaller range.', section: 'Upper body' },
      { name: 'Dead bug', dose: '6 reps per side', cue: 'Move slowly and keep your lower back comfortably steady. Breathe normally.', easier: 'Move one arm or one leg at a time.', section: 'Core & abs' },
      { name: 'Forearm plank', dose: '10–20 seconds', cue: 'Keep your body in a comfortable straight line, breathe normally and stop while you can still hold good form. Do not test your maximum time.', easier: 'Keep your knees on the floor or use an elevated surface.', section: 'Core & abs' },
      { name: 'Bodyweight squats', dose: '8–10 controlled reps', cue: 'Sit your hips back, keep your feet planted and use a comfortable depth.', easier: 'Use a shallower range or sit-to-stand from a stable chair.', section: 'Whole body' },
    ],
  },
  {
    id: 'B', title: 'Session B', focus: 'Shoulder control + whole-body stability', duration: 'About 15–20 min',
    exercises: [
      { name: 'Incline push-ups', dose: '6–10 controlled reps', cue: 'Keep wrists comfortable and elbows at a natural angle. Stop before your form breaks down.', easier: 'Use a higher surface or wall push-ups.', section: 'Upper body' },
      { name: 'Prone W raises', dose: '8–10 slow reps', cue: 'Lie face down, make a W with your arms and gently lift your hands. Keep the movement small; do not strain your neck.', easier: 'Practise squeezing your shoulder blades together without lifting.', section: 'Upper body' },
      { name: 'Bird dog', dose: '6 reps per side', cue: 'From hands and knees, reach opposite arm and leg. Keep hips level and move slowly.', easier: 'Reach one arm or one leg at a time.', section: 'Core & abs' },
      { name: 'Side plank from knees', dose: '10–15 seconds per side', cue: 'Support yourself on one forearm and bent knees. Keep your hips lifted comfortably, breathe and stop before your form fades.', easier: 'Keep the hold shorter or practise the position without lifting your hips.', section: 'Core & abs' },
      { name: 'Glute bridges', dose: '8–12 controlled reps', cue: 'Lie on your back with knees bent. Lift hips gently, pause, then lower with control.', easier: 'Use a smaller lift.', section: 'Whole body' },
    ],
  },
]

export default function StrengthPlan({ onComplete }: { onComplete: () => void }) {
  const [active, setActive] = useState('A')
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [logged, setLogged] = useState<Record<string, boolean>>({})
  const session = sessions.find(item => item.id === active) ?? sessions[0]
  const doneCount = session.exercises.filter((_, i) => checked[session.id + i]).length

  const finish = () => {
    if (doneCount !== session.exercises.length || logged[session.id]) return
    let history: { id: string; date: string }[] = []
    try { history = JSON.parse(localStorage.getItem('repstandard-sessions-v1') || '[]') } catch { history = [] }
    history.push({ id: session.id, date: new Date().toISOString() })
    localStorage.setItem('repstandard-sessions-v1', JSON.stringify(history))
    setLogged(v => ({ ...v, [session.id]: true }))
    onComplete()
  }

  return <div className="strength-plan">
    <div className="plan-note"><ShieldCheck size={18}/><div><strong>Strength first. No max tests.</strong><p>Start gently, use controlled movements and finish each set feeling like you could still do a few more good reps.</p></div></div>
    <div className="session-switch" role="tablist" aria-label="Choose strength session">
      {sessions.map(item => <button key={item.id} role="tab" aria-selected={active === item.id} className={active === item.id ? 'selected' : ''} onClick={() => setActive(item.id)}>{item.title}<small>{item.focus}</small></button>)}
    </div>
    <div className="session-card">
      <div className="session-title-row"><div><span className="eyebrow">BODYWEIGHT · SESSION {session.id}</span><h2>{session.focus}</h2></div><span className="session-duration"><Clock3 size={14}/>{session.duration}</span></div>
      <div className="session-guidance"><strong>How to do the session</strong><span>Complete 1–2 comfortable rounds. Rest about 60–90 seconds between exercises, and longer if you need it. These are guides, not targets to force. The core section trains your abdominal and side-core muscles for strength and stability.</span></div>
      <div className="exercise-list">
        {session.exercises.map((exercise, i) => {
          const key = session.id + i
          const showSection = i === 0 || session.exercises[i - 1].section !== exercise.section
          return <div className="exercise-group" key={key}>{showSection && <h3 className="exercise-group-title">{exercise.section}</h3>}<label className={checked[key] ? 'exercise-row exercise-done' : 'exercise-row'} key={key}>
            <input type="checkbox" checked={!!checked[key]} onChange={e => setChecked(v => ({ ...v, [key]: e.target.checked }))}/>
            <span className="exercise-check"><Check size={14}/></span>
            <span className="exercise-info"><strong>{exercise.name}</strong><b>{exercise.dose}</b><small>{exercise.cue}</small><small className="easier-option">Easier option: {exercise.easier}</small></span>
          </label></div>
        })}
      </div>
      <div className="session-footer"><span>{doneCount} of {session.exercises.length} movements checked</span><button className="primary-button" disabled={doneCount !== session.exercises.length || !!logged[session.id]} onClick={finish}>{logged[session.id] ? 'Session logged' : 'Finish & log session'}</button></div>
    </div>
    <div className="training-rules"><div><Dumbbell size={17}/><span><strong>Two days a week</strong>Choose non-consecutive days that do not clash with sport.</span></div><div><Clock3 size={17}/><span><strong>Recovery matters</strong>Keep sport days and rest days flexible. Do not double up to catch up.</span></div><div><ShieldCheck size={17}/><span><strong>Stop for pain</strong>Sharp pain, dizziness or feeling unwell means stop and tell a trusted adult.</span></div></div>
    <p className="plan-disclaimer">This is a beginner-friendly starting plan, not a medical assessment. Ask a qualified coach or healthcare professional to check unfamiliar movements if you are unsure. You can skip or swap any exercise.</p>
  </div>
}
