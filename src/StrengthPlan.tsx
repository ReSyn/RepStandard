import { useState } from 'react'
import { Check, Clock3, Dumbbell, ShieldCheck } from 'lucide-react'
import CameraCoach from './CameraCoach'

type Exercise = { name: string; dose: string; cue: string; easier: string; section: string; equipment: string }
type Session = { id: string; day: string; title: string; focus: string; duration: string; level: string; exercises: Exercise[] }

const sessions: Session[] = [
  {
    id: 'A', day: 'Tuesday', title: 'Strength A', focus: 'Push · shoulders · triceps · core', duration: 'About 25–30 min', level: 'Main strength session',
    exercises: [
      { name: 'Incline push-ups', dose: '2 sets × 8–12 reps', cue: 'Use a sturdy, non-slip counter or wall. Keep your body in one line and lower only as far as feels comfortable.', easier: 'Use a higher surface or wall push-ups.', section: 'Push & shoulders', equipment: 'Bodyweight' },
      { name: 'Single-arm shoulder press', dose: '2 sets × 8–10 reps per side', cue: 'Use the 3 kg dumbbell only if you can press smoothly without leaning, arching or discomfort. Keep the movement controlled.', easier: 'Use no weight and practise the movement slowly.', section: 'Push & shoulders', equipment: '3 kg dumbbell' },
      { name: 'Tube-band chest press', dose: '2 sets × 10–12 reps', cue: 'Only use a purpose-made, securely fitted anchor at chest height. Check the band and anchor before each set; never improvise an anchor.', easier: 'Do another set of incline push-ups instead.', section: 'Push & shoulders', equipment: 'Tube band with handles' },
      { name: 'Band lateral raise', dose: '2 sets × 10–12 reps', cue: 'Stand securely on the middle of the tube band and raise only to a comfortable height. Keep shoulders relaxed and avoid swinging.', easier: 'Use no resistance and make a smaller controlled raise.', section: 'Push & shoulders', equipment: 'Tube band with handles' },
      { name: 'Tube-band triceps pressdown', dose: '2 sets × 10–12 reps', cue: 'Use only a secure high anchor designed for resistance bands. Keep elbows close to your sides and move without swinging.', easier: 'Use a lighter band or skip this movement until a safe anchor is available.', section: 'Arms', equipment: 'Tube band with handles + secure high anchor' },
      { name: 'Dead bug', dose: '2 sets × 8–10 reps per side', cue: 'Move slowly and keep your lower back comfortably steady. Breathe normally.', easier: 'Move one arm or one leg at a time.', section: 'Core stability', equipment: 'Bodyweight' },
    ],
  },
  {
    id: 'B', day: 'Friday', title: 'Strength B', focus: 'Back · biceps · rear shoulders · core', duration: 'About 25–30 min', level: 'Main strength session',
    exercises: [
      { name: 'Tube-band row', dose: '2 sets × 12–15 reps', cue: 'Keep your torso steady, draw elbows back and pause gently. If the band needs an anchor, use only a secure purpose-made anchor.', easier: 'Use a lighter band or reduce the range.', section: 'Back & shoulders', equipment: 'Tube band with handles' },
      { name: 'Tube-band biceps curl', dose: '2 sets × 12–15 reps', cue: 'Stand on the middle of the band, keep elbows near your sides and avoid rocking your body.', easier: 'Use a lighter band or shorten the range.', section: 'Arms', equipment: 'Tube band with handles' },
      { name: 'Band face pull', dose: '2 sets × 10–12 reps', cue: 'Use a secure anchor around face height. Pull gently toward your upper chest/face with elbows out, without shrugging or leaning back.', easier: 'Do prone W raises without a band.', section: 'Back & shoulders', equipment: 'Tube band + secure anchor' },
      { name: 'Prone W raise', dose: '2 sets × 10–12 reps', cue: 'Lie face down, make a W with your arms and gently lift your hands. Keep the movement small; do not strain your neck.', easier: 'Practise squeezing your shoulder blades together without lifting.', section: 'Back & shoulders', equipment: 'Bodyweight' },
      { name: 'Single-arm hammer curl', dose: '2 sets × 10–12 reps per side', cue: 'Hold the 3 kg dumbbell with a neutral grip. Keep your elbow near your side and lower slowly; stop if you need to swing.', easier: 'Use the tube band with lighter resistance.', section: 'Arms', equipment: '3 kg dumbbell' },
      { name: 'Side plank from knees', dose: '2 sets × 15–20 seconds per side', cue: 'Support yourself on one forearm and bent knees. Keep your hips lifted comfortably, breathe and stop before your form fades.', easier: 'Use a shorter hold.', section: 'Core stability', equipment: 'Bodyweight' },
      { name: 'Bird dog', dose: '2 sets × 8–10 reps per side', cue: 'From hands and knees, reach opposite arm and leg. Keep hips level and move slowly.', easier: 'Reach one arm or one leg at a time.', section: 'Core stability', equipment: 'Bodyweight' },
    ],
  },
  {
    id: 'C', day: 'Sunday', title: 'Strength C', focus: 'Full-body technique · shoulder control · core', duration: 'About 20–25 min', level: 'Lighter technique session',
    exercises: [
      { name: 'Loop-band pull-aparts', dose: '2 sets × 12–15 reps', cue: 'Hold the loop with both hands and gently pull it apart at chest height. Keep shoulders down and avoid forcing the range.', easier: 'Use a lighter loop or a smaller range.', section: 'Shoulder control', equipment: 'Small loop band' },
      { name: 'Loop-band external rotation', dose: '2 sets × 10–12 reps per side', cue: 'Keep your elbow tucked against your side and rotate your forearm outward slowly. Use very light resistance and no pain.', easier: 'Practise the motion without a band.', section: 'Shoulder control', equipment: 'Small loop band' },
      { name: 'Glute bridge', dose: '2 sets × 12–15 reps', cue: 'Lie on your back with knees bent. Lift hips gently, pause, then lower with control.', easier: 'Use a smaller lift.', section: 'Full body', equipment: 'Bodyweight' },
      { name: 'Incline push-ups', dose: '2 sets × 8–10 reps', cue: 'Use a stable elevated surface. Keep your body aligned and stop before your form changes.', easier: 'Use wall push-ups.', section: 'Full body', equipment: 'Bodyweight' },
      { name: 'Dead bug', dose: '2 sets × 8–10 reps per side', cue: 'Move slowly, breathe normally and keep your trunk steady.', easier: 'Move one limb at a time.', section: 'Core stability', equipment: 'Bodyweight' },
      { name: 'Bird dog', dose: '2 sets × 8–10 reps per side', cue: 'Reach opposite arm and leg without rotating your hips. Move slowly.', easier: 'Reach one arm or one leg at a time.', section: 'Core stability', equipment: 'Bodyweight' },
    ],
  },
]

export default function StrengthPlan({ onComplete }: { onComplete: () => void }) {
  const [active, setActive] = useState('A')
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [logged, setLogged] = useState<Record<string, boolean>>({})
  const session = sessions.find(item => item.id === active) ?? sessions[0]
  const doneCount = session.exercises.filter((_, i) => checked[session.id + i]).length
  const today = new Date().toLocaleDateString('en-CA')
  const logKey = session.id + '-' + today

  const finish = () => {
    if (doneCount !== session.exercises.length || logged[logKey]) return
    let history: { id: string; date: string }[] = []
    try { history = JSON.parse(localStorage.getItem('repstandard-sessions-v1') || '[]') } catch { history = [] }
    history.push({ id: session.id, date: new Date().toISOString() })
    localStorage.setItem('repstandard-sessions-v1', JSON.stringify(history))
    setLogged(v => ({ ...v, [logKey]: true }))
    onComplete()
  }

  return <div className="strength-plan">
    <div className="plan-note"><ShieldCheck size={18}/><div><strong>Strength first. No max tests.</strong><p>Use controlled movements, finish each set with a few comfortable repetitions left, and adjust the session if sport or soreness has affected your recovery.</p></div></div>
    <div className="session-switch" role="tablist" aria-label="Choose strength session">
      {sessions.map(item => <button key={item.id} role="tab" aria-selected={active === item.id} className={active === item.id ? 'selected' : ''} onClick={() => setActive(item.id)}>{item.title}<small>{item.day} · {item.focus}</small></button>)}
    </div>
    <div className="session-card">
      <div className="session-title-row"><div><span className="eyebrow">{session.day.toUpperCase()} · SESSION {session.id}</span><h2>{session.focus}</h2></div><span className="session-duration"><Clock3 size={14}/>{session.duration}</span></div>
      <div className="session-guidance"><strong>{session.level}</strong><span>Warm up for 5–10 minutes. Start with 2 sets as written. The camera coach counts only movements it can estimate from visible joint angles; other exercises stay manual. After a counted set, it starts a 75-second rest countdown. Do not train to failure or force the listed reps. If your technique changes, stop the set. On Sunday, keep the effort lighter.</span></div>
      <div className="exercise-list">
        {session.exercises.map((exercise, i) => {
          const key = session.id + i
          const showSection = i === 0 || session.exercises[i - 1].section !== exercise.section
          return <div className="exercise-group" key={key}>{showSection && <h3 className="exercise-group-title">{exercise.section}</h3>}<div className={checked[key] ? 'exercise-row exercise-done' : 'exercise-row'}>
            <input type="checkbox" aria-label={`Mark ${exercise.name} complete`} checked={!!checked[key]} onChange={e => setChecked(v => ({ ...v, [key]: e.target.checked }))}/>
            <span className="exercise-check"><Check size={14}/></span>
            <div className="exercise-info"><strong>{exercise.name}</strong><b>{exercise.dose}</b><small>Equipment: {exercise.equipment}</small><small>{exercise.cue}</small><small className="easier-option">Easier option: {exercise.easier}</small><CameraCoach exercise={exercise.name} target={Number(exercise.dose.match(/×\s*(?:\d+–)?(\d+)\s*reps/)?.[1] ?? 10)} sets={2}/></div>
          </div></div>
        })}
      </div>
      <div className="session-footer"><span>{doneCount} of {session.exercises.length} movements checked</span><button className="primary-button" disabled={doneCount !== session.exercises.length || !!logged[logKey]} onClick={finish}>{logged[logKey] ? 'Session logged today' : 'Finish & log session'}</button></div>
    </div>
    <div className="training-rules">
      <div><Dumbbell size={17}/><span><strong>Equipment</strong>One 3 kg dumbbell, tube bands with handles, small loop bands and bodyweight.</span></div>
      <div><Clock3 size={17}/><span><strong>Weekly rhythm</strong>Monday sport · Tuesday Strength A · Wednesday sport · Thursday recovery · Friday Strength B · Saturday sport · Sunday lighter Strength C.</span></div>
      <div><ShieldCheck size={17}/><span><strong>Band safety</strong>Inspect bands before use. Only use purpose-made, secure anchors; never attach a band to an improvised or unstable object.</span></div>
      <div><ShieldCheck size={17}/><span><strong>Recovery & safety</strong>Keep a few comfortable reps in reserve. If you're unusually sore or tired after sport, reduce the session or rest. Stop for pain, dizziness or feeling unwell and tell a trusted adult.</span></div>
    </div>
    <p className="plan-disclaimer">This is a general starting programme, not an individual medical assessment. Ask a qualified coach or knowledgeable adult to check your technique and help choose safe band resistance and anchors. Do not increase resistance and repetitions at the same time.</p>
  </div>
}
