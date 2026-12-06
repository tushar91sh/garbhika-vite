import {useEffect,useMemo,useState} from 'react'
import {L} from '../i18n/Locale.jsx'
import {get,post} from '../api/client.js'
import {checkout} from './api.js'
import {useData,Status,Card,Field,Select,Empty,fmt,money} from './ui.jsx'

const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date())

export default function AdminBookingForm({onDone}){
 const [customerSearch,setCustomerSearch]=useState(''),[customerId,setCustomerId]=useState(''),[expertId,setExpertId]=useState(''),[serviceId,setServiceId]=useState(''),[date,setDate]=useState(today()),[startAt,setStartAt]=useState(''),[slots,setSlots]=useState([]),[slotError,setSlotError]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const customers=useData(`/admin/care/customers?q=${encodeURIComponent(customerSearch)}&limit=50`),experts=useData('/experts?includeAvailability=false')
 const expertItems=experts.data?.items||[],customerItems=customers.data?.items||[]
 const expert=expertItems.find(x=>String(x.user?._id||x.user)===expertId)
 const service=expert?.services?.find(x=>x._id===serviceId)
 const eligibleCustomers=useMemo(()=>customerItems.filter(x=>x.status==='active'&&['user','mother'].includes(x.role)),[customerItems])
 useEffect(()=>{
  if(!expertId||!serviceId||!date){setSlots([]);setStartAt('');return}
  let active=true;setSlots([]);setStartAt('');setSlotError('')
  get(`/experts/${expertId}/slots?serviceId=${serviceId}&from=${date}&to=${date}`).then(d=>{if(active)setSlots(d.items||[])}).catch(e=>{if(active)setSlotError(e.message||'Could not load available times.')})
  return()=>{active=false}
 },[expertId,serviceId,date])
 async function submit(e){
  e.preventDefault();if(busy)return
  const f=new FormData(e.currentTarget);setBusy(true);setError('')
  try{
   const result=await post('/admin/bookings',{customerId,expertId,serviceId,mode:'instant',startAt,paymentKind:'paid',reason:f.get('reason'),acceptedTerms:f.get('acceptedTerms')==='on',adminReason:f.get('adminReason')})
   await checkout(result)
   onDone?.()
  }catch(e){setError(e.message||'Could not create this booking. Please retry.')}finally{setBusy(false)}
 }
 return <div className="admin-booking-form">
  <p className="care-subtle">Create the booking for a customer. Choose an open IST slot and take payment during this step. The booking will appear in the customer’s Sessions, the expert’s bookings and the admin booking list.</p>
  {customers.error&&<p role="alert" className="care-error">{customers.error}</p>}{experts.error&&<p role="alert" className="care-error">{experts.error}</p>}
  {customers.loading||experts.loading?<div className="care-skeleton" role="status">Loading customers and bookable experts…</div>:<form className="care-form" onSubmit={submit}>
   <Field label="Find customer by name or email"><input type="search" value={customerSearch} onChange={e=>{setCustomerSearch(e.target.value);setCustomerId('')}} placeholder="Start typing a name or email"/></Field>
   <Field label="Customer"><select required value={customerId} onChange={e=>setCustomerId(e.target.value)}><option value="">Choose an active customer</option>{eligibleCustomers.map(x=><option key={x._id} value={x._id}>{x.name} · {x.email}</option>)}</select></Field>
   {!eligibleCustomers.length&&<Empty>No active customer accounts were found.</Empty>}
   <Field label="Expert"><select required value={expertId} onChange={e=>{setExpertId(e.target.value);setServiceId('')}}><option value="">Choose an expert accepting bookings</option>{expertItems.map(x=><option key={x._id} value={x.user?._id||x.user}>{x.user?.name} · {x.headline}</option>)}</select></Field>
   <Field label="Service"><select required value={serviceId} onChange={e=>setServiceId(e.target.value)} disabled={!expert}><option value="">Choose a service</option>{(expert?.services||[]).map(x=><option key={x._id} value={x._id}>{x.title} · {x.durationMin} min · {money(x.priceInr)}</option>)}</select></Field>
   <div className="care-grid admin-booking-date"><Field label="Appointment date (IST)" type="date" min={today()} required value={date} onChange={e=>setDate(e.target.value)}/><Field label="Available time (IST)"><select required value={startAt} onChange={e=>setStartAt(e.target.value)} disabled={!serviceId||!slots.length}><option value="">{slots.length?'Choose an open time':'Select a service and date first'}</option>{slots.map(x=><option key={x.startAt} value={x.startAt}>{fmt(x.startAt)}</option>)}</select></Field></div>
   {slotError&&<p role="alert" className="care-error">{slotError}</p>}{serviceId&&!slots.length&&!slotError&&<Empty>No open slots on this date. Try another date.</Empty>}
   {service&&<Card title="Booking summary"><p>{expert?.user?.name} · {service.title}</p><p>{service.durationMin} minutes · {money(service.priceInr)}</p></Card>}
   <Field label="Reason for appointment"><textarea name="reason" required minLength={3} maxLength={500} placeholder="Briefly note what support the customer is seeking."/></Field>
   <Field label="Reason for creating this booking"><textarea name="adminReason" required minLength={3} maxLength={500} placeholder="Record why you are booking on the customer’s behalf."/></Field>
   <label className="admin-booking-consent"><input name="acceptedTerms" type="checkbox" required/><span>Customer has agreed to the booking, cancellation and privacy terms.</span></label>
   <p className="care-subtle">Payment is required now. If checkout is closed, the slot remains held temporarily and can be paid from the admin booking list.</p>
   {error&&<p role="alert" className="care-error">{error}</p>}
   <button className="primary" disabled={busy||!customerId||!expertId||!serviceId||!startAt||!eligibleCustomers.length}>{busy?'Creating booking…':'Create booking and take payment'}</button>
  </form>}
 </div>
}
