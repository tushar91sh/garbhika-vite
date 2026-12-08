import {approvalState} from './verification.js'
import {L} from '../i18n/Locale.jsx'
import {CredentialReview} from './AdvancedCare.jsx'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { get,post } from '../api/client.js'
import { call,checkout } from './api.js'
import { useData,Status,Card,Field,Select,Toggle,Empty,Badge,Modal,ActionForm,Table,fmt,money,CareIcon,DateCell,CellText,PaymentCell,readableStatus } from './ui.jsx'
import AdminBookingForm from './AdminBookingForm.jsx'
import { DocumentLink } from './Messages.jsx'
const auditActions={
 'expert.application.submitted':'Expert application submitted',
 'credential.submitted':'Credential document submitted',
 'expert.verification':'Expert application reviewed',
 'refund.approved':'Refund approved', 'refund.denied':'Refund declined',
 'refund.after_payout':'Refund reviewed after payout', 'group.review':'Group session reviewed',
 'payout.paid':'Expert payout recorded', 'reported_message.read':'Reported message reviewed',
 'review.moderate':'Review moderated', 'booking.created':'Booking created',
 'booking.cancelled':'Booking cancelled', 'booking.reassigned':'Booking reassigned',
}
const auditActionLabel=value=>auditActions[value]||String(value||'Activity').split(/[._]+/).filter(Boolean).map(word=>word[0].toUpperCase()+word.slice(1)).join(' ')
const serviceNames={garbh:'Garbh Sanskar & Coaching',yoga:'Pregnancy Yoga',nutrition:'Pregnancy Nutrition',psych:'Psychological Support',mental:'Mental Wellness',guidance:'Pregnancy Guidance',lactation:'Lactation'}
export default function AdminView({view,go}) {
 const paths={team:'/admin/staff',overview:'/admin/care/overview',experts:'/admin/care/experts?limit=100',bookings:'/admin/care/bookings',users:'/admin/care/users',payments:'/admin/care/payments',inquiries:'/admin/care/inquiries',moderation:'/admin/care/moderation',settings:'/admin/care/settings',groups:'/admin/care/groups',payouts:'/admin/care/payouts',audit:'/admin/care/audit'}
 const r=useData(paths[view]),[modal,setModal]=useState(null),[expertFilter,setExpertFilter]=useState('pending'),user=useSelector(s=>s.auth.user)
 const grants=new Set(user?.adminPermissions||[])
 const implies={'experts.review':['experts.read'],'bookings.manage':['bookings.read'],'users.manage':['users.read'],'payments.refund':['payments.read'],'inquiries.manage':['inquiries.read'],'moderation.manage':['moderation.read'],'groups.manage':['groups.read']}
 const can=permission=>user?.role!=='staff'||grants.has(permission)||Object.entries(implies).some(([grant,includes])=>grants.has(grant)&&includes.includes(permission))
 const close=()=>setModal(null),done=()=>{close();r.reload()}
 return <><Status resource={r}>{d=>{
 if(view==='team')return <StaffManagement data={d} reload={r.reload}/>
 if(view==='overview')return <div className="care-stack">
  <div className="care-metrics care-metrics-admin">{[
   ['Active mothers',d.mothers,'group'],['Approved experts',d.experts,'verified'],
   ['Sessions',d.sessions,'event'],['Gross payments',money(d.gmv),'payments'],
  ].map(([label,value,icon])=><Card key={label} title={label} className="care-metric" action={<span className="care-session-icon"><CareIcon>{icon}</CareIcon></span>}>
   <div className="care-stat">{value??'—'}</div>
  </Card>)}</div>
  <Card title="Action queue" className="care-record-card">
   <div className="care-admin-queue">{[
    ['Expert applications',d.pendingExperts,'experts','how_to_reg'],
    ['Session requests',d.pendingRequests,'bookings','inbox'],
    ['Refunds pending',d.refunds,'payments','payments'],
    ['Reported reviews',d.reportedReviews,'moderation','flag'],
   ].map(([label,count,target,icon])=><button key={target} type="button" onClick={()=>go(target)}>
    <span className="care-session-icon"><CareIcon>{icon}</CareIcon></span>
    <L>{label}</L><strong>{count??'—'}</strong><CareIcon>arrow_forward</CareIcon>
   </button>)}</div>
  </Card>
 </div>
 if(view==='experts'){
  const filters=[['pending','Pending review'],['approved','Verified experts'],['changes','Changes requested / rejected']]
  const byStatus={pending:[],approved:[],changes:[]}
  for(const expert of d.items){
   const status=expert.verification.status
   if(status==='pending'||status==='approved')byStatus[status].push(expert)
   else if(['more_info','rejected'].includes(status))byStatus.changes.push(expert)
  }
  const empty={
   pending:'No applications need a decision.',
   approved:'No verified experts yet.',
   changes:'No changes requested or rejected applications.',
  }
  return <Card title={filters.find(([key])=>key===expertFilter)?.[1]} className="care-record-card">
   <div className="care-record-toolbar">
    <div className="care-filter-group" role="tablist" aria-label="Expert application status">
     {filters.map(([key,label])=><L as="button" type="button" key={key} role="tab" aria-selected={expertFilter===key} onClick={()=>setExpertFilter(key)}>
      {label}<span className="care-filter-count">{byStatus[key].length}</span>
     </L>)}
    </div>
   </div>
   <Table label="Expert applications" items={byStatus[expertFilter]} empty={empty[expertFilter]} columns={[
    ['user','Expert',e=><div className="care-person-cell">
     <span className="care-person-avatar" aria-hidden="true">{(e.user?.name||'').trim().split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase()||'—'}</span>
     <div className="care-cell-text"><L as="button" type="button" className="care-text-action" onClick={()=>setModal({type:'expertDetails',item:e,canReview:can('experts.review')})}>{e.user?.name||'—'}</L>{e.headline&&<small>{e.headline}</small>}</div>
    </div>],
    ['serviceTypes','Selected services',e=>e.serviceTypes?.length?<ul className="care-cell-tags">{e.serviceTypes.map(service=><L as="li" key={service}>{serviceNames[service]||service}</L>)}</ul>:<L className="care-cell-muted">Legacy profile</L>],
    ['city','City'],
    ['status','Verdict',e=><Badge>{e.verification.status}</Badge>],
    ['reviewedAt','Reviewed',e=>e.verification.reviewedAt?<div className="care-review-cell"><DateCell value={e.verification.reviewedAt}/><small>{e.verification.reviewedBy?.name||e.verification.reviewedBy?.email||'Admin'}</small></div>:<L className="care-cell-muted">Awaiting decision</L>],
    ['reason','Reason',e=>e.verification.reason||'—'],
   ]} actions={e=>!can('experts.review')?null:e.verification.status==='pending'
    ?<L as="button" onClick={()=>setModal({type:'verification',item:e})}>Review credentials</L>
    :<L as="button" onClick={()=>setModal({type:'reopen',item:e})}>Reopen review</L>}/>
  </Card>
 }
 if(view==='bookings'||view==='payments'){
  const isBookings=view==='bookings'
  const title=isBookings?'All bookings':'Payments & refunds'
  const completePayment=async booking=>{
   const config=await get('/care/config')
   await checkout({booking,keyId:config.keyId,mock:config.mockPayments})
   r.reload()
  }
  return <Card title={title} className="care-record-card" action={isBookings&&can('bookings.manage')&&<L as="button" className="primary" onClick={()=>setModal({type:'createBooking'})}><CareIcon>add</CareIcon>Book for a customer</L>}>
   <Table label={title} items={d.items} columns={[
    ['createdAt','Created',booking=><DateCell value={booking.createdAt}/>],
    ['mother','Mother',booking=><CellText>{booking.mother?.name||booking.name}</CellText>],
    ['expert','Expert',booking=>booking.expert?.name||booking.expertName],
    ['startAt','Session',booking=><DateCell value={booking.startAt||booking.preferredDate} empty="Awaiting a time"/>],
    ['status','Status',booking=><Badge>{booking.status}</Badge>],
    ['payment','Payment',booking=><PaymentCell payment={booking.payment}/>],
   ]} actions={booking=>{
    const options=[
     can('payments.refund')&&booking.payment?.captured&&!booking.payment?.refunded&&['Refund',()=>setModal({type:'refund',item:booking})],
     isBookings&&can('bookings.manage')&&booking.status==='confirmed'&&['Reassign',()=>setModal({type:'reassign',item:booking})],
     isBookings&&can('bookings.manage')&&['held','confirmed','requested','proposed'].includes(booking.status)&&['Cancel appointment',()=>setModal({type:'cancelBooking',item:booking})],
     isBookings&&can('bookings.manage')&&booking.status==='held'&&booking.payment?.kind==='paid'&&!booking.payment?.captured&&['Complete payment',()=>completePayment(booking)],
    ].filter(Boolean)
    if(!options.length)return null
    if(options.length===1)return <L as="button" type="button" onClick={options[0][1]}>{options[0][0]}</L>
    return <details className="care-row-menu" name="booking-actions"><summary><L>Manage</L><CareIcon>expand_more</CareIcon></summary><div>
     {options.map(([label,run])=><L as="button" type="button" key={label} onClick={event=>{
      const disclosure=event.currentTarget.closest('details')
      disclosure.open=false
      disclosure.querySelector('summary')?.focus()
      run()
     }}>{label}</L>)}
    </div></details>
   }}/>
  </Card>
 }
 if(view==='users')return <Card title="Users" className="care-record-card"><Table label="Users" items={d.items} columns={[
  ['name','Name',account=><CellText>{account.name}</CellText>],
  ['email','Email'],
  ['role','Role',account=><L>{readableStatus(account.role)}</L>],
  ['status','Status',account=><Badge>{account.status||'active'}</Badge>],
 ]} actions={account=>can('users.manage')&&account._id!==user.id&&<L as="button" onClick={()=>setModal({type:'user',item:account})}>{account.status==='suspended'?'Reactivate':'Suspend'}</L>}/></Card>
 if(view==='inquiries')return <Card title="Inquiries"><Table label="Inquiries" items={d.items} columns={[['name','Name'],['email','Email'],['topic','Topic'],['message','Message'],['status','Status',row=><Badge>{row.status}</Badge>]]} actions={x=>can('inquiries.manage')&&<L as="button" onClick={()=>setModal({type:'inquiry',item:x})}>Update status</L>}/></Card>
 if(view==='moderation')return <div className="care-stack"><Card title="Reported reviews">{d.reviews.map(x=><div className="care-row" key={x._id}><L as="strong">{x.mother?.name} → {x.expert?.name}</L><L as="p" translate="no">{x.text}</L><L as="p">Report: {x.reportReason}</L>{can('moderation.manage')&&<L as="button" onClick={()=>setModal({type:'review',item:x})}>Moderate</L>}</div>)}{!d.reviews.length&&<Empty>No reported reviews.</Empty>}</Card><Card title="Reported messages">{d.messages.map(x=><div className="care-row" key={x._id}><L as="p">Reported {fmt(x.createdAt)}</L><L as="button" onClick={()=>setModal({type:'message',item:x})}>Review reported content</L></div>)}{!d.messages.length&&<Empty>No reported messages.</Empty>}</Card></div>
 if(view==='groups')return <Card title="Group sessions"><Table label="Group sessions" items={d.items} columns={[['title','Title'],['host','Expert',g=>g.host?.name],['startAt','Starts',g=><DateCell value={g.startAt}/>],['status','Status',row=><Badge>{row.status}</Badge>],['capacity','Capacity']]} actions={g=>can('groups.manage')&&g.status==='review'&&<L as="button" onClick={()=>setModal({type:'group',item:g})}>Review</L>}/></Card>
 if(view==='payouts')return <Card title="Expert payout batches"><Table label="Expert payout batches" items={d.items} columns={[['expert','Expert',p=>p.expert?.name],['gross','Gross',p=>money(p.gross)],['fee','Fee',p=>money(p.fee)],['tds','TDS',p=>money(p.tds)],['net','Net',p=>money(p.net)],['status','Status',row=><Badge>{row.status}</Badge>],['utr','UTR']]} actions={p=>p.status==='pending'&&user.role==='superadmin'&&<L as="button" onClick={()=>setModal({type:'payout',item:p})}>Record bank transfer</L>}/><L as="p" className="care-subtle">Record a completed transfer only after checking bank processing. A UTR is required.</L></Card>
if(view==='audit')return <Card title="Audit history"><Table label="Audit history" items={d.items} columns={[['createdAt','Time',a=><DateCell value={a.createdAt}/>],['actorEmail','Actor'],['action','Action',a=>auditActionLabel(a.action)],['resourceId','Target',a=>a.resourceId?'Related record':'—'],['details','Reason',a=>a.details?.reason||'—']]}/></Card>
 if(view==='settings')return <div className="care-stack"><Card title="Membership policies"><Table items={Object.entries(d.plans).map(([id,p])=>({_id:id,...p}))} columns={[['name','Plan'],['price','Monthly price',p=>money(p.price)],['credits','Session credits']]}/><L as="p">Session credits reset at renewal. Free cancellation is available at least 12 hours before start.</L></Card><Card title="Operational settings">{d.items.map(x=><L as="p" key={x._id}>{x.key}: {String(x.value)}</L>)}{user.role==='superadmin'?<ActionForm label="Update setting" onSubmit={f=>call('/admin/care/settings',{key:f.get('key'),value:f.get('value')},'PUT')} onDone={r.reload}><Field label="Setting"><select name="key"><L as="option" value="payoutTdsPct">TDS percentage (set with your accountant)</L><L as="option" value="supportEmail">Support email</L></select></Field><Field name="value" label="Value" required/></ActionForm>:<L as="p">Superadmin access is required to change settings.</L>}</Card><Card title="Care-plan templates">{d.templates.map(t=><L as="p" key={t._id}>{t.title} · {t.category}</L>)}{user.role!=='staff'?<ActionForm label="Add template" onSubmit={f=>post('/admin/care/templates',{title:f.get('title'),category:f.get('category'),frequency:'daily'})} onDone={r.reload}><Field name="title" label="Template task" required/><Field label="Category"><select name="category">{['Nutrition','Movement','Mind'].map(x=><L as="option" key={x}>{x}</L>)}</select></Field></ActionForm>:<L as="p">Administrator access is required to add care-plan templates.</L>}</Card></div>
 return null
 }}</Status>{modal&&<Modal title={{createBooking:'Book for a customer',expertDetails:'Expert details',cancelBooking:'Cancel appointment and refund',verification:'Expert verification',reopen:'Reopen application review',refund:'Issue a refund',reassign:'Reassign session',user:'Update account status',inquiry:'Inquiry status',review:'Review moderation',group:'Group-session approval',payout:'Record completed payout',message:'Reported message review'}[modal.type]} close={close} wide={modal.type==='expertDetails'||modal.type==='verification'} booking={modal.type==='createBooking'}>
 {modal.type==='createBooking'?<AdminBookingForm onDone={done}/>:modal.type==='expertDetails'?<ExpertDetails item={modal.item} canReview={modal.canReview}/>:modal.type==='verification'?<Verification item={modal.item} onDone={done}/>:modal.type==='reopen'?<ActionForm label="Reopen application review" onDone={done} onSubmit={f=>call(`/admin/experts/${modal.item._id}/verification`,{status:'pending',reason:f.get('reason')},'PATCH')}><L as="p">The previous verdict remains in the audit history. The expert returns to Pending review.</L><Field label="Reason for reopening" name="reason" required minLength={3}/></ActionForm>:modal.type==='message'?<ReportedMessage item={modal.item}/>:<ActionForm label="Confirm action" onDone={done} onSubmit={f=>{
 const x=modal.item,reason=f.get('reason')
 if(modal.type==='refund')return post(`/admin/bookings/${x._id}/refund`,{fraction:Number(f.get('fraction')),reason})
 if(modal.type==='cancelBooking')return post(`/admin/bookings/${x._id}/cancel`,{reason})
 if(modal.type==='reassign')return post(`/admin/bookings/${x._id}/reassign`,{serviceId:f.get('serviceId'),reason})
 if(modal.type==='user')return call(`/admin/users/${x._id}/status`,{status:x.status==='suspended'?'active':'suspended',reason},'PATCH')
 if(modal.type==='inquiry')return call(`/admin/care/inquiries/${x._id}`,{status:f.get('status')},'PATCH')
 if(modal.type==='review')return call(`/admin/reviews/${x._id}`,{status:f.get('status'),reason},'PATCH')
 if(modal.type==='group')return call(`/admin/care/groups/${x._id}`,{status:f.get('status'),reason},'PATCH')
 if(modal.type==='payout')return post(`/admin/payouts/${x._id}/mark-paid`,{utr:f.get('utr')})
 }}>
 {modal.type==='cancelBooking'&&<L as="p">Admin cancellation cancels the appointment and issues a full refund when payment has been captured.</L>}
 {modal.type==='refund'&&<><L as="p">{money(modal.item.payment.amount)} · {modal.item.name}</L><Field label="Refund"><select name="fraction"><L as="option" value="1">Full refund / credit back</L><L as="option" value="0.5">50% refund</L></select></Field></>}
 {modal.type==='reassign'&&<ReplacementServices/>}
 {modal.type==='inquiry'&&<Field label="Status"><select name="status" defaultValue={modal.item.status}>{['new','in_progress','resolved'].map(s=><L as="option" key={s}>{s}</L>)}</select></Field>}
 {modal.type==='review'&&<Field label="Decision"><select name="status"><L as="option" value="visible">Keep review</L><L as="option" value="removed">Remove review</L></select></Field>}
 {modal.type==='group'&&<Field label="Decision"><select name="status"><L as="option" value="live">Approve & publish</L><L as="option" value="rejected">Reject</L></select></Field>}
 {modal.type==='payout'?<Field label="Bank transfer UTR" name="utr" minLength={5} required/>:modal.type!=='inquiry'&&<Field label="Reason" name="reason" required minLength={3}/>}
 </ActionForm>}
 </Modal>}</>
}
function ExpertDetails({item,canReview=true}){
 const status=item.verification?.status||'unknown',services=(item.serviceTypes||[]).map(x=>serviceNames[x]||x)
 return <div className="care-stack expert-details-view">
  <Card title="Professional profile">
   <div className="verification-summary">
    <div><span>Name</span><strong>{item.user?.name||'—'}</strong></div>
    <div><span>Email</span><strong>{item.user?.email||'—'}</strong></div>
    <div><span>Account status</span><strong>{item.user?.status||'—'}</strong></div>
    <div><span>Professional role</span><strong>{item.headline||'—'}</strong></div>
    <div><span>Registration</span><strong>{item.registration||'—'}</strong></div>
    <div><span>Experience</span><strong>{Number(item.yearsExp)||0} years</strong></div>
    <div><span>City</span><strong>{item.city||'—'}</strong></div>
    <div><span>Languages</span><strong>{item.languages?.join(', ')||'—'}</strong></div>
    <div><span>Application status</span><strong><Badge>{status}</Badge></strong></div>
    <div><span>Booking status</span><strong>{item.accepting?'Accepting bookings':'Not accepting bookings'}</strong></div>
    <div className="verification-summary-wide"><span>Services selected</span><strong>{services.join(', ')||'Legacy profile'}</strong></div>
   </div>
   {item.bio&&<div className="expert-details-bio"><span>Professional background</span><p>{item.bio}</p></div>}
  </Card>
  {canReview ? <CredentialReview expertId={item._id} renderDocument={doc=><DocumentLink id={doc.documentId} name="Open document"/>}/> : <Card title="Verification documents"><L as="p">Your access is limited to application details. Credential documents require expert-review access.</L></Card>}
  <Card title="Review history">
   <div className="verification-summary">
    <div><span>Reviewed by</span><strong>{item.verification?.reviewedBy?.name||item.verification?.reviewedBy?.email||'—'}</strong></div>
    <div><span>Reviewed at</span><strong>{item.verification?.reviewedAt?fmt(item.verification.reviewedAt):'Not reviewed yet'}</strong></div>
    <div className="verification-summary-wide"><span>Admin reason</span><strong>{item.verification?.reason||'—'}</strong></div>
   </div>
  </Card>
 </div>
}
function ReplacementServices(){const r=useData('/experts');return <Status resource={r}>{d=><Field label="Replacement expert/session"><select name="serviceId" required><L as="option" value="">Choose an expert offering the same service and duration</L>{d.items.flatMap(e=>e.services.map(s=><L as="option" value={s._id} key={s._id}>{e.user.name} · {s.title} · {s.durationMin} min</L>))}</select></Field>}</Status>}
function Verification({ item, onDone }) {
  const [reviewProfile, setReviewProfile] = useState(item)
  const [reviewAttested, setReviewAttested] = useState(false)
  const [decision, setDecision] = useState('')
  const user = useSelector(state => state.auth.user)
  const approval = approvalState(reviewProfile)
  const reasonRequired = ['more_info', 'rejected'].includes(decision)

  return <div className="care-stack verification-review">
    <Card title="Expert details">
      <div className="verification-summary">
        <div><span>Name</span><strong>{item.user?.name || '—'}</strong></div>
        <div><span>Email</span><strong>{item.user?.email || '—'}</strong></div>
        <div><span>Role</span><strong>{item.headline || '—'}</strong></div>
        <div><span>Registration</span><strong>{item.registration || '—'}</strong></div>
        <div><span>Experience</span><strong>{item.yearsExp || 0} years</strong></div>
        <div><span>City</span><strong>{item.city || '—'}</strong></div>
        <div><span>Languages</span><strong>{item.languages?.join(', ') || '—'}</strong></div>
        <div><span>Services applied for</span><strong>{(item.serviceTypes||[]).map(x=>serviceNames[x]||x).join(', ')||'Legacy profile'}</strong></div>
      </div>
      {item.bio && <p className="verification-bio">{item.bio}</p>}
    </Card>

    <CredentialReview expertId={item._id} renderDocument={doc => <DocumentLink id={doc.documentId} name="Open document"/>}/>

    <Card title="Review and decide">
      <p className="care-subtle">Open the documents above and compare them with the expert details. Then confirm your review and choose a verdict.</p>
      {approval.blockers.length > 0 && (
        <div className="verification-blockers" role="status">
          <strong>To approve, first resolve:</strong>
          <ul>{approval.blockers.map(blocker => <li key={blocker}>{blocker}</li>)}</ul>
        </div>
      )}
      <ActionForm
        label="Submit verdict"
        onDone={onDone}
        onSubmit={form => {
          if (!reviewAttested) throw new Error('Confirm that you reviewed the documents and verified the expert details.')
          if (!decision) throw new Error('Choose a verdict.')
          if (decision === 'approved' && !approval.canApprove) {
            throw new Error(approval.blockers.join(' '))
          }
          return call(`/admin/experts/${item._id}/verification`, {
            status: decision,
            reviewAttested,
            reason: form.get('reason'),
            ...(user.role === 'superadmin' ? {
              isCoach: form.get('isCoach') === 'on',
              commissionPct: Number(form.get('commissionPct')),
            } : {}),
          }, 'PATCH')
        }}
      >
        <label className="verification-attestation">
          <input type="checkbox" checked={reviewAttested} onChange={event => setReviewAttested(event.target.checked)}/>
          <span>I have reviewed all submitted documents and verified this expert’s details.</span>
        </label>
        <Field label="Verdict">
          <select value={decision} disabled={!reviewAttested} onChange={event => setDecision(event.target.value)}>
            <L as="option" value="">Choose a verdict</L>
            <L as="option" value="more_info">Request changes</L>
            <L as="option" value="rejected">Reject application</L>
            <L as="option" value="approved" disabled={!approval.canApprove}>Approve application</L>
          </select>
        </Field>
        {reasonRequired && <Field label={decision === 'rejected' ? 'Reason for rejection' : 'What must the expert change?'} name="reason" required minLength={3}/>}
        {user.role === 'superadmin' && <details className="verification-advanced">
          <summary>Advanced account settings</summary>
          <label><input type="checkbox" name="isCoach" defaultChecked={item.isCoach}/> Assign as a coach</label>
          <Field label="Commission">
            <select name="commissionPct" defaultValue={item.commissionPct}>
              <L as="option" value="20">20% standard</L>
              <L as="option" value="15">15% founding expert</L>
            </select>
          </Field>
        </details>}
        {decision === 'approved' && approval.canApprove && (
          <p className="verification-publish-note">Approval verifies the application. The expert appears in customer discovery only after completing their profile, adding a service, setting availability, and switching on bookings.</p>
        )}
      </ActionForm>
    </Card>
  </div>
}
function ReportedMessage({item}){const r=useData(`/admin/reported-messages/${item._id}`);return <Status resource={r}>{d=><L as="p" style={{whiteSpace:'pre-wrap'}}>{d.message.body}</L>}</Status>}


const permissionLabels={
 'overview.read':'View dashboard overview','experts.read':'View expert applications','experts.review':'Review expert applications and credentials',
 'bookings.read':'View bookings','bookings.manage':'Manage bookings','users.read':'View customer accounts','users.manage':'Manage customer account status',
 'payments.read':'View payment records','payments.refund':'Issue refunds','inquiries.read':'View inquiries','inquiries.manage':'Update inquiries',
 'moderation.read':'View reported content','moderation.manage':'Moderate reported content','groups.read':'View group sessions','groups.manage':'Review group sessions',
 'payouts.read':'View payout records','audit.read':'View audit history','settings.read':'View operational settings'
}
function PermissionChecks({permissions=[]}){return <fieldset className="care-stack" style={{border:'1px solid var(--care-border,#e8dfe8)',borderRadius:12,padding:16}}><legend>Choose permitted areas</legend>{Object.entries(permissionLabels).map(([key,label])=><label key={key} style={{display:'flex',gap:9,alignItems:'center',padding:'5px 0'}}><input type="checkbox" name="permissions" value={key} defaultChecked={permissions.includes(key)}/><span>{label}</span></label>)}</fieldset>}
function StaffManagement({data,reload}){
 const items=data.items||[],permissions=data.permissions||Object.keys(permissionLabels)
 return <div className="care-stack">
  <Card title="Add staff account"><L as="p">Staff members can sign in to the admin workspace. Give each person only the access needed for their work.</L><ActionForm label="Create staff account" onSubmit={async form=>{await post('/admin/staff',{name:form.get('name'),email:form.get('email'),username:form.get('username'),password:form.get('password'),permissions:form.getAll('permissions')})}} onDone={reload}><Field name="name" label="Full name" required minLength={2}/><Field name="email" label="Email address" type="email" required/><Field name="username" label="Login username" required minLength={3} maxLength={40}/><Field name="password" label="Temporary sign-in password" type="password" autoComplete="new-password" required minLength={8}/><PermissionChecks permissions={[]}/></ActionForm></Card>
  <Card title="Staff access">{!items.length?<Empty>No staff accounts yet.</Empty>:items.map(staff=><section className="care-row" key={staff._id} style={{padding:'16px 0',borderBottom:'1px solid var(--care-border,#e8dfe8)'}}><L as="strong">{staff.name}</L><L as="p">{staff.email} · @{staff.adminUsername} · {staff.status}</L><ActionForm label="Save access" onSubmit={async form=>{await call(`/admin/staff/${staff._id}`,{permissions:form.getAll('permissions'),status:form.get('status'),reason:form.get('reason')},'PATCH')}} onDone={reload}><PermissionChecks permissions={staff.adminPermissions||[]}/><Field label="Account status"><select name="status" defaultValue={staff.status}><option value="active">Active</option><option value="suspended">Suspended</option></select></Field><Field name="reason" label="Reason for access change" required minLength={3}/></ActionForm></section>)}</Card>
 </div>
}
