import { ApplicationPanel } from './ExpertOnboarding.jsx'
import {L} from '../i18n/Locale.jsx'
import {RequestSlotPicker,CareTasksEditor,CredentialDocuments} from './AdvancedCare.jsx'
import { useEffect,useState } from 'react'
import { get,post } from '../api/client.js'
import { call } from './api.js'
import { useData,Status,Card,Field,Select,Toggle,Empty,Badge,Modal,ActionForm,Table,fmt,money,CareIcon,DateCell,CellText,PaymentCell,readableStatus } from './ui.jsx'
import { Sessions,Notes,VideoRoom } from './Mother.jsx'
export function ExpertToday({go,readOnly=false}) {
 const resource=useData('/care/bookings?limit=100')
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'})
 const today=day.format(new Date())
 return <Status resource={resource}>{data=><div className="care-stack">
  <div className="care-metrics">
   <Card title="Sessions today" className="care-metric" action={<span className="care-session-icon"><CareIcon>event</CareIcon></span>}>
    <div className="care-stat">{data.items.filter(booking=>booking.startAt&&day.format(new Date(booking.startAt))===today).length}</div>
   </Card>
   <Card title="Open requests" className="care-metric" action={<span className="care-session-icon"><CareIcon>inbox</CareIcon></span>}>
    <div className="care-stat">{data.items.filter(booking=>['requested','proposed'].includes(booking.status)).length}</div>
    <L as="button" className="care-action-muted" onClick={()=>go('requests')}>Review requests<CareIcon>arrow_forward</CareIcon></L>
   </Card>
   <Card title="Your schedule" className="care-metric" action={<span className="care-session-icon"><CareIcon>calendar_month</CareIcon></span>}>
    <L as="p">{readOnly?'View your saved weekly hours.':'Keep your weekly hours up to date.'}</L>
    <L as="button" className="care-action-muted" onClick={()=>go('calendar')}>{readOnly?'View availability':'Manage availability'}<CareIcon>arrow_forward</CareIcon></L>
   </Card>
  </div>
  <Sessions expert readOnly={readOnly}/>
 </div>}</Status>
}
export function ExpertRequests({readOnly=false}={}){const r=useData('/care/bookings?limit=100'),[modal,setModal]=useState(null);return <><Status resource={r}>{d=><Card title="Session requests">{d.items.filter(b=>['requested','proposed'].includes(b.status)).map(b=><div className="care-row" key={b._id}><L as="strong">{b.mother?.name} · {b.service?.title}</L><L as="p">{b.request?.date} · {b.request?.window} (IST)</L><L as="p">Expires {fmt(b.request?.expiresAt)} · {b.payment?.kind==='credit'?'Membership credit':money(b.payment?.amount)}</L><Badge>{b.status}</Badge>{!readOnly&&<div className="care-actions"><L as="button" onClick={()=>setModal({kind:'accept',b})}>Accept a time</L><L as="button" onClick={()=>setModal({kind:'propose',b})}>Propose 1–3 times</L><L as="button" onClick={()=>setModal({kind:'decline',b})}>Decline</L></div>}</div>)}{!d.items.some(b=>['requested','proposed'].includes(b.status))&&<Empty>No open requests.</Empty>}</Card>}</Status>{!readOnly&&modal&&<Modal title={modal.kind==='decline'?'Decline request':'Choose available times'} close={()=>setModal(null)}>{modal.kind==='decline'?<ActionForm label="Decline" onSubmit={f=>post(`/bookings/${modal.b._id}/decline`,{reason:f.get('reason')})} onDone={()=>{setModal(null);r.reload()}}><Field label="Reason" name="reason" required minLength={3}/></ActionForm>:<RequestSlotPicker booking={modal.b} action={modal.kind} onDone={()=>{setModal(null);r.reload()}}/>}</Modal>}</>}
export function ExpertBookings({readOnly=false}={}) {
 const resource=useData('/care/bookings?limit=100')
 const visibleStatuses=['held','requested','proposed','confirmed','in_progress','completed']
 return <Status resource={resource}>{data=><Card title="Customer bookings" className="care-record-card" description="Appointments and time requests across your booking channels.">
  <Table label="Customer bookings" items={data.items.filter(booking=>visibleStatuses.includes(booking.status))} empty="No customer bookings yet." columns={[
   ['mother','Customer',booking=><CellText detail={booking.createdBy?<L>Admin booked</L>:null}>{booking.mother?.name||booking.name}</CellText>],
   ['service','Service',booking=><CellText>{booking.service?.title||'Consultation'}</CellText>],
   ['startAt','Appointment',booking=>booking.startAt?<DateCell value={booking.startAt}/>:<CellText detail={booking.request?.window?readableStatus(booking.request.window)+' · IST':null}>{booking.request?.date||'Awaiting a time'}</CellText>],
   ['status','Status',booking=><Badge>{booking.status}</Badge>],
   ['payment','Payment',booking=><PaymentCell payment={booking.payment}/>],
   ...(!readOnly ? [['reason','Reason']] : []),
  ]} actions={readOnly ? undefined : booking=>['requested','proposed'].includes(booking.status)&&<L as="button" onClick={()=>window.location.assign('/expert/requests')}>Review request</L>}/>
 </Card>}</Status>
}

export function ExpertCalendar({ setup = false, onSave, readOnly = false } = {}) {
  const resource = useData('/expert/availability')
  const [form, setForm] = useState(null)
  const [override, setOverride] = useState({ date: '', start: '09:00', end: '17:00', closed: true })

  useEffect(() => {
    if (resource.data) setForm({ ...resource.data })
  }, [resource.data])

  const change = (key, value) => setForm(current => ({ ...current, [key]: value }))

  if (readOnly) return <Status resource={resource}>{schedule=><div className="care-stack">
    <Card title="Weekly availability" description="Saved working hours in India Standard Time (IST).">
      <dl className="workspace-readonly-details">
        {['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((day,dow)=>{
          const hours=(schedule.weekly||[]).filter(item=>item.dow===dow)
          return <div key={day}><L as="dt">{day}</L><dd>{hours.length ? hours.map(item=>`${item.start}–${item.end}`).join(', ') : <L>Unavailable</L>}</dd></div>
        })}
      </dl>
    </Card>
    <div className="care-grid">
      <Card title="Booking preferences">
        <dl className="workspace-readonly-details">
          {[
            ['Buffer (minutes)',schedule.bufferMin],['Minimum notice (hours)',schedule.minNoticeH],
            ['Booking window (days)',schedule.windowDays],['Maximum sessions per day',schedule.maxPerDay],
            ['Instant bookings',schedule.allowInstant?<L>Allowed</L>:<L>Off</L>],
            ['Time requests',schedule.allowRequests?<L>Allowed</L>:<L>Off</L>],
          ].map(([label,value])=><div key={label}><L as="dt">{label}</L><dd>{value??'—'}</dd></div>)}
        </dl>
      </Card>
      <Card title="Time off & day overrides">
        {schedule.overrides?.length ? <dl className="workspace-readonly-details">{schedule.overrides.map((entry,index)=><div key={`${entry.date}-${index}`}><dt>{entry.date}</dt><dd>{entry.closed?<L>Closed</L>:`${entry.start}–${entry.end}`}</dd></div>)}</dl> : <Empty>No day overrides yet.</Empty>}
      </Card>
    </div>
    {!setup && <><GoogleCalendar readOnly/><Sessions expert readOnly/></>}
  </div>}</Status>

  return (
    <Status resource={resource}>
      {() => form ? (
        <div className="care-stack">
          {!setup && <><GoogleCalendar /><Sessions expert/></>}
          <Card title="Weekly availability" description="Set working hours in India Standard Time (IST)." className="care-availability">
            <ActionForm
              label="Save availability"
              onDone={onSave}
              onSubmit={() => call('/expert/availability', {
                ...form,
                weekly: form.weekly.map(item => ({ ...item })),
                overrides: form.overrides.map(item => ({ ...item })),
              }, 'PUT')}
            >
              <div className="care-availability-layout">
                <div className="care-availability-week">
                  {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day, dow) => {
                    const block = form.weekly.find(item => item.dow === dow)
                    return (
                      <div key={day} className="care-week-row">
                        <Toggle
                          label={day}
                          checked={Boolean(block)}
                          onChange={enabled => change('weekly', enabled
                            ? [...form.weekly, { dow, start: '09:00', end: '17:00' }]
                            : form.weekly.filter(item => item.dow !== dow))}
                        />
                        {block && (
                          <>
                            <Field
                              label="From"
                              type="time"
                              required
                              value={block.start}
                              onChange={event => change('weekly', form.weekly.map(item =>
                                item.dow === dow ? { ...item, start: event.target.value } : item))}
                            />
                            <Field
                              label="Until"
                              type="time"
                              required
                              value={block.end}
                              onChange={event => change('weekly', form.weekly.map(item =>
                                item.dow === dow ? { ...item, end: event.target.value } : item))}
                            />
                          </>
                        )}
                        {!block&&<L className="care-cell-muted">Unavailable</L>}
                      </div>
                    )
                  })}
                </div>

                <div className="care-availability-settings">
                <Card title="Booking preferences">
                <div className="workspace-field-grid">
                  {[
                    ['bufferMin', 'Buffer (minutes)'],
                    ['minNoticeH', 'Minimum notice (hours)'],
                    ['windowDays', 'Booking window (days)'],
                    ['maxPerDay', 'Maximum sessions per day'],
                  ].map(([key, label]) => (
                    <Field
                      key={key}
                      label={label}
                      type="number"
                      required
                      min={key === 'windowDays' || key === 'maxPerDay' ? 1 : 0}
                      value={form[key]}
                      onChange={event => change(key, Number(event.target.value))}
                    />
                  ))}
                </div>

                <Toggle
                  label="Allow instant bookings"
                  checked={form.allowInstant}
                  onChange={value => change('allowInstant', value)}
                />
                <Toggle
                  label="Allow time requests"
                  checked={form.allowRequests}
                  onChange={value => change('allowRequests', value)}
                />

                </Card>
                <Card title="Time off & day overrides">
                  <Field
                    label="Date"
                    type="date"
                    value={override.date}
                    onChange={event => setOverride(current => ({ ...current, date: event.target.value }))}
                  />
                  <Toggle
                    label="Closed all day"
                    checked={override.closed}
                    onChange={value => setOverride(current => ({ ...current, closed: value }))}
                  />
                  {!override.closed && (
                    <div className="care-grid">
                      <Field
                        label="From"
                        type="time"
                        value={override.start}
                        onChange={event => setOverride(current => ({ ...current, start: event.target.value }))}
                      />
                      <Field
                        label="Until"
                        type="time"
                        value={override.end}
                        onChange={event => setOverride(current => ({ ...current, end: event.target.value }))}
                      />
                    </div>
                  )}
                  <L
                    as="button"
                    type="button"
                    disabled={!override.date}
                    onClick={() => {
                      change('overrides', [
                        ...form.overrides.filter(item => item.date !== override.date),
                        override,
                      ])
                      setOverride(current => ({ ...current, date: '' }))
                    }}
                  >
                    Add override
                  </L>
                  {form.overrides.map((item, index) => (
                    <div className="care-row" key={`${item.date}-${index}`}>
                      {item.date} · {item.closed ? 'Closed' : `${item.start}–${item.end}`}
                      <L
                        as="button"
                        type="button"
                        onClick={() => change('overrides', form.overrides.filter((_, itemIndex) => itemIndex !== index))}
                      >
                        Remove
                      </L>
                    </div>
                  ))}
                </Card>
                </div>
              </div>
            </ActionForm>
          </Card>
        </div>
      ) : null}
    </Status>
  )
}
export function ExpertClients({readOnly=false}={}){const r=useData('/expert/clients'),[client,setClient]=useState('');return <div className="care-stack"><Status resource={r}>{d=><Card title="Your clients"><div className="care-chips">{d.items.map(u=><L as="button" key={u._id} className={client===u._id?'selected':''} onClick={()=>setClient(u._id)}>{u.name}</L>)}</div>{!d.items.length&&<Empty>Clients appear after a confirmed booking.</Empty>}</Card>}</Status>{client&&<ClientDetail key={client} clientId={client} readOnly={readOnly}/>}</div>}
function ClientDetail({clientId,readOnly}){const r=useData(`/expert/clients/${clientId}`),[noteBooking,setNoteBooking]=useState('');return <Status resource={r}>{d=>readOnly||d.readOnly?<Card title={d.user?.name||'Client'} description="Sessions booked with this client.">
 <Table items={d.bookings} label="Client sessions" empty="No sessions for this client yet." columns={[
  ['startAt','Session',b=><DateCell value={b.startAt}/>],['status','Status',b=><Badge>{b.status}</Badge>],
 ]}/>
 </Card>:<div className="care-stack"><Card title={d.user.name}>{d.health?<><L as="h3">Consented medical summary</L>{Object.entries(d.health.medical).map(([k,v])=><L as="p" key={k}><L as="strong">{k}:</L> {v||'—'}</L>)}<L as="h3">Shared journal</L>{d.health.journal.map(j=><L as="p" key={j._id}>{j.date} · Mood {j.mood}/5 · {j.symptoms.join(', ')}<br/>{j.note}</L>)}</>:<L as="p">Medical and journal sharing is disabled. Only the mother can enable it.</L>}</Card><Card title="Sessions & notes">{d.bookings.map(b=><div key={b._id} className="care-row"><L as="p">{fmt(b.startAt)} · <Badge>{b.status}</Badge></L>{b.status==='completed'&&<L as="button" onClick={()=>setNoteBooking(b._id)}>Write or update note</L>}</div>)}{noteBooking&&<NoteEditor key={noteBooking} bookingId={noteBooking}/>}</Card><Notes motherId={clientId}/><CareTasksEditor clientId={clientId} tasks={d.tasks} reload={r.reload}/></div>}</Status>}
function NoteEditor({bookingId}){const r=useData(`/bookings/${bookingId}/note`),live=useData(`/bookings/${bookingId}/live-notes`);return <Status resource={r}>{d=><ActionForm key={d.note?._id||bookingId} label="Save session note" onSubmit={f=>post(`/bookings/${bookingId}/note`,{summary:f.get('summary'),recommendations:String(f.get('recommendations')).split('\n').filter(Boolean),privateNotes:f.get('privateNotes'),medicalFlag:f.get('flag')==='on',status:f.get('status')})}><Field label="Summary (visible to mother)"><textarea name="summary" required minLength={3} defaultValue={d.note?.summary||''}/></Field><Field label="Recommendations (one per line)"><textarea name="recommendations" defaultValue={d.note?.recommendations?.join('\n')||''}/></Field><Field label="Private care-team notes"><textarea key={live.data?.text||'draft'} name="privateNotes" defaultValue={d.note?.privateNotes||live.data?.text||''}/></Field><label><input type="checkbox" name="flag" defaultChecked={d.note?.medicalFlag}/> Medical follow-up needed</label><Field label="Status"><select name="status" defaultValue={d.note?.status||'draft'}><L as="option" value="published">Publish to mother</L><L as="option" value="draft">Save draft</L></select></Field><L as="p" className="care-subtle">Review private live notes before publishing a summary. Published notes can be edited for 24 hours; revisions are retained.</L></ActionForm>}</Status>}
export function ExpertEarnings(){const r=useData('/expert/earnings');return <Status resource={r}>{d=><div className="care-stack"><div className="care-grid">{[['Gross',d.gross],['Platform fee',d.fee],['Net',d.net]].map(([label,n])=><Card key={label} title={label}><div className="care-stat">{money(n)}</div></Card>)}</div><Card title="Session earnings"><Table items={d.items} columns={ [['date','Session',x=>fmt(x.date)],['gross','Gross',x=>money(x.gross)],['fee','Fee',x=>money(x.fee)],['net','Net',x=>money(x.net)],['paid','Payout',x=>x.paid?'Batched':'Awaiting eligibility']]}/></Card><Card title="Payout statements"><Table items={d.payouts} columns={[['createdAt','Date',x=>fmt(x.createdAt)],['gross','Gross',x=>money(x.gross)],['tds','TDS',x=>money(x.tds)],['net','Net',x=>money(x.net)],['status','Status'],['utr','UTR']]}/><L as="p" className="care-subtle">Payout eligibility starts 48 hours after completion and requires a published note. Batches run on the 1st and 16th. Transfers are recorded after bank processing.</L></Card></div>}</Status>}
export function ExpertReviews({readOnly=false}={}){const r=useData('/expert/reviews');return <Status resource={r}>{d=><Card title="Your reviews">{d.items.map(x=><div className="care-row" key={x._id}><L as="strong">{'★'.repeat(x.stars)} · {x.mother?.name}</L><L as="p" translate="no">{x.text}</L>{x.reply?<L as="p">Your reply: {x.reply}</L>:!readOnly&&<ActionForm label="Reply once" onSubmit={f=>post(`/reviews/${x._id}/reply`,{text:f.get('text')})} onDone={r.reload}><Field name="text" label="Reply" required/></ActionForm>}</div>)}{!d.items.length&&<Empty>No reviews yet.</Empty>}</Card>}</Status>}
export function ExpertGroups({readOnly=false}={}){const r=useData('/expert/groups');return <Status resource={r}>{d=><div className="care-stack"><Card title="Your group sessions"><Table items={d.items} columns={[['title','Session'],['startAt','Starts',x=>fmt(x.startAt)],['status','Status'],['capacity','Capacity'],['registrations','Registered',x=>x.registeredCount??x.registrations?.length??0]]}/></Card>{!readOnly&&<Card title="Create a group session"><ActionForm label="Submit for admin review" onSubmit={f=>post('/expert/groups',{title:f.get('title'),startAt:new Date(f.get('startAt')).toISOString(),durationMin:Number(f.get('durationMin')),capacity:Number(f.get('capacity')),priceInr:Number(f.get('priceInr')),audience:f.get('audience')})} onDone={r.reload}><Field name="title" label="Title" required/><Field name="startAt" label="Starts (your timezone)" type="datetime-local" required/><Field name="durationMin" label="Duration (minutes)" type="number" min={15} max={180} defaultValue={60} required/><Field name="capacity" label="Capacity" type="number" min={1} max={500} defaultValue={20} required/><Field name="priceInr" label="Ticket price (INR)" type="number" min={0} defaultValue={0} required/><Field name="audience" label="Audience / pregnancy stage" required/></ActionForm></Card>}</div>}</Status>}
const serviceLabels = {
  garbh: 'Garbh Sanskar & Coaching',
  yoga: 'Pregnancy Yoga',
  nutrition: 'Pregnancy Nutrition',
  psych: 'Psychological Support',
  mental: 'Mental Wellness',
  guidance: 'Pregnancy Guidance',
  lactation: 'Lactation',
}

export function ExpertProfileEditor({ profile, onSave, compact = false }) {
  const [accepting, setAccepting] = useState(null)
  const approved = profile.verification.status === 'approved'
  const openForBookings = accepting ?? profile.accepting

  return (
    <ActionForm
      label="Save profile"
      revealSubmitOnEdit={compact}
      onSubmit={form => call('/expert/profile', {
        headline: form.get('headline'),
        languages: String(form.get('languages')).split(',').map(language => language.trim()).filter(Boolean),
        bio: form.get('bio'),
        ...(!compact ? { city: form.get('city'), photoUrl: form.get('photoUrl') } : {}),
        ...(approved && accepting !== null ? { accepting } : {}),
      }, 'PUT')}
      onDone={onSave}
    >
      <div className="workspace-field-grid">
        <Field name="headline" label="Headline" defaultValue={profile.headline}/>
        <Field name="languages" label="Languages (comma separated)" defaultValue={profile.languages?.join(', ')}/>
      </div>
      <Field label="Bio (shown to mothers)">
        <textarea name="bio" rows={3} defaultValue={profile.bio}/>
      </Field>
      {!compact && <div className="workspace-field-grid">
        <Field name="city" label="City" defaultValue={profile.city}/>
        <Field name="photoUrl" label="Public photo URL" defaultValue={profile.photoUrl}/>
      </div>}
      {approved && !compact && <Toggle label="Accepting bookings" checked={openForBookings} onChange={setAccepting}/>}
    </ActionForm>
  )
}

export function ExpertServiceEditor({ profile, services, onSave }) {
  const selected = profile.serviceTypes?.length ? profile.serviceTypes : Object.keys(serviceLabels)
  const approved = profile.verification.status === 'approved'

  return (
    <div className="care-stack">
      {services.map(service => (
        <div key={service._id} className="workspace-service-row">
          <L as="strong">{service.title}</L>
          <span>{service.durationMin} min</span>
          <span>{money(service.priceInr)}</span>
        </div>
      ))}
      {!approved && (
        <>
          {profile.serviceTypes?.map(type => <L as="div" key={type} className="workspace-service-row">{serviceLabels[type] || type}</L>)}
          <L as="p" className="care-subtle">You can add session prices and durations after admin approval.</L>
        </>
      )}
      {approved && (
        <ActionForm
          label="Add service"
          onSubmit={form => post('/expert/services', {
            type: form.get('type'),
            title: form.get('title'),
            durationMin: Number(form.get('durationMin')),
            priceInr: Number(form.get('priceInr')),
          })}
          onDone={onSave}
        >
          <Field name="title" label="Session title" required/>
          <Field label="Service">
            <select name="type">{selected.map(type => <L as="option" value={type} key={type}>{serviceLabels[type] || type}</L>)}</select>
          </Field>
          <div className="workspace-field-grid">
            <Field label="Duration in minutes" name="durationMin" type="number" min={15} max={120} defaultValue={45} required/>
            <Field label="Price (INR)" name="priceInr" type="number" min={500} max={3000} defaultValue={1200} required/>
          </div>
        </ActionForm>
      )}
    </div>
  )
}
export function ExpertProfile() {
  const resource = useData('/expert/profile', 15000)
  return <Status resource={resource}>{({profile, services})=>(
    <div className="care-stack">
      <Card title="Application status" action={<Badge>{profile.verification.status}</Badge>}>
        {profile.verification.reason && <L as="p">{profile.verification.reason}</L>}
        <L as="button" type="button" onClick={resource.reload}>Refresh approval status</L>
      </Card>
      <ApplicationPanel onUpdate={resource.reload}/>
      <Card title="Public profile"><ExpertProfileEditor profile={profile} onSave={resource.reload}/></Card>
      {profile.verification.status === 'approved' && <Card title="Your services"><ExpertServiceEditor profile={profile} services={services} onSave={resource.reload}/></Card>}
    </div>
  )}</Status>
}

export {ExpertApplication as ExpertApply} from './ExpertOnboarding.jsx'

function GoogleCalendar({readOnly=false}={}) {
 const resource = useData('/expert/google/status')
 const [error,setError] = useState('')
 const [busy,setBusy] = useState(false)
 async function update(disconnect) {
  setError('')
  setBusy(true)
  try {
   if (disconnect) {
    await post('/expert/google/disconnect', {})
    resource.reload()
   } else {
    const data = await get('/expert/google/connect')
    window.location.assign(data.url)
   }
  } catch (error) {
   setError(error.message)
  } finally {
   setBusy(false)
  }
 }
 return <Status resource={resource}>{calendar=><Card title="Google Calendar">
  <L as="p">{calendar.canCreateMeet
    ? 'Meet is connected. Confirmed sessions are added to your primary calendar, and Garbhika emails the join link.'
    : readOnly ? (calendar.connected ? 'Google Calendar is connected.' : 'Google Calendar is disconnected.')
    : 'Connect your primary Google Calendar and grant event access so Garbhika can create Meet links for booked sessions.'}</L>
  {!readOnly&&<div className="care-actions">
   <L as="button" type="button" disabled={busy} onClick={()=>update(false)}>{calendar.connected?'Reconnect Google Calendar':'Connect Google Calendar'}</L>
   {calendar.connected&&<L as="button" type="button" disabled={busy} onClick={()=>update(true)}>Disconnect calendar</L>}
  </div>}
  {error&&<L as="p" role="alert" className="care-error">{error}</L>}
 </Card>}</Status>
}
