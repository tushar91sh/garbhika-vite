import {L} from '../i18n/Locale.jsx'
import { useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { get,post } from '../api/client.js'
import SlotOptions from './SlotOptions.jsx'
import { CompleteProfileNotice, needsMotherProfile } from './bookingProfile.jsx'
import { checkout } from './api.js'
import { useData,Status,Card,Field,Select,Toggle,Empty,fmt,money } from './ui.jsx'
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date())
const serviceNames={garbh:'Garbh Sanskar',yoga:'Pregnancy Yoga',nutrition:'Nutrition',psych:'Psychological Support',mental:'Mental Wellness',guidance:'Pregnancy Guidance',lactation:'Lactation'}
const windows=[['morning','Morning · 9 AM–12 PM'],['afternoon','Afternoon · 12 PM–4 PM'],['evening','Evening · 4 PM–8 PM']]

export default function BookingWizard({onDone}) {
 const user=useSelector(s=>s.auth.user)
 const bookingBlocked=needsMotherProfile(user)
 const experts=useData(bookingBlocked?null:'/experts?limit=100&includeAvailability=false'),membership=useData(user&&!bookingBlocked?'/me/membership':null)
 const [step,setStep]=useState(1),[serviceType,setType]=useState(''),[service,setService]=useState(null),[person,setPerson]=useState(null),[date,setDate]=useState(today()),[slots,setSlots]=useState([]),[start,setStart]=useState(''),[mode,setMode]=useState('instant'),[timeWindow,setTimeWindow]=useState(''),[reason,setReason]=useState(''),[acceptedTerms,setAcceptedTerms]=useState(false),[pay,setPay]=useState('paid'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState(null)
 const slotRequest=useRef(0)
 const allExperts=experts.data?.items||[]
 const paymentRequired=experts.data?.paymentRequired!==false
 const credits=membership.data?.profile?.credits||0
 const types=[...new Set(allExperts.flatMap(e=>(e.services||[]).map(s=>s.type).filter(Boolean)))]
 async function loadSlots(expertId=person?.user?._id,serviceId=service?._id,selectedDate=date){
  const request=++slotRequest.current
  setSlots([])
  if(!expertId||!serviceId||!selectedDate){setBusy(false);return}
  setBusy(true)
  setError('')
  try{
   const data=await get(`/experts/${expertId}/slots?serviceId=${serviceId}&from=${selectedDate}&to=${selectedDate}`)
   if(request===slotRequest.current)setSlots(data.items||[])
  }catch(error){
   if(request===slotRequest.current)setError(error.message)
  }finally{
   if(request===slotRequest.current)setBusy(false)
  }
 }
 async function chooseService(expert,selection){
  setService(selection)
  setPerson(expert)
  setStep(3)
  setStart('')
  setTimeWindow('')
  setError('')
  const nextMode=expert.bookingModes?.instant?'instant':'request'
  setMode(nextMode)
  if(nextMode==='instant')await loadSlots(expert.user._id,selection._id,date)
  else setSlots([])
 }
 function changeMode(next){
  setMode(next)
  setStart('')
  setTimeWindow('')
  setError('')
  if(next==='instant')loadSlots()
  else{
   slotRequest.current++
   setBusy(false)
   setSlots([])
  }
 }
 async function confirm(){if(reason.trim().length<3||!acceptedTerms){setError('Add a short booking reason and accept the booking terms.');return}if(mode==='instant'&&!start){setError('Choose an available time.');return}if(mode==='request'&&!timeWindow){setError('Choose a preferred time window.');return}setBusy(true);setError('');try{
   const data=await post('/bookings',{serviceId:service._id,mode,startAt:mode==='instant'?start:undefined,date,window:timeWindow,reason,acceptedTerms,paymentKind:pay})
   if(data.booking?.payment?.kind==='paid')await checkout(data)
   setResult(data.booking);setStep(5);membership.reload()
 }catch(e){setError(e.message)}finally{setBusy(false)}}
 const serviceExperts=allExperts.filter(e=>(e.services||[]).some(s=>s.type===serviceType))
 if(bookingBlocked)return <CompleteProfileNotice/>
 return <div className="care-stack booking-wizard"><nav className="booking-stepper" aria-label="Booking progress">{['Service','Expert','Time','Confirm'].map((x,i)=><div className={'booking-step '+(step===i+1?'current':step>i+1?'complete':'')} key={x} aria-current={step===i+1?'step':undefined}><span className="booking-step-number">{step>i+1?'✓':i+1}</span><span>{x}</span></div>)}</nav>
 {error&&<L as="p" role="alert" className="care-error">{error}</L>}
 {step===1&&<Card title="What support would you like?"><p className="care-subtle">Choose a service to see experts who offer it. Approved expert profiles appear below; booking opens once their service and availability are set up.</p><Status resource={experts}>{()=> <><div className="care-grid booking-options">{types.map(t=><L as="button" key={t} onClick={()=>{setType(t);setStep(2)}}>{serviceNames[t]||t}</L>)}</div>{!types.length&&<div className="care-stack booking-approved-list">{allExperts.length?allExperts.map(e=><Card key={e._id} title={e.user?.name||'Verified expert'}><L as="p">{e.headline||'Garbhika expert'} · Approved</L><L as="p" className="care-subtle">{e.services?.length?'Active services are being prepared for booking.':'No active service has been added yet. The expert must add a service before customers can book.'}</L>{e.unavailableReasons?.length>0&&<L as="p" className="care-subtle">Booking setup needed: {e.unavailableReasons.join(', ')}.</L>}</Card>):<Empty>No approved expert profiles are available yet. Refresh after an administrator approves an application.</Empty>}</div>}</>}</Status></Card>}
 {step===2&&<Card title="Choose your expert"><p className="care-subtle">Review each expert’s background, languages and booking setup.</p><div className="care-grid booking-experts">{serviceExperts.map(e=><Card key={e._id} title={e.user?.name||'Verified expert'}><L as="p">{e.headline||'Garbhika expert'}</L><L as="p">{(e.languages||[]).join(', ')||'Languages not listed'} · {e.yearsExp||0} years</L><L as="p">★ {Number(e.rating||0).toFixed(1)} ({e.reviewCount||0} reviews)</L>{e.unavailableReasons?.length>0&&<L as="p" className="care-subtle">Booking setup needed: {e.unavailableReasons.join(', ')}.</L>}{(e.services||[]).filter(s=>s.type===serviceType).map(s=><div className="care-row" key={s._id}><L as="p">{s.title} · {s.durationMin} min · {money(s.priceInr)}</L><L as="button" disabled={!e.bookable} title={!e.bookable?(e.unavailableReasons||[]).join(', '):undefined} onClick={()=>e.bookable&&chooseService(e,s)}>{e.bookable?'Choose session':'Setup required'}</L></div>)}</Card>)}{!serviceExperts.length&&<Empty>No approved experts currently offer this service.</Empty>}</div></Card>}
 {step===3&&<Card className="booking-time-card" title={'Choose a time with '+(person?.user?.name||'your expert')}>
 <div className="booking-date-options">
  <Field label="Appointment date" type="date" min={today()} value={date} onChange={event=>{setDate(event.target.value);setStart('');if(mode==='instant')loadSlots(undefined,undefined,event.target.value)}}/>
  {(person?.bookingModes?.instant&&person?.bookingModes?.request)&&<Select label="Booking option" value={mode} onChange={e=>changeMode(e.target.value)} options={[{value:'instant',label:'Book an available slot'},{value:'request',label:'Request a preferred time'}]}/>}
 </div>
 {mode==='instant'?<SlotOptions slots={slots} value={start} onSelect={setStart} busy={busy} empty={date?'No open times on this date. Choose another date.':'Select a date to view available times.'}/>
  :<><Select label="Preferred time window" value={timeWindow} onChange={e=>setTimeWindow(e.target.value)} options={[{value:'',label:'Choose a time window'},...windows.map(([value,label])=>({value,label}))]}/><L as="p" className="care-subtle">The expert can confirm your request or suggest another time.</L></>}
 <Field label="Reason for booking (required)"><textarea required minLength={3} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Briefly tell the expert what support you are looking for."/></Field>
 <label className="booking-terms"><input type="checkbox" checked={acceptedTerms} onChange={e=>setAcceptedTerms(e.target.checked)} required/><span>I accept the <Link to="/terms-of-service">booking terms</Link>, <Link to="/terms-of-service">cancellation policy</Link> and <Link to="/privacy-policy">privacy policy</Link>.</span></label>
 <div className="booking-wizard-actions"><L as="button" className="booking-back" onClick={()=>{slotRequest.current++;setBusy(false);setError('');setStep(2)}}>← Back</L><L as="button" className="primary" disabled={busy||!date||(mode==='instant'&&!start)||(mode==='request'&&!timeWindow)||reason.trim().length<3||!acceptedTerms} onClick={()=>{setPay(paymentRequired&&credits>0?'credit':'paid');setStep(4)}}>{busy?'Loading…':'Continue'}</L></div></Card>}
 {step===4&&<Card title="Review and confirm" className="booking-time-card">
  <dl className="booking-summary-grid">
   <div><L as="dt">Service</L><dd>{service.title} · {service.durationMin} min</dd></div>
   <div><L as="dt">Expert</L><dd>{person.user.name}</dd></div>
   <div><L as="dt">Appointment</L><dd>{mode==='instant'?fmt(start):`${date} · ${windows.find(([key])=>key===timeWindow)?.[1]||timeWindow} (IST)`}</dd></div>
   <div><L as="dt">Payment</L><L as="dd">{paymentRequired?money(service.priceInr):'No payment collected'}</L></div>
  </dl>
  {paymentRequired&&<Select label="Payment method" value={pay} onChange={e=>setPay(e.target.value)} options={[
   ...(credits>0?[{value:'credit',label:`Use 1 credit (${credits} left)`}]:[]),
   {value:'paid',label:'Pay with UPI / card / netbanking'},
  ]}/>}
  <L as="p" className="care-subtle">{mode==='request'
   ?(paymentRequired?'Payment is authorized now and captured after the expert confirms.':'Your expert will review the requested time.')
   :'Cancellation policy: full refund at least 12 hours before the appointment; 25% refund from 5 to under 12 hours; no refund within 5 hours. Admin cancellations receive a full refund.'}</L>
  <div className="booking-wizard-actions">
   <L as="button" className="booking-back" onClick={()=>{setStep(3);setError('')}} disabled={busy}>← Back</L>
   <L as="button" className="primary" disabled={busy} onClick={confirm}>{busy?'Processing…':mode==='request'?'Send request':!paymentRequired?'Confirm booking':pay==='credit'?'Confirm with credit':'Continue to secure payment'}</L>
  </div>
 </Card>}
 {step===5&&<Card title={result?.mode==='request'?'Request sent':'You’re all set'}><div className="booking-confirmation-mark" aria-hidden="true">✓</div><L as="p">{result?.mode==='request'?'Your time request is in Sessions. The expert can confirm or suggest another time.':result?.status==='confirmed'?result.meeting?.revision?'Your session is confirmed. Garbhika will email your Meet link when it’s ready. You’ll also find it in Sessions.':'Your appointment is confirmed. You can find it in Sessions.':'The Sessions screen shows the current status of your appointment.'}</L><L as="button" className="primary" onClick={()=>onDone?.()}>View sessions</L></Card>}
 {step===2&&<L as="button" className="booking-back" onClick={()=>{setStep(step-1);setError('')}}>← Back</L>}
 </div>
}
