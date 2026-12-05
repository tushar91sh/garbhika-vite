import {useEffect,useRef,useState} from 'react'
import {useSelector} from 'react-redux'
import {Link,useLocation,useNavigate} from 'react-router-dom'
import {post} from '../api/client.js'
import {Card,Field,Status,useData} from './ui.jsx'
import {CredentialDocuments} from './AdvancedCare.jsx'
import './expert-docs.css'

const labels={identity:'Identity document (Aadhaar / PAN)',degree:'Degree certificate',registration:'Professional registration',insurance:'Professional insurance'}
const serviceOptions=[
 ['garbh','Garbh Sanskar & Coaching','Garbh Sanskar or prenatal education training certificate'],
 ['yoga','Pregnancy Yoga','Yoga instructor qualification or certification'],
 ['nutrition','Pregnancy Nutrition','Nutrition or dietetics qualification certificate'],
 ['psych','Psychological Support','Psychology qualification and applicable professional registration'],
 ['mental','Mental Wellness','Mental wellness or counselling qualification certificate'],
 ['guidance','Pregnancy Guidance','Maternal health or pregnancy guidance qualification'],
 ['lactation','Lactation','Lactation consultant qualification or certification'],
]
const names={draft:'Complete your application',pending:'Pending admin review',more_info:'More information requested',rejected:'Changes needed before resubmission',approved:'Approved'}

export function ExpertApplication(){
 const user=useSelector(s=>s.auth.user),location=useLocation(),navigate=useNavigate()
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false),[selectedServices,setSelectedServices]=useState([])
 const [showProfile,setShowProfile]=useState(false)
 const verifiedChoice=new URLSearchParams(location.search).get('verified')==='1'
 useEffect(()=>{if(verifiedChoice)sessionStorage.removeItem('garbhika_expert_onboarding')},[verifiedChoice])
 async function save(e){
  e.preventDefault();if(busy)return
  if(!selectedServices.length){setError('Select at least one service you are qualified to provide.');return}
  const f=new FormData(e.currentTarget);setBusy(true);setError('')
  try{
   const result=await post('/expert/apply',{name:f.get('name'),email:f.get('email'),password:f.get('password'),registration:f.get('registration'),yearsExp:Number(f.get('yearsExp')),city:f.get('city'),languages:String(f.get('languages')).split(',').map(x=>x.trim()).filter(Boolean),headline:f.get('headline'),bio:f.get('bio'),serviceTypes:selectedServices,acceptTerms:f.get('acceptTerms')==='on'})
   if(!result?.verificationRequired||!result.challenge)throw new Error(result?.message||'The application was saved, but email verification could not start. Please try again.')
   try{sessionStorage.setItem('garbhika_expert_onboarding','1');sessionStorage.setItem('garbhika_verification',JSON.stringify(result))}catch{}
   setSaved(true)
   navigate('/verify-email',{state:result})
  }catch(e){setError(e.message||'Could not continue. Please try again.')}finally{setBusy(false)}
 }
 return <div className="care-root care-public expert-application-page"><Card title="Become a Garbhika expert" action={<span className="care-badge">Expert application</span>}>
  <div className="expert-onboarding-intro"><p className="expert-onboarding-lead">Join a trusted network supporting women through pregnancy and postpartum care.</p><div className="expert-onboarding-steps" aria-label="Application steps"><span className="active"><b>1</b> Your details</span><i aria-hidden="true"></i><span><b>2</b> Documents</span><i aria-hidden="true"></i><span><b>3</b> Review</span></div></div>
  <div className="expert-onboarding-note"><span aria-hidden="true">ⓘ</span><p>All applicants upload identity proof and a relevant degree certificate. Each service you select has its own qualification document. Accepted files: PDF, JPG or PNG, up to 10 MB each.</p></div>
  <p className="expert-onboarding-explainer">Your details create a private draft account. You will not appear to customers unless your application is approved and your profile, services and availability are ready.</p>
  {user?(user.role==='expert'?(verifiedChoice?<section className="expert-next-step" aria-labelledby="expert-next-step-title"><p className="care-badge">Email verified</p><h3 id="expert-next-step-title">Choose your next step</h3><p>Your account and professional details are saved. Open your dashboard now, or continue to upload the documents required for your application.</p><div className="expert-next-step-actions"><button type="button" className="primary" onClick={()=>navigate('/expert/today')}>Go to dashboard</button><button type="button" onClick={()=>navigate('/expert/verification#documents')}>Complete profile &amp; submit</button></div></section>:<><p>Your account details are saved. Complete the document and submission steps below. <Link to="/expert/verification#documents">Open expert profile</Link></p><ApplicationPanel/></>):<p>You are signed in with a {user.role} account. Sign out before creating a separate expert account.</p>):saved?<div role="status"><p>Your details are saved. Verify the email code to choose your next step.</p></div>:<form className="care-form" onSubmit={save}>
   <div className="expert-form-section"><h3>Professional details</h3><p>Tell us about your qualifications and the care you provide.</p><div className="care-grid expert-application-grid"><Field label="Full name" name="name" required minLength={2}/><Field label="Email" name="email" type="email" required/><Field label="Password" name="password" type="password" required minLength={8} autoComplete="new-password"/><Field label="Professional role / headline" name="headline" required/><Field label="Registration body and number" name="registration" required minLength={3}/><Field label="Years of experience" name="yearsExp" type="number" min={0} step={1} required/><Field label="City" name="city" required/><Field label="Languages (comma separated)" name="languages" required/></div>
   <fieldset className="expert-services-choice"><legend>Which services are you qualified to provide?</legend><p>Select one or more. We’ll ask for qualification documents for each selected service.</p><div>{serviceOptions.map(([type,label,doc])=><label key={type} className={selectedServices.includes(type)?'selected':''}><input type="checkbox" checked={selectedServices.includes(type)} onChange={e=>setSelectedServices(v=>e.target.checked?[...v,type]:v.filter(x=>x!==type))}/><span><b>{label}</b><small>Document: {doc}</small></span></label>)}</div></fieldset>
   </div><Field label="Professional background"><textarea name="bio" maxLength={2000} placeholder="Summarize your training, experience and approach to care."/></Field>
   <label className="expert-consent"><input name="acceptTerms" type="checkbox" required/> <span>I accept the <Link to="/terms-of-service">expert terms</Link> and <Link to="/privacy-policy">privacy policy</Link>.</span></label>
   <button className="primary" disabled={busy}>{busy?'Saving details…':'Save details & continue to documents'}</button>
  </form>}
  {error&&<p role="alert" className="care-error">{error}</p>}
  {!user&&!saved&&<p>Already started? <Link to="/login">Sign in to continue your application</Link>.</p>}
 </Card></div>
}

const ACCEPT=['application/pdf','image/jpeg','image/png']
const MAX_BYTES=10*1024*1024
const needsExpiry=k=>['registration','insurance'].includes(k)
const todayIST=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
const fileSize=n=>n<1048576?Math.max(1,Math.round(n/1024))+' KB':(n/1048576).toFixed(1)+' MB'
const statusText={missing:'Required',pending:'Uploaded',draft:'Uploaded',approved:'Verified',rejected:'Needs changes',expired:'Expired'}
const checkFile=f=>!ACCEPT.includes(f.type)||f.size<1||f.size>MAX_BYTES?'Choose a PDF, JPG or PNG up to 10 MB.':''
const readBase64=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=()=>reject(new Error('Could not read the file.'));r.readAsDataURL(file)})
async function uploadDocument(kind,file,expiresOn,serviceType){
 const base64=await readBase64(file)
 const uploaded=await post('/care/documents',{name:file.name,mime:file.type,base64})
 await post('/expert/profile/credentials',{documentId:uploaded.document._id,kind,expiresOn:expiresOn||null,...(serviceType?{serviceType}:{})})
}

export function ApplicationPanel({ resource, onUpdate } = {}){
 const ownResource=useData(resource ? null : '/expert/profile/application',15000)
 const current=resource ?? ownResource
 const reload=()=>{if(!resource || !onUpdate)current.reload();onUpdate?.()}
 return <Status resource={current}>{d=>d.status==='approved'?<CredentialDocuments onUpdate={reload}/>:<DocumentsPanel d={d} reload={reload}/>}</Status>
}

const Icon=({name})=>{
 const p={width:20,height:20,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:2,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true}
 if(name==='check')return <svg {...p}><path className="docs-check-path" d="M5 12.5l4.5 4.5L19 7.5"/></svg>
 if(name==='file')return <svg {...p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>
 if(name==='upload')return <svg {...p}><path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M5 20h14"/></svg>
 if(name==='x')return <svg {...p}><path d="M6 6l12 12M18 6L6 18"/></svg>
 return <svg {...p}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
}

function DocRow({item,index,file,date,phase,error,locked,saved,onFile,onDate}){
 const input=useRef(null),[drag,setDrag]=useState(false)
 const ok=item.ready||saved,state=phase==='uploading'?'uploading':phase==='error'?'error':file?'selected':ok?'ready':'todo'
 const pick=f=>{if(f)onFile(f)}
 return <section className={'docs-row is-'+state} style={{'--i':index}}>
  <div className="docs-row-head">
   <span className="docs-badge-icon" aria-hidden="true">{state==='uploading'?<span className="docs-spinner"/>:state==='ready'||saved?<Icon name="check"/>:<Icon name={state==='selected'?'file':'clock'}/>}</span>
   <div className="docs-row-title"><h3>{item.label||labels[item.kind]||'Qualification document'}</h3>
    <p>{item.name?item.name:'No file uploaded yet'}{item.expiresOn?' · Expires '+item.expiresOn:''}</p></div>
   <span className={'docs-chip '+(saved?'approved':item.status)}>{saved?'Uploaded just now':statusText[item.status]||item.status}</span>
  </div>
  {item.reason&&<p className="docs-feedback">Admin feedback: {item.reason}</p>}
  <label className={'docs-drop'+(drag?' dragging':'')+(file?' has-file':'')+(locked?' locked':'')}
   onDragOver={e=>{e.preventDefault();if(!locked)setDrag(true)}} onDragLeave={()=>setDrag(false)}
   onDrop={e=>{e.preventDefault();setDrag(false);if(!locked)pick(e.dataTransfer.files?.[0])}}>
   <input ref={input} type="file" accept={ACCEPT.join(',')} disabled={locked} onChange={e=>{const f=e.target.files?.[0];e.target.value='';pick(f)}} aria-label={(item.label||labels[item.kind]||'Qualification document')+' file (PDF, JPG or PNG, max 10 MB)'}/>
   {file?<><span className="docs-drop-icon"><Icon name="file"/></span><span className="docs-drop-text"><b>{file.name}</b><small>{fileSize(file.size)} · ready to upload</small></span>
     {!locked&&<button type="button" className="docs-remove" aria-label={'Remove '+file.name} onClick={e=>{e.preventDefault();e.stopPropagation();onFile(null)}}><Icon name="x"/></button>}</>
    :<><span className="docs-drop-icon"><Icon name="upload"/></span><span className="docs-drop-text"><b>{item.documentId?'Choose a replacement file':'Choose a file or drag it here'}</b><small>PDF, JPG or PNG · max 10 MB</small></span></>}
  </label>
  {needsExpiry(item.kind)&&file&&<label className="docs-expiry"><span>Expiry date (required)</span><input type="date" min={todayIST()} value={date||''} disabled={locked} onChange={e=>onDate(e.target.value)} required/></label>}
  {error&&<p role="alert" className="docs-error">{error}</p>}
 </section>
}

function DocumentsPanel({d,reload}){
 const [files,setFiles]=useState({}),[dates,setDates]=useState({}),[phase,setPhase]=useState({}),[fileErr,setFileErr]=useState({}),[saved,setSaved]=useState({})
 const [busy,setBusy]=useState(false),[stage,setStage]=useState(''),[step,setStep]=useState(0),[total,setTotal]=useState(1),[error,setError]=useState(''),[success,setSuccess]=useState(false)
 const items=d.checklist,submitted=d.status==='pending'&&!!d.submittedAt
 const todo=items.filter(i=>files[i.key]),covered=i=>i.ready||saved[i.key]||files[i.key]
 const coveredCount=items.filter(covered).length,allCovered=coveredCount===items.length
 const missingDate=todo.some(i=>needsExpiry(i.kind)&&!dates[i.key])
 const canGo=!busy&&!success&&allCovered&&!missingDate&&(todo.length>0||!submitted)
 const label=todo.length?`Upload ${todo.length} document${todo.length>1?'s':''} & ${submitted?'resubmit':'submit for review'}`:'Submit application for admin review'
 const percent=busy||success?Math.round(step/total*100):Math.round(coveredCount/items.length*100)
 function setFile(kind,f){
  setError('')
  if(!f){setFiles(x=>{const c={...x};delete c[kind];return c});setFileErr(x=>({...x,[kind]:''}));setPhase(x=>({...x,[kind]:''}));return}
  const bad=checkFile(f);setFileErr(x=>({...x,[kind]:bad}));setPhase(x=>({...x,[kind]:''}))
  if(!bad)setFiles(x=>({...x,[kind]:f}))
 }
 async function run(){
  if(!canGo)return
  const queue=items.filter(i=>files[i.key]);let n=0
  setBusy(true);setError('');setSuccess(false);setStep(0);setTotal(queue.length+1)
  try{
   for(const it of queue){
    setPhase(x=>({...x,[it.key]:'uploading'}));setStage(`Uploading ${it.label||labels[it.kind]} (${n+1} of ${queue.length})`)
    try{await uploadDocument(it.kind,files[it.key],dates[it.key],it.serviceType)}catch(e){setPhase(x=>({...x,[it.key]:'error'}));setFileErr(x=>({...x,[it.key]:e.message||'Upload failed. Try again.'}));throw e}
    n++;setStep(n);setPhase(x=>({...x,[it.key]:''}));setSaved(x=>({...x,[it.key]:true}))
    setFiles(x=>{const c={...x};delete c[it.key];return c})
   }
   setStage('Submitting your application…')
   await post('/expert/profile/application/submit',{})
   setStep(queue.length+1);setStage('');setSuccess(true)
   setTimeout(reload,1800)
  }catch(e){setError(e.message||'Something went wrong. Your remaining files are kept, so you can try again.');setStage('')}
  finally{setBusy(false)}
 }
 const stepClass=n=>n===1?'complete':n===2?(submitted||success?'complete':'current'):(submitted||success?'current':'')
 return <Card title={names[d.status]||'Expert application'}>
  <div className="docs-panel">
   <ol className="docs-steps" aria-label="Application progress">{['Details saved','Verify documents','Admin review'].map((t,i)=><li key={t} className={stepClass(i+1)} aria-current={stepClass(i+1)==='current'?'step':undefined}><b>{stepClass(i+1)==='complete'?'✓':i+1}</b><span>{t}</span></li>)}</ol>
   <p className="docs-lead">Upload the common identity and degree documents, plus the qualification proof for each service you selected.</p>
   {d.reason&&<p role="status" className="docs-feedback">Admin feedback: {d.reason}</p>}
   {submitted&&!success&&<p role="status" className="docs-note"><span className="docs-pulse" aria-hidden="true"/>Your application is submitted and pending admin review. Choosing a replacement file lets you resubmit.</p>}
   <div className="docs-meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Documents progress"><div className="docs-meter-top"><span>{busy?stage:success?'All done':`${coveredCount} of ${items.length} documents ready`}</span><b>{percent}%</b></div><div className={'docs-meter-bar'+(busy?' busy':'')}><i style={{width:percent+'%'}}/></div></div>
   <div className="docs-list">{items.map((it,i)=><DocRow key={it.key} item={it} index={i} file={files[it.key]} date={dates[it.key]} phase={phase[it.key]} error={fileErr[it.key]} locked={busy||success} saved={!!saved[it.key]} onFile={f=>setFile(it.key,f)} onDate={v=>setDates(x=>({...x,[it.key]:v}))}/>)}</div>
   {error&&<p role="alert" className="docs-error big">{error}</p>}
   {success?<div role="status" className="docs-success"><span className="docs-success-mark"><Icon name="check"/></span><div><b>Application submitted</b><small>Your documents are with the admin team for review.</small></div></div>
   :<div className="docs-actions"><button type="button" className="docs-submit" disabled={!canGo} onClick={run}>{busy?<><span className="docs-spinner"/>{stage||'Working…'}</>:<><Icon name="upload"/>{label}</>}</button>
    {!busy&&!canGo&&!(submitted&&!todo.length)&&<small className="docs-hint">{!allCovered?'Add a file for every document marked Required.':missingDate?'Add an expiry date for registration and insurance.':''}</small>}</div>}
  </div>
 </Card>
}
