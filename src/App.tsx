import { useEffect, useMemo, useState } from 'react'
import CameraTest from './CameraTest'
import AITrainingStudio from './AITrainingStudio'
import StrengthPlan from './StrengthPlan'
import { Activity, ArrowRight, Award, CalendarDays, Check, ChevronRight, Dumbbell, Gauge, House, Menu, Settings2, ShieldCheck, Target, Trophy, UserRound, X } from 'lucide-react'

type Goal = 'General fitness' | 'Build strength' | 'Improve endurance' | 'Build consistency' | 'Improve technique'
type Page = 'Overview' | 'Workouts' | 'Progress' | 'Profile'
type Profile = { goal: Goal | null; name: string; onboardingComplete: boolean }

const goals: { title: Goal; detail: string; icon: typeof Activity }[] = [
  { title: 'General fitness', detail: 'A balanced mix of movement, strength and recovery.', icon: Activity },
  { title: 'Build strength', detail: 'Build control and strength through bodyweight training.', icon: Dumbbell },
  { title: 'Improve endurance', detail: 'Gradually build comfortable exercise capacity.', icon: Gauge },
  { title: 'Build consistency', detail: 'Create a flexible routine that fits real life.', icon: CalendarDays },
  { title: 'Improve technique', detail: 'Focus on controlled movement and useful form cues.', icon: Target },
]
const defaultProfile: Profile = { goal: 'Build strength', name: 'Athlete', onboardingComplete: true }

function readProfile(): Profile {
  try {
    const saved = localStorage.getItem('repstandard-profile-v1')
    return saved ? { ...defaultProfile, ...JSON.parse(saved) } : defaultProfile
  } catch { return defaultProfile }
}

export default function App() {
  const [profile, setProfile] = useState<Profile>(readProfile)
  const [page, setPage] = useState<Page>('Overview')
  const [goalOpen, setGoalOpen] = useState(!readProfile().onboardingComplete)
  const [selectedGoal, setSelectedGoal] = useState<Goal>(profile.goal ?? 'Build strength')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [sessionCount, setSessionCount] = useState<number>(() => { try { return JSON.parse(localStorage.getItem('repstandard-sessions-v1') || '[]').length as number } catch { return 0 } })

  useEffect(() => {
    localStorage.setItem('repstandard-profile-v1', JSON.stringify(profile))
  }, [profile])

  const chosenGoal = useMemo(() => goals.find(g => g.title === profile.goal), [profile.goal])
  const saveGoal = () => {
    setProfile(p => ({ ...p, goal: selectedGoal, onboardingComplete: true }))
    setGoalOpen(false)
  }
  const navItems: { label: Page; icon: typeof House }[] = [
    { label: 'Overview', icon: House }, { label: 'Workouts', icon: Dumbbell },
    { label: 'Progress', icon: Trophy }, { label: 'Profile', icon: UserRound },
  ]

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Activity size={19} strokeWidth={2.7}/></div><span>rep<span className="brand-light">standard</span></span></div>
      <div className="side-label">WORKSPACE</div>
      <nav>{navItems.map(({label, icon: Icon}) => <button key={label} className={`nav-item ${page === label ? 'active' : ''}`} onClick={() => {setPage(label); setMobileMenu(false)}}><Icon size={18}/><span>{label}</span>{page === label && <span className="nav-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="privacy-note"><ShieldCheck size={17}/><div><strong>Your space, your data</strong><span>Progress stays on this device.</span></div></div>
        <button className="profile-mini" onClick={() => setPage('Profile')}><div className="avatar">A</div><div><strong>{profile.name}</strong><span>{profile.goal ?? 'Choose your goal'}</span></div><Settings2 size={17}/></button>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu" onClick={() => setMobileMenu(v => !v)} aria-label="Toggle menu">{mobileMenu ? <X/> : <Menu/>}</button>
        <div className="breadcrumb">YOUR TRAINING SPACE <ChevronRight size={13}/> <b>{page.toUpperCase()}</b></div>
        <button className="goal-pill" onClick={() => {setSelectedGoal(profile.goal ?? 'Build strength'); setGoalOpen(true)}}><Target size={15}/><span>{profile.goal ?? 'Set your goal'}</span><ChevronRight size={14}/></button>
      </header>

      {page === 'Overview' && <section className="content">
        <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> YOUR FITNESS PASSPORT</div><h1>Make every rep<br/><em>count.</em></h1><p className="intro">A strength plan with extra attention to your arms, shoulders and core — built around good technique and recovery.</p></div><div className="hero-stamp"><div className="stamp-ring"><Activity size={35}/></div><span>SHOW UP<br/>WITH INTENTION</span></div></div>
        <div className="goal-banner"><div className="goal-icon"><Dumbbell size={21}/></div><div className="goal-copy"><span className="eyebrow">YOUR CURRENT FOCUS</span><strong>{profile.goal ?? 'Your goal starts here'}</strong><p>{chosenGoal?.detail ?? 'Choose what you want to work towards. You can change it any time.'}</p></div><button className="text-action" onClick={() => {setSelectedGoal(profile.goal ?? 'Build strength'); setGoalOpen(true)}}>Edit goal <ArrowRight size={15}/></button></div>
        <div className="section-heading"><div><span className="eyebrow">THE BASICS</span><h2>Your training at a glance</h2></div><span className="muted-label">STAGE 01 · FOUNDATION</span></div>
        <div className="stat-grid">
          <article className="stat-card"><div className="stat-top"><span>Current rank</span><Award size={17}/></div><strong className="stat-value">Sheep</strong><span className="stat-foot">Your starting point</span><div className="rank-track"><i/></div></article>
          <article className="stat-card"><div className="stat-top"><span>Sessions completed</span><Activity size={17}/></div><strong className="stat-value">{sessionCount}</strong><span className="stat-foot">Sessions you chose to log</span></article>
          <article className="stat-card"><div className="stat-top"><span>Achievements</span><Trophy size={17}/></div><strong className="stat-value">0 <small>/ 64</small></strong><span className="stat-foot">Plenty to discover</span></article>
        </div>
        <div className="lower-grid">
          <article className="panel next-panel"><div className="panel-head"><div><span className="eyebrow">WHEN YOU'RE READY</span><h3>Next up</h3></div><span className="tag">COMING IN STAGE 2</span></div><div className="next-placeholder"><div className="placeholder-icon"><Dumbbell size={23}/></div><div><strong>Your three-session plan is ready</strong><p>Three sessions are ready: Tuesday Strength A, Friday Strength B and a lighter Sunday Strength C.</p></div></div><button className="primary-button" onClick={() => setPage('Workouts')}>View strength plan <ArrowRight size={16}/></button></article>
          <article className="panel principle-panel"><div className="principle-icon"><ShieldCheck size={20}/></div><span className="eyebrow">THE REPSTANDARD RULE</span><h3>Progress over pressure.</h3><p>Rest is part of training. You can pause, take an easier option or stop whenever you need to. No streak is worth pushing through pain.</p><div className="principle-foot"><Check size={15}/> Built around sustainable progress</div></article>
        </div>
      </section>}

      {page === 'Workouts' && <section className="content simple-page"><span className="eyebrow">YOUR STRENGTH PROGRAMME</span><h1>Train with purpose<span className="period">.</span></h1><p className="intro">Three sessions each week: Tuesday push and shoulders, Friday pull and arms, and a lighter Sunday technique and core session. Sport and recovery days are built into the schedule.</p><StrengthPlan onComplete={() => setSessionCount(v => v + 1)} /><div className="camera-divider"><span className="eyebrow">OPTIONAL CAMERA TOOL</span><p className="intro">Check that your full body can be detected before we add movement-specific coaching.</p></div><CameraTest /><div className="camera-divider"><span className="eyebrow">AI TRAINING DATA · LOCAL ONLY</span><p className="intro">Capture labelled movement examples for RepStandard's future exercise-recognition model.</p></div><AITrainingStudio /></section>}
      {page === 'Progress' && <section className="content simple-page"><span className="eyebrow">YOUR JOURNEY</span><h1>Progress<span className="period">.</span></h1><p className="intro">We track completed sessions and consistency — not weight, measurements or appearance.</p><div className="stat-grid progress-stats"><article className="stat-card"><div className="stat-top"><span>Strength sessions logged</span><Activity size={17}/></div><strong className="stat-value">{sessionCount}</strong><span className="stat-foot">Every completed session counts</span></article><article className="stat-card"><div className="stat-top"><span>Training focus</span><Target size={17}/></div><strong className="stat-value progress-focus">Arms · Shoulders · Core</strong><span className="stat-foot">With balanced full-body work</span></article></div><div className="privacy-card"><ShieldCheck/><div><strong>Progress over pressure</strong><p>Rest days are part of the plan. You don't need to make up missed sessions or train through pain.</p></div></div></section>}
      {page === 'Profile' && <section className="content simple-page"><span className="eyebrow">YOUR ACCOUNT</span><h1>Profile<span className="period">.</span></h1><div className="profile-panel"><div className="avatar large">A</div><div><h3>{profile.name}</h3><p>Local profile · This device</p></div></div><div className="goal-banner profile-goal"><div className="goal-icon"><Target size={21}/></div><div className="goal-copy"><span className="eyebrow">CURRENT GOAL</span><strong>{profile.goal ?? 'Not selected'}</strong><p>{chosenGoal?.detail ?? 'Choose a goal to shape your training.'}</p></div><button className="text-action" onClick={() => {setSelectedGoal(profile.goal ?? 'Build strength'); setGoalOpen(true)}}>Change <ArrowRight size={15}/></button></div><div className="privacy-card"><ShieldCheck/><div><strong>Local-first privacy</strong><p>Your goal and profile are saved in this browser. No account required.</p></div></div></section>}
    </main>

    {goalOpen && <div className="modal-backdrop"><section className="goal-modal" role="dialog" aria-modal="true" aria-labelledby="goal-title"><div className="modal-top"><div className="brand-mark"><Target size={19}/></div><button className="icon-button" onClick={() => {if(profile.onboardingComplete) setGoalOpen(false)}} aria-label="Close">{profile.onboardingComplete ? <X size={19}/> : <span className="skip-label">Skip</span>}</button></div><span className="eyebrow">LET'S SET YOUR DIRECTION · 01 / 01</span><h2 id="goal-title">What are you<br/>working towards<span className="period">?</span></h2><p className="modal-intro">Choose the goal that matters most right now. You can change it whenever you like.</p><div className="goal-options">{goals.map(({title, detail, icon: Icon}) => <button key={title} className={`goal-option ${selectedGoal === title ? 'selected' : ''}`} onClick={() => setSelectedGoal(title)}><span className="option-icon"><Icon size={19}/></span><span className="option-copy"><strong>{title}</strong><small>{detail}</small></span><span className="radio-check">{selectedGoal === title && <Check size={14}/>}</span></button>)}</div><button className="primary-button modal-submit" onClick={saveGoal}>Confirm my goal <ArrowRight size={17}/></button><p className="modal-foot"><ShieldCheck size={14}/> No weight or appearance targets. Just meaningful progress.</p></section></div>}
    <div className="build-label"><span/> REPSTANDARD · FOUNDATION BUILD</div>
  </div>
}
