import { useId, useState } from 'react'
import { useDispatch } from 'react-redux'
import { L, T } from '../i18n/Locale.jsx'
import { syncSession } from '../features/auth/authSlice.js'
import { ApplicationPanel } from './ExpertOnboarding.jsx'
import { ExpertCalendar, ExpertProfileEditor, ExpertServiceEditor } from './Expert.jsx'
import { Status } from './ui.jsx'

const steps = [
  ['profile', 'Public profile', 'Photo, headline, bio and languages'],
  ['services', 'Services & pricing', 'What you offer, session length and price'],
  ['documents', 'Verification documents', 'Identity, degree and service qualifications'],
  ['availability', 'Weekly availability', 'Hours mothers can book once you’re live'],
  ['call', 'Intro call with our clinical lead', 'Coordinate with the Garbhika expert team'],
]

const statusLabels = {
  draft: ['Setup in progress', 'edit_note', 'draft'],
  pending: ['Under review', 'hourglass_top', 'review'],
  more_info: ['Action needed', 'feedback', 'attention'],
  rejected: ['Application declined', 'error', 'attention'],
  approved: ['Approved', 'verified', 'done'],
}

export function WorkspaceIcon({ children, className = '' }) {
  return <span className={`material-symbols-outlined ${className}`} aria-hidden="true">{children}</span>
}

export function getExpertSetup(application, profile, readiness, user) {
  const status = application?.status || profile?.verification?.status || (user.status === 'active' ? 'approved' : 'draft')
  const checked = key => readiness?.checks?.some(check => check.key === key && check.done)
  const complete = {
    profile: Boolean(profile?.headline && profile?.city && profile?.languages?.length),
    services: status === 'approved' ? Boolean(checked('service')) : Boolean(application?.serviceTypes?.length || profile?.serviceTypes?.length),
    documents: Boolean(application?.checklist?.length && application.checklist.every(item => item.ready)),
    availability: Boolean(checked('schedule')),
    call: Boolean(profile?.verification?.checks?.[3]),
  }
  const [label, icon, tone] = statusLabels[status] || statusLabels.draft
  return {
    status, complete, label: readiness?.listed ? 'Approved · Live' : label, icon, tone,
    count: Object.values(complete).filter(Boolean).length,
    listed: Boolean(readiness?.listed),
  }
}

const shortDate = value => value
  ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(value))
  : null

function SetupStep({ step, open, onToggle, done, attention, children }) {
  const panelId = useId()
  const tone = attention ? 'attention' : done ? 'done' : 'draft'
  return (
    <section className={`workspace-step ${open ? 'is-open' : ''}`}>
      <button type="button" className="workspace-step-toggle" aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
        <span className={`workspace-step-mark ${tone}`}><WorkspaceIcon>{attention ? 'priority_high' : done ? 'check' : 'radio_button_unchecked'}</WorkspaceIcon></span>
        <span className="workspace-step-text"><L as="strong">{step[1]}</L><L as="small">{step[2]}</L></span>
        <L className={`workspace-pill ${tone}`}>{attention ? 'Action needed' : done ? 'Done' : 'To do'}</L>
        <WorkspaceIcon className="workspace-chevron">expand_more</WorkspaceIcon>
      </button>
      <div className="workspace-step-content" id={panelId} hidden={!open}>{children}</div>
    </section>
  )
}

function ApplicationTimeline({ application, profile, setup, onRefresh }) {
  const { status, listed } = setup
  const submitted = Boolean(application?.submittedAt) || status === 'approved' || status === 'pending'
  const draft = status === 'draft'
  const reviewText = status === 'pending' ? 'In progress' : status === 'more_info' ? 'Changes requested' : status === 'rejected' ? 'Application declined' : status === 'approved' ? shortDate(profile.verification?.reviewedAt) || 'Completed' : 'After you submit your documents'
  const items = [
    ['Account created', shortDate(profile.createdAt), 'done'],
    ['Application submitted', shortDate(application?.submittedAt) || (submitted ? 'Submitted' : 'After you upload your documents'), submitted ? 'done' : 'current'],
    ['Document & registration check', reviewText, status === 'approved' ? 'done' : draft ? '' : 'current'],
    ['Approved & live', listed ? 'Visible in the expert directory' : status === 'approved' ? 'Finish your booking setup to publish' : 'We’ll notify you when your status changes', listed ? 'done' : ''],
  ]
  return (
    <section className="care-card workspace-timeline-card">
      <header>
        <L as="h3">Application status</L>
        <L as="button" type="button" className="workspace-refresh" aria-label="Refresh status" title="Refresh status" onClick={onRefresh}><WorkspaceIcon>refresh</WorkspaceIcon></L>
      </header>
      <ol className="workspace-timeline">
        {items.map(([label, detail, tone]) => <li key={label} className={tone}><L as="strong">{label}</L>{detail && <L as="small">{detail}</L>}</li>)}
      </ol>
    </section>
  )
}

const afterApproval = [
  ['inbox', 'Booking requests and instant bookings from mothers'],
  ['calendar_month', 'Your public booking calendar'],
  ['chat', 'Messaging with your clients'],
  ['payments', 'Earnings and payouts'],
]

export function ExpertWorkspace({ user, profileResource, application, setup, initialStep, editFullProfile, onUpdate }) {
  const dispatch = useDispatch()
  const [open, setOpen] = useState(initialStep)
  const [refreshError, setRefreshError] = useState('')
  const { status, count, listed } = setup
  const firstName = (user.name || '').trim().replace(/^Dr\.?\s+/i, 'Dr. ').match(/^(?:Dr\. )?\S+/)?.[0]
  const welcome = firstName ? `Welcome, ${firstName}. Let's get you verified.` : "Welcome. Let's get you verified."
  const message = {
    draft: [`Step ${Math.min(count + 1, steps.length)} of ${steps.length}`, welcome, 'Submit your documents to start the review. You can set up your public profile and weekly hours while the Garbhika team reviews your application.'],
    pending: ['Under review', 'Your application is with our team.', 'You can check your status here and continue setting up your public profile and weekly hours.'],
    more_info: ['Action needed', 'Your application needs an update.', 'Review the feedback, update the requested information and resubmit your application.'],
    rejected: ['Application declined', 'Your application was reviewed.', 'Check the feedback from the verification team before resubmitting.'],
    approved: ['Approved', listed ? 'You’re live on Garbhika.' : 'You’re verified on Garbhika.', listed ? 'Mothers can find your profile and book available times.' : 'Add your services and availability, then turn on Accepting bookings to appear in the expert directory.'],
  }[status] || ['Get verified', welcome, 'Use the checklist to complete your expert setup.']
  async function refresh() {
    setRefreshError('')
    onUpdate()
    try {
      await dispatch(syncSession()).unwrap()
    } catch (error) {
      setRefreshError(error.message || 'Could not refresh your session. Please try again.')
    }
  }
  return (
    <Status resource={profileResource}>
      {({profile, services}) => (
        <>
          <section className="workspace-hero">
            <div className="workspace-hero-text">
              <L className="workspace-eyebrow">{message[0]}</L>
              <L as="h2">{message[1]}</L>
              <L as="p">{message[2]}</L>
            </div>
            <div className="workspace-ring" style={{ '--progress': `${count / steps.length * 100}%` }} role="progressbar" aria-label="Expert setup progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={count}>
              <div><strong>{count}/{steps.length}</strong><L as="small">steps done</L></div>
            </div>
          </section>
          {['more_info', 'rejected'].includes(status) && (
            <div className="workspace-feedback" role="status">
              <WorkspaceIcon>feedback</WorkspaceIcon>
              <div><L as="strong">Feedback from the verification team</L><p>{application.data?.reason || profile.verification?.reason || <T>Check your documents for requested changes.</T>}</p></div>
              <L as="button" type="button" onClick={()=>setOpen('documents')}>Review documents</L>
            </div>
          )}
          <div className="workspace-setup-grid">
            <div className="workspace-checklist">
              {steps.map(step => (
                <SetupStep key={step[0]} step={step} open={open === step[0]} onToggle={()=>setOpen(current=>current === step[0] ? null : step[0])} done={setup.complete[step[0]]}
                  attention={step[0] === 'documents' && status === 'more_info'}>
                  {open === step[0] && (
                    step[0] === 'profile' ? <ExpertProfileEditor profile={profile} onSave={onUpdate} compact={!editFullProfile && status !== 'approved'}/>
                    : step[0] === 'services' ? <ExpertServiceEditor profile={profile} services={services} onSave={onUpdate}/>
                    : step[0] === 'documents' ? <ApplicationPanel resource={application} onUpdate={onUpdate}/>
                    : step[0] === 'availability' ? <ExpertCalendar setup onSave={onUpdate}/>
                    : <div>
                        <L as="p">{setup.complete.call ? 'The verification team has recorded your clinical interview.' : 'If the verification team needs an intro call, they’ll confirm the time with you directly.'}</L>
                        {!setup.complete.call && <L as="a" className="workspace-inline-link" href="mailto:experts@garbhika.com?subject=Garbhika%20expert%20intro%20call">Email the team about an intro call</L>}
                      </div>
                  )}
                </SetupStep>
              ))}
            </div>
            <aside className="workspace-setup-aside">
              <ApplicationTimeline application={application.data} profile={profile} setup={setup} onRefresh={refresh}/>
              {refreshError && <p role="alert" className="care-error">{refreshError}</p>}
              <section className="care-card workspace-unlocks">
                <L as="h3">{status === 'approved' ? 'Your workspace tools' : 'What unlocks after approval'}</L>
                <ul>{afterApproval.map(([icon, label])=><li key={icon}><WorkspaceIcon>{icon}</WorkspaceIcon><L>{label}</L></li>)}</ul>
              </section>
              <section className="care-card workspace-support">
                <WorkspaceIcon>support_agent</WorkspaceIcon>
                <div><T>Questions?</T> <a href="mailto:experts@garbhika.com">experts@garbhika.com</a></div>
              </section>
            </aside>
          </div>
        </>
      )}
    </Status>
  )
}
