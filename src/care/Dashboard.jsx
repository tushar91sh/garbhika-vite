import { L, LanguageControl } from '../i18n/Locale.jsx'
import { stopRealtime } from './realtime.js'
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { signOut, fetchMe } from '../features/auth/authSlice.js'
import { post, patch } from '../api/client.js'
import { useData, Status, Card, Modal, ActionForm, Field, Empty, fmt } from './ui.jsx'
import { MotherHome, Sessions, CarePlan, JournalPage, Membership, MotherProfile, LibraryPage } from './Mother.jsx'
import { ExpertToday, ExpertRequests, ExpertBookings, ExpertCalendar, ExpertClients, ExpertEarnings, ExpertReviews, ExpertGroups } from './Expert.jsx'
import { ExpertWorkspace, WorkspaceIcon, getExpertSetup } from './ExpertWorkspace.jsx'
import Messages from './Messages.jsx'
import AdminView from './Admin.jsx'
import { CompleteProfileNotice, needsMotherProfile } from './bookingProfile.jsx'
import './workspace.css'

const motherTabs = [
  ['home', 'Home', 'home'], ['sessions', 'Sessions', 'event'], ['plan', 'Care plan', 'assignment'],
  ['messages', 'Messages', 'chat'], ['journal', 'Journal', 'menu_book'], ['library', 'Library & community', 'local_library'],
  ['billing', 'Membership', 'credit_card'], ['profile', 'Profile', 'badge'], ['account', 'Account & security', 'shield_person'],
]
const expertSetupTabs = [
  ['verification', 'Get verified', 'task_alt'], ['profile', 'Profile', 'badge'], ['account', 'Account & security', 'shield_person'],
]
const expertWorkTabs = [
  ['today', 'Today', 'dashboard'], ['requests', 'Requests', 'inbox'], ['bookings', 'Bookings', 'event'],
  ['calendar', 'Calendar', 'calendar_month'], ['clients', 'Clients', 'group'], ['messages', 'Messages', 'chat'],
  ['groups', 'Group sessions', 'diversity_3'], ['earnings', 'Earnings', 'payments'], ['reviews', 'Reviews', 'star'],
]
const expertTabs = [...expertSetupTabs, ...expertWorkTabs]
const adminTabs = [
  ['overview', 'Overview', 'dashboard'], ['experts', 'Expert applications', 'how_to_reg'], ['bookings', 'Bookings', 'event'],
  ['users', 'Users', 'group'], ['payments', 'Payments & refunds', 'payments'], ['payouts', 'Expert payouts', 'account_balance'],
  ['inquiries', 'Inquiries', 'mail'], ['moderation', 'Moderation', 'shield'], ['groups', 'Group sessions', 'diversity_3'],
  ['settings', 'Settings', 'tune'], ['audit', 'Audit history', 'history'], ['account', 'Account & security', 'shield_person'],
  ['team', 'Staff access', 'admin_panel_settings'],
]

function WorkspaceNav({ tabs, view, go, pending = false, className }) {
  return (
    <nav className={className} aria-label="Workspace navigation">
      {tabs.map(([key, label, icon]) => (
        <button key={key} type="button" className={view === key ? 'active' : ''} aria-current={view === key ? 'page' : undefined} onClick={()=>go(key)}>
          <WorkspaceIcon>{icon}</WorkspaceIcon><L>{label}</L>
          {pending && <WorkspaceIcon className="workspace-lock">visibility</WorkspaceIcon>}
        </button>
      ))}
    </nav>
  )
}

function SetupLink({ setup, active, go }) {
  return (
    <button type="button" className={`workspace-setup-link ${active ? 'active' : ''}`} onClick={()=>go('verification')}>
      <span className="workspace-setup-link-title"><L as="strong">Get verified</L><b>{setup.count}/5</b></span>
      <span className="workspace-setup-track" aria-hidden="true"><span style={{ width: `${setup.count * 20}%` }}/></span>
      <L as="small">{setup.status === 'draft' ? `${5 - setup.count} setup steps remaining` : setup.label}</L>
    </button>
  )
}

export default function Dashboard() {
  const user = useSelector(state=>state.auth.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const [notifications, setNotifications] = useState(false)
  const [more, setMore] = useState(false)
  const admin = ['admin','superadmin','staff'].includes(user?.role)
  const expert = user?.role === 'expert'
  const application = useData(expert ? '/expert/profile/application' : null, 15000)
  const profile = useData(expert ? '/expert/profile' : null, 15000)
  const readiness = useData(expert ? '/expert/profile/booking-readiness' : null, 15000)


  if (!user) return <Navigate to="/login" replace/>
  const base = admin ? '/admin' : expert ? '/expert' : '/dashboard'
  if (location.pathname !== base && !location.pathname.startsWith(`${base}/`)) return <Navigate to={base} replace/>

  const tabs = admin ? adminTabs.filter(([key]) => {
    if (user.role !== 'staff') return key !== 'team' || user.role === 'superadmin'
    const grants = new Set(user.adminPermissions || [])
    const required = { overview:['overview.read'], experts:['experts.read','experts.review'], bookings:['bookings.read','bookings.manage'], users:['users.read'], payments:['payments.read','payments.refund'], payouts:['payouts.read'], inquiries:['inquiries.read','inquiries.manage'], moderation:['moderation.read','moderation.manage'], groups:['groups.read','groups.manage'], settings:['settings.read'], audit:['audit.read'] }
    const implies = { 'experts.review':['experts.read'], 'bookings.manage':['bookings.read'], 'users.manage':['users.read'], 'payments.refund':['payments.read'], 'inquiries.manage':['inquiries.read'], 'moderation.manage':['moderation.read'], 'groups.manage':['groups.read'] }
    const can = permission => grants.has(permission) || Object.entries(implies).some(([grant, included]) => grants.has(grant) && included.includes(permission))
    return key === 'account' || (required[key] || []).some(can)
  }) : expert ? expertTabs : motherTabs
  const setup = expert ? getExpertSetup(application.data, profile.data?.profile, readiness.data, user) : null
  const approved = setup?.status === 'approved'
  const requested = location.pathname.split('/')[2]
  const view = tabs.some(([key])=>key === requested) ? requested : expert ? approved ? 'today' : 'verification' : tabs[0][0]
  const title = tabs.find(([key])=>key === view)?.[1]
  const setupView = expert && ['verification','profile'].includes(view)
  const readOnly = expert && !approved && expertWorkTabs.some(([key])=>key===view)
  const needsCompletion = expert && ['draft','more_info','rejected'].includes(setup.status)
  const workspaceLabel = admin ? 'Admin workspace' : expert ? 'Expert workspace' : 'Mother workspace'
  const date = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })
  const initials = (user.name || '').replace(/^Dr\.?\s+/i,'').split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]).join('').toUpperCase()
  const mobileTabs = expert ? [expertSetupTabs[0], ...expertWorkTabs.slice(0, 2)] : tabs.slice(0, 3)

  function go(key, hash = '') {
    navigate(`${base}/${key}${hash}`)
    setMore(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  async function leave() {
    stopRealtime()
    await dispatch(signOut())
    navigate(admin ? '/admin-login' : '/login')
  }
  function refreshSetup() {
    application.reload()
    profile.reload()
    readiness.reload()
  }

  let content
  if (view === 'account') content = <Account/>
  else if (admin) content = <AdminView key={view} view={view} go={go}/>
  else if (setupView) content = (
    <ExpertWorkspace key={`${view}${location.hash}`} user={user} profileResource={profile} application={application} setup={setup}
      initialStep={location.hash === '#documents' ? 'documents' : 'profile'} editFullProfile={view === 'profile'} onUpdate={refreshSetup}/>
  )
  else if (expert) content = ({
    today: <ExpertToday go={go} readOnly={readOnly}/>, requests: <ExpertRequests readOnly={readOnly}/>, bookings: <ExpertBookings readOnly={readOnly}/>, calendar: <ExpertCalendar onSave={readiness.reload} readOnly={readOnly}/>,
    clients: <ExpertClients readOnly={readOnly}/>, messages: <Messages readOnly={readOnly}/>, groups: <ExpertGroups readOnly={readOnly}/>, earnings: <ExpertEarnings/>, reviews: <ExpertReviews readOnly={readOnly}/>,
  })[view]
  else content = ({
    home: <MotherHome go={go}/>, sessions: <Sessions/>, plan: <CarePlan/>, messages: <Messages/>, journal: <JournalPage/>,
    library: <LibraryPage/>, billing: <Membership/>, profile: <MotherProfile/>,
  })[view]

  return (
    <div className={`care-root care-dashboard reference-workspace workspace-role-${admin?'admin':expert?'expert':'mother'}`}>
      <aside className="care-sidebar">
        <Link className="care-brand" to="/">
          <span className="workspace-brand-mark"><WorkspaceIcon>spa</WorkspaceIcon></span>
          <span>Garbhika<L as="small">{workspaceLabel}</L></span>
        </Link>
        {expert ? (
          <>
            <SetupLink setup={setup} active={view === 'verification'} go={go}/>
            <div className="workspace-nav-group">
              <L className="workspace-nav-label">Available now</L>
              <WorkspaceNav tabs={expertSetupTabs} view={view} go={go}/>
            </div>
            <div className="workspace-nav-group">
              <L className="workspace-nav-label">{approved ? 'Workspace' : 'Workspace · read only'}</L>
              <WorkspaceNav tabs={expertWorkTabs} view={view} go={go} pending={!approved}/>
            </div>
          </>
        ) : (
          <div className="workspace-nav-group">
            <L className="workspace-nav-label">Workspace</L>
            <WorkspaceNav tabs={tabs} view={view} go={go}/>
          </div>
        )}
        <div className="workspace-sidebar-footer">
          <LanguageControl/>
          <div className="workspace-user">
            <span className="workspace-avatar" aria-hidden="true">{initials || 'G'}</span>
            <span className="workspace-user-text"><strong>{user.name}</strong><L as="small">{expert ? setup.label : admin ? 'Administrator' : 'Mother account'}</L></span>
            <L as="button" type="button" aria-label="Sign out" onClick={leave}><WorkspaceIcon>logout</WorkspaceIcon></L>
          </div>
        </div>
      </aside>

      <div className="care-main">
        <header className="care-top">
          <div className="workspace-heading">
            <L as="h1">{title}</L>
            <p>{date}</p>
          </div>
          {expert && <span className={`workspace-pill workspace-header-status ${setup.tone}`}><WorkspaceIcon>{setup.icon}</WorkspaceIcon><L>{setup.label}</L></span>}
          <div className="workspace-header-actions">
            <L as="button" type="button" className="workspace-icon-button" aria-label="Open notifications" onClick={()=>setNotifications(true)}><WorkspaceIcon>notifications</WorkspaceIcon></L>
            <L as="button" type="button" className="workspace-icon-button workspace-mobile-menu" aria-label="Open workspace menu" onClick={()=>setMore(true)}><WorkspaceIcon>menu</WorkspaceIcon></L>
          </div>
        </header>
        <main className="workspace-content">
          {needsMotherProfile(user) && <CompleteProfileNotice showLink={view !== 'profile'}/>}
          {readOnly && (
            <section className="workspace-readonly-notice" aria-label="Read-only access">
              <WorkspaceIcon>visibility</WorkspaceIcon>
              <div><L as="strong">Read-only workspace</L><L as="p">You can view your details. Editing opens after approval.</L></div>
              <L as="button" type="button" onClick={()=>go('verification')}>View application</L>
            </section>
          )}
          {needsCompletion && !setupView && !readOnly && (
            <section className="expert-dashboard-notice" role="status">
              <div><L as="strong">Please complete your expert profile</L><L as="p">Upload the required documents and submit your application for review. You can browse your dashboard while you finish.</L></div>
              <L as="button" type="button" onClick={()=>go('verification', '#documents')}>Complete profile</L>
            </section>
          )}
          <div key={view}>{content}</div>
        </main>
      </div>

      <div className="care-mobile-nav">
        <WorkspaceNav tabs={mobileTabs} view={view} go={go}/>
        <button type="button" onClick={()=>setMore(true)}><WorkspaceIcon>more_horiz</WorkspaceIcon><L>More</L></button>
      </div>
      {more && <Modal title="Your workspace" close={()=>setMore(false)}>
        <div className="care-stack">
          {expert && !approved ? <>
            <WorkspaceNav className="workspace-menu-list" tabs={expertSetupTabs} view={view} go={go}/>
            <L as="small" className="workspace-readonly-menu-label">Read-only workspace</L>
            <WorkspaceNav className="workspace-menu-list" tabs={expertWorkTabs} view={view} go={go} pending/>
          </> : <WorkspaceNav className="workspace-menu-list" tabs={tabs} view={view} go={go}/>}
          <LanguageControl/>
          <Link to="/"><L>Back to website</L></Link>
          <L as="button" type="button" onClick={leave}>Sign out</L>
        </div>
      </Modal>}
      {notifications && <Modal title="Notifications" close={()=>setNotifications(false)}><Notifications/></Modal>}
    </div>
  )
}
function Notifications(){const r=useData('/me/notifications?limit=50');return <Status resource={r}>{d=><>{d.items.map(n=><div className="care-row" key={n._id}><L as="strong">{n.title}</L><L as="p">{n.body}</L><L as="small">{fmt(n.createdAt)}</L>{!n.readAt&&<L as="button" onClick={async()=>{await patch(`/me/notifications/${n._id}`,{});r.reload()}}>Mark read</L>}</div>)}{!d.items.length&&<Empty>You are all caught up.</Empty>}</>}</Status>}
function Account(){const user=useSelector(s=>s.auth.user),dispatch=useDispatch(),navigate=useNavigate();return <div className="care-stack"><Card title="Account name"><ActionForm onSubmit={async f=>{await patch('/me',{name:f.get('name')});await dispatch(fetchMe()).unwrap()}}><Field name="name" label="Name" defaultValue={user.name} required minLength={2}/></ActionForm></Card><Card title="Change password">{['admin','superadmin'].includes(user.role)?<L as="p">Administrator credentials are managed through the backend environment.</L>:<ActionForm label="Update password" onSubmit={async f=>{if(f.get('newPassword')!==f.get('confirm'))throw new Error('Passwords do not match.');await post('/me/password',{currentPassword:f.get('current'),newPassword:f.get('newPassword')});stopRealtime();await dispatch(signOut());navigate('/login')}}><Field label="Current password" name="current" type="password" autoComplete="current-password" required/><Field label="New password" name="newPassword" type="password" autoComplete="new-password" minLength={8} required/><Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" minLength={8} required/></ActionForm>}</Card></div>}
