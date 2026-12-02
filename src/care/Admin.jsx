import {approvalState} from './verification.js'
import {L} from '../i18n/Locale.jsx'
import {CredentialReview} from './AdvancedCare.jsx'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { get,post } from '../api/client.js'
import { call,checkout } from './api.js'
import { useData,Status,Card,Field,Select,Toggle,Empty,Badge,Modal,ActionForm,Table,fmt,money } from './ui.jsx'
import AdminBookingForm from './AdminBookingForm.jsx'
import { DocumentLink } from './Messages.jsx'
const serviceNames={garbh:'Garbh Sanskar & Coaching',yoga:'Pregnancy Yoga',nutrition:'Pregnancy Nutrition',psych:'Psychological Support',mental:'Mental Wellness',guidance:'Pregnancy Guidance',lactation:'Lactation'}
export default function AdminView({view,go}) {
 const paths={overview:'/admin/care/overview',experts:'/admin/care/experts?limit=100',bookings:'/admin/care/bookings',users:'/admin/care/users',payments:'/admin/care/payments',inquiries:'/admin/care/inquiries',moderation:'/admin/care/moderation',settings:'/admin/care/settings',groups:'/admin/care/groups',payouts:'/admin/care/payouts',audit:'/admin/care/audit'}
 const r=useData(paths[view]),[modal,setModal]=useState(null),[expertFilter,setExpertFilter]=useState('pending'),user=useSelector(s=>s.auth.user)
 const close=()=>setModal(null),done=()=>{close();r.reload()}
 return <><Status resource={r}>{d=>{
 if(view==='overview')return <div className="care-stack"><div className="care-grid">{[['Active mothers',d.mothers],['Approved experts',d.experts],['Sessions',d.sessions],['Gross payments',money(d.gmv)]].map(([label,v])=><Card key={label} title={label}><div className="care-stat">{v}</div></Card>)}</div><Card title="Action queue">{[['Expert applications',d.pendingExperts,'experts'],['Session requests',d.pendingRequests,'bookings'],['Refunds pending',d.refunds,'payments'],['Reported reviews',d.reportedReviews,'moderation']].map(([label,n,to])=><div key={to} className="care-row"><L as="button" onClick={()=>go(to)}>{label} · {n}</L></div>)}</Card></div>
 if(view==='experts'){
  const filters=[['pending','Pending review'],['approved','Verified experts'],['changes','Changes requested / rejected']]
  const matches=e=>expertFilter==='pending'?e.verification.status==='pending':expertFilter==='approved'?e.verification.status==='approved':['more_info','rejected'].includes(e.verification.status)
  const items=d.items.filter(matches)
  const count=key=>d.items.filter(e=>key==='pending'?e.verification.status==='pending':key==='approved'?e.verification.status==='approved':['more_info','rejected'].includes(e.verification.status)).length
  return <div className="care-stack"><div className="care-chips" role="tablist" aria-label="Expert application status">{filters.map(([key,label])=><L as="button" key={key} role="tab" aria-selected={expertFilter===key} className={expertFilter===key?'selected':''} onClick={()=>setExpertFilter(key)}>{label} · {count(key)}</L>)}</div><Card title={filters.find(([key])=>key===expertFilter)?.[1]}><Table items={items} columns={[["user","Expert",e=><L as="button" className="expert-detail-link" onClick={()=>setModal({type:'expertDetails',item:e})}>{e.user?.name||'—'}</L>],["serviceTypes","Selected services",e=>(e.serviceTypes||[]).map(x=>serviceNames[x]||x).join(', ')||'Legacy profile'],["headline","Role"],["city","City"],["verification","Verdict",e=><Badge>{e.verification.status}</Badge>],["verification","Reviewed",e=>e.verification.reviewedAt?`${e.verification.reviewedBy?.name||e.verification.reviewedBy?.email||'Admin'} · ${fmt(e.verification.reviewedAt)}`:'Awaiting decision'],["verification","Reason",e=>e.verification.reason||'—']]} actions={e=>e.verification.status==='pending'?<L as="button" onClick={()=>setModal({type:'verification',item:e})}>Review credentials</L>:<L as="button" onClick={()=>setModal({type:'reopen',item:e})}>Reopen review</L>}/>{!items.length&&<Empty>{expertFilter==='pending'?'No applications need a decision.':expertFilter==='approved'?'No verified experts yet.':'No changes requested or rejected applications.'}</Empty>}</Card></div>
 }
 if(view==='bookings'||view==='payments')return <Card title={view==='payments'?'Payments & refunds':'All bookings'} action={view==='bookings'&&<L as="button" className="primary" onClick={()=>setModal({type:'createBooking'})}>Book for a customer</L>}><Table items={d.items} columns={[['createdAt','Created',b=>fmt(b.createdAt)],['mother','Mother',b=>b.mother?.name||b.name],['expert','Expert',b=>b.expert?.name||b.expertName],['startAt','Session',b=>fmt(b.startAt||b.preferredDate)],['status','Status',b=><Badge>{b.status}</Badge>],['payment','Payment',b=>`${b.payment?.kind||'Legacy'} · ${money(b.payment?.amount)} · ${b.payment?.status||'—'}`]]} actions={b=><>{b.payment?.captured&&!b.payment?.refunded&&<L as="button" onClick={()=>setModal({type:'refund',item:b})}>Refund</L>}{view==='bookings'&&b.status==='confirmed'&&<L as="button" onClick={()=>setModal({type:'reassign',item:b})}>Reassign</L>}{view==='bookings'&&['held','confirmed','requested','proposed'].includes(b.status)&&<L as="button" onClick={()=>setModal({type:'cancelBooking',item:b})}>Cancel appointment</L>}{view==='bookings'&&b.status==='held'&&b.payment?.kind==='paid'&&!b.payment?.captured&&<L as="button" onClick={async()=>{const cfg=await get('/care/config');await checkout({booking:b,keyId:cfg.keyId,mock:cfg.mockPayments});r.reload()}}>Complete payment</L>}</>}/></Card>
 if(view==='users')return <Card title="Users (operational metadata)"><Table items={d.items} columns={[['name','Name'],['email','Email'],['role','Role'],['status','Status',u=><Badge>{u.status||'active'}</Badge>]]} actions={u=>u._id!==user.id&&<L as="button" onClick={()=>setModal({type:'user',item:u})}>{u.status==='suspended'?'Reactivate':'Suspend'}</L>}/></Card>
 if(view==='inquiries')return <Card title="Inquiries"><Table items={d.items} columns={[['name','Name'],['email','Email'],['topic','Topic'],['message','Message'],['status','Status']]} actions={x=><L as="button" onClick={()=>setModal({type:'inquiry',item:x})}>Update status</L>}/></Card>
 if(view==='moderation')return <div className="care-stack"><Card title="Reported reviews">{d.reviews.map(x=><div className="care-row" key={x._id}><L as="strong">{x.mother?.name} → {x.expert?.name}</L><L as="p" translate="no">{x.text}</L><L as="p">Report: {x.reportReason}</L><L as="button" onClick={()=>setModal({type:'review',item:x})}>Moderate</L></div>)}{!d.reviews.length&&<Empty>No reported reviews.</Empty>}</Card><Card title="Reported messages">{d.messages.map(x=><div className="care-row" key={x._id}><L as="p">Reported {fmt(x.createdAt)}</L><L as="button" onClick={()=>setModal({type:'message',item:x})}>Review reported content</L></div>)}{!d.messages.length&&<Empty>No reported messages.</Empty>}</Card></div>
 if(view==='groups')return <Card title="Group sessions"><Table items={d.items} columns={[['title','Title'],['host','Expert',g=>g.host?.name],['startAt','Starts',g=>fmt(g.startAt)],['status','Status'],['capacity','Capacity']]} actions={g=>g.status==='review'&&<L as="button" onClick={()=>setModal({type:'group',item:g})}>Review</L>}/></Card>
 if(view==='payouts')return <Card title="Expert payout batches"><Table items={d.items} columns={[['expert','Expert',p=>p.expert?.name],['gross','Gross',p=>money(p.gross)],['fee','Fee',p=>money(p.fee)],['tds','TDS',p=>money(p.tds)],['net','Net',p=>money(p.net)],['status','Status'],['utr','UTR']]} actions={p=>p.status==='pending'&&user.role==='superadmin'&&<L as="button" onClick={()=>setModal({type:'payout',item:p})}>Record bank transfer</L>}/><L as="p" className="care-subtle">Record a completed transfer only after checking bank processing. A UTR is required.</L></Card>
 if(view==='audit')return <Card title="Audit history"><Table items={d.items} columns={[['createdAt','Time',a=>fmt(a.createdAt)],['actorEmail','Actor'],['action','Action'],['resourceId','Target'],['details','Reason',a=>a.details?.reason||'—']]}/></Card>
 if(view==='settings')return <div className="care-stack"><Card title="Membership policies"><Table items={Object.entries(d.plans).map(([id,p])=>({_id:id,...p}))} columns={[['name','Plan'],['price','Monthly price',p=>money(p.price)],['credits','Session credits']]}/><L as="p">Session credits reset at renewal. Free cancellation is available at least 12 hours before start.</L></Card><Card title="Operational settings">{d.items.map(x=><L as="p" key={x._id}>{x.key}: {String(x.value)}</L>)}{user.role==='superadmin'?<ActionForm label="Update setting" onSubmit={f=>call('/admin/care/settings',{key:f.get('key'),value:f.get('value')},'PUT')} onDone={r.reload}><Field label="Setting"><select name="key"><L as="option" value="payoutTdsPct">TDS percentage (set with your accountant)</L><L as="option" value="supportEmail">Support email</L></select></Field><Field name="value" label="Value" required/></ActionForm>:<L as="p">Superadmin access is required to change settings.</L>}</Card><Card title="Care-plan templates">{d.templates.map(t=><L as="p" key={t._id}>{t.title} · {t.category}</L>)}<ActionForm label="Add template" onSubmit={f=>post('/admin/care/templates',{title:f.get('title'),category:f.get('category'),frequency:'daily'})} onDone={r.reload}><Field name="title" label="Template task" required/><Field label="Category"><select name="category">{['Nutrition','Movement','Mind'].map(x=><L as="option" key={x}>{x}</L>)}</select></Field></ActionForm></Card></div>
 return null
 }}</Status>{modal&&<Modal title={{createBooking:'Book for a customer',expertDetails:'Expert details',cancelBooking:'Cancel appointment and refund',verification:'Expert verification',reopen:'Reopen application review',refund:'Issue a refund',reassign:'Reassign session',user:'Update account status',inquiry:'Inquiry status',review:'Review moderation',group:'Group-session approval',payout:'Record completed payout',message:'Reported message review'}[modal.type]} close={close} wide={modal.type==='createBooking'||modal.type==='expertDetails'}>
 {modal.type==='createBooking'?<AdminBookingForm onDone={done}/>:modal.type==='expertDetails'?<ExpertDetails item={modal.item}/>:modal.type==='verification'?<Verification item={modal.item} onDone={done}/>:modal.type==='reopen'?<ActionForm label="Reopen application review" onDone={done} onSubmit={f=>call(`/admin/experts/${modal.item._id}/verification`,{status:'pending',reason:f.get('reason')},'PATCH')}><L as="p">The previous verdict remains in the audit history. The expert returns to Pending review.</L><Field label="Reason for reopening" name="reason" required minLength={3}/></ActionForm>:modal.type==='message'?<ReportedMessage item={modal.item}/>:<ActionForm label="Confirm action" onDone={done} onSubmit={f=>{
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
function ExpertDetails({item}){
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
  <CredentialReview expertId={item._id} renderDocument={doc=><DocumentLink id={doc.documentId} name="Open document"/>}/>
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
