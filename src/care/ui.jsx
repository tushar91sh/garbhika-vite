import {T,useLocale} from '../i18n/Locale.jsx'
import {L} from '../i18n/Locale.jsx'
import {useId,cloneElement,isValidElement} from 'react'
import { useCallback,useEffect,useRef,useState } from 'react'
import { useSelector } from 'react-redux'
import { get, friendlyErrorMessage } from '../api/client.js'
import './care.css'
import './panel-polish.css'
export function useData(path,poll=0) {
 const user=useSelector(s=>s.auth.user),identity=`${user?.id||user?._id||'guest'}:${user?.role||'guest'}`,key=`${identity}:${path||'none'}`
 const [data,setData]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[revision,setRevision]=useState(0),[loadedKey,setLoadedKey]=useState('')
 const reload=useCallback(()=>setRevision(x=>x+1),[])
 const lastKey=useRef('')
 useEffect(()=>{let live=true;const fresh=lastKey.current!==key+'|'+path;lastKey.current=key+'|'+path;if(fresh){setData(null);setError('');setLoading(!!path);setLoadedKey('')}if(!path){setLoading(false);setLoadedKey(key);return ()=>{live=false}}
 const load=()=>get(path).then(d=>{if(live){setData(d);setError('')}}).catch(e=>live&&setError(friendlyErrorMessage(e?.message))).finally(()=>{if(live){setLoading(false);setLoadedKey(key)}})
 load();const timer=poll?setInterval(load,poll):null;return ()=>{live=false;if(timer)clearInterval(timer)}
 },[path,key,revision,poll])
 const current=loadedKey===key
 return {data:current?data:null,error:current?error:'',loading:!current||loading,reload}
}
export function Status({resource,children}) {if(resource.loading&&!resource.data)return <div className="care-skeleton" role="status">Loading your space…</div>;if(resource.error)return <div role="alert" className="care-error">{resource.error} <L as="button" onClick={resource.reload}>Retry</L></div>;return children(resource.data)}
export function CareIcon({children}) {
 return <span className="material-symbols-outlined care-icon" aria-hidden="true">{children}</span>
}
export function Card({children,title,action,className='',description}) {
 return <section className={`care-card ${className}`}>
  {(title||action||description)&&<header><div className="care-card-heading">{title&&<L as="h2">{title}</L>}{description&&<L as="p">{description}</L>}</div>{action}</header>}
  {children}
 </section>
}
export const Empty=({children='Nothing here yet.'})=><div className="care-empty"><CareIcon>inbox</CareIcon><L as="p">{children}</L></div>
const statusLabels = {
 held:'Payment pending', credit_used:'Credit used', not_required:'Not required',
 cancelled_by_mother:'Cancelled by mother', cancelled_by_expert:'Cancelled by expert',
 cancelled_by_admin:'Cancelled by admin', no_show_expert:'Expert no-show',
 no_show_mother:'Mother no-show', more_info:'Changes requested', superadmin:'Superadmin',
}
const statusTones = {
 confirmed:'positive', active:'positive', approved:'positive', completed:'positive', live:'positive',
 paid:'positive', captured:'positive', credit_used:'positive', resolved:'positive',
 held:'pending', pending:'pending', requested:'pending', proposed:'pending', review:'pending', more_info:'pending',
 in_progress:'info', refunded:'info', new:'info',
 expired:'muted', not_required:'muted', draft:'muted',
 rejected:'negative', suspended:'negative', cancelled:'negative', cancelled_by_mother:'negative',
 cancelled_by_expert:'negative', cancelled_by_admin:'negative', no_show_expert:'negative', no_show_mother:'negative',
}
export function readableStatus(value) {
 const key=String(value??'').trim()
 if (!key) return '—'
 return statusLabels[key] || key.replace(/[_-]+/g,' ').replace(/^./,first=>first.toUpperCase())
}
export function Badge({children}) {
 const status=String(children??'').trim().toLowerCase()
 return <L className={`care-badge care-badge-${statusTones[status]||'muted'}`}>{readableStatus(children)}</L>
}
const cellDate=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})
const cellTime=new Intl.DateTimeFormat('en-IN',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:'Asia/Kolkata'})
export const istTime=value=>cellTime.format(new Date(value)).toUpperCase()
export function CellText({children,detail}) {
 return <div className="care-cell-text"><strong>{children??'—'}</strong>{detail&&<small>{detail}</small>}</div>
}
export function DateCell({value,empty='—'}) {
 const date=value&&new Date(value)
 return date&&Number.isFinite(+date)
  ? <time className="care-cell-text care-cell-date" dateTime={date.toISOString()}><strong>{cellDate.format(date)}</strong><small>{istTime(date)} IST</small></time>
  : <L className="care-cell-muted">{empty}</L>
}
export function PaymentCell({payment}) {
 if(!payment)return <L className="care-cell-muted">—</L>
 const label=payment.kind==='credit'?'Membership credit':payment.kind==='bypass'?'No payment required':typeof payment.amount==='number'?money(payment.amount):'Payment'
 const status=payment.status&&!(payment.kind==='bypass'&&payment.status==='not_required')?readableStatus(payment.status):null
 const creditValue=payment.kind==='credit'&&payment.amount>0?money(payment.amount):null
 const detail=[creditValue,status].filter(Boolean).join(' · ')
 return <CellText detail={detail&&detail!==label?detail:null}><L>{label}</L></CellText>
}
export function Field({label,children,...props}) {const generated=useId(),controlId=(isValidElement(children)&&children.props.id)||props.id||generated,labelId=generated+'-label';const control=isValidElement(children)&&['input','select','textarea'].includes(children.type)?cloneElement(children,{id:controlId,'aria-labelledby':labelId}):children;return <label className="care-field" htmlFor={controlId}><span id={labelId}><T>{label}</T></span>{control||<input {...props} id={controlId} aria-labelledby={labelId}/>}</label>}
export function Select({label,value,onChange,options,required}) {return <Field label={label}><select value={value} onChange={onChange} required={required}>{options.map(x=><L as="option" key={x.value??x} value={x.value??x}>{x.label??x}</L>)}</select></Field>}
export function Toggle({label,checked,onChange,disabled=false}){const [error,setError]=useState(''),[busy,setBusy]=useState(false);return <div><label className="care-toggle"><input type="checkbox" checked={!!checked} disabled={busy||disabled} onChange={async e=>{setError('');setBusy(true);try{await onChange(e.target.checked)}catch(err){setError(err.message)}finally{setBusy(false)}}}/><span><T>{label}</T></span></label>{error&&<L as="p" role="alert" className="care-error">{error}</L>}</div>}
export function Modal({title,children,close,wide=false,booking=false}) {
 const dialog=useRef(null)
 const closeButton=useRef(null)
 const latestClose=useRef(close)
 const titleId=useId()
 useEffect(()=>{latestClose.current=close},[close])
 useEffect(()=>{
  const previousOverflow=document.body.style.overflow
  const previousFocus=document.activeElement
  document.body.style.overflow='hidden'
  closeButton.current?.focus()
  function onKey(event){
   if(dialog.current!==Array.from(document.querySelectorAll('.care-modal')).at(-1))return
   if(event.key==='Escape'){event.preventDefault();latestClose.current();return}
   if(event.key!=='Tab')return
   const focusable=Array.from(dialog.current.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')).filter(node=>node.getClientRects().length>0)
   const first=focusable[0],last=focusable.at(-1)
   if(event.shiftKey&&(document.activeElement===first||!dialog.current.contains(document.activeElement))&&last){
    event.preventDefault()
    last.focus()
   }else if(!event.shiftKey&&(document.activeElement===last||!dialog.current.contains(document.activeElement))&&first){
    event.preventDefault()
    first.focus()
   }
  }
  document.addEventListener('keydown',onKey)
  return()=>{
   document.removeEventListener('keydown',onKey)
   document.body.style.overflow=previousOverflow
   previousFocus?.focus?.()
  }
 },[])
 return <div className="care-overlay" onClick={event=>event.target===event.currentTarget&&close()}>
  <section ref={dialog} className={`care-modal${wide?' wide':''}${booking?' care-modal-booking':''}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
   <header><L as="h2" id={titleId}>{title}</L><button ref={closeButton} type="button" aria-label="Close dialog" onClick={close}><CareIcon>close</CareIcon></button></header>
   <div className="care-modal-body">{children}</div>
  </section>
 </div>
}
export function ActionForm({ children, onSubmit, label = 'Save', onDone, revealSubmitOnEdit = false }) {
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(''),[edited,setEdited]=useState(false)
 async function submit(event) {
  event.preventDefault()
  if (busy || (revealSubmitOnEdit && !edited)) return
  setBusy(true)
  setError('')
  setDone('')
  try {
   await onSubmit(new FormData(event.currentTarget))
   setDone('Saved successfully.')
   onDone?.()
  } catch (error) {
   setError(friendlyErrorMessage(error?.message))
  } finally {
   setBusy(false)
  }
 }
 return <form className="care-form" onSubmit={submit} onChangeCapture={revealSubmitOnEdit ? ()=>setEdited(true) : undefined}>
  {children}
  {error && <L as="p" role="alert" className="care-error">{error}</L>}
  {done && <L as="p" role="status">{done}</L>}
  {(!revealSubmitOnEdit || edited) && <L as="button" type="submit" className="primary" disabled={busy}>{busy ? 'Please wait…' : label}</L>}
 </form>
}
export const fmt=d=>d?new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(d))+' IST': 'Awaiting a time'
export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(n||0)
const numericColumns=new Set(['capacity','credits','gross','fee','tds','net','price','registrations','amount','stars','grossInr','feeInr','netInr'])

export function Table({columns,items,actions,label='Records',empty}) {
 const {t}=useLocale()
 if(!items?.length)return <Empty>{empty}</Empty>
 return <div className="care-table-wrap">
  <table className={`care-data-table${columns.length>5?' care-table-wide':''}`} aria-label={t(label)} role="table">
   <thead role="rowgroup"><tr role="row">
    {columns.map(([key,heading])=><L as="th" key={key} data-column={key} className={numericColumns.has(key)?'care-cell-numeric':undefined} role="columnheader" scope="col">{heading}</L>)}
    {actions&&<L as="th" className="care-table-actions" role="columnheader" scope="col">Actions</L>}
   </tr></thead>
   <tbody role="rowgroup">{items.map((row,index)=>{
    const rowActions=actions?.(row)
    return <tr key={row._id||index} role="row">
     {columns.map(([key,heading,render])=><td key={key} role="cell" data-column={key} className={numericColumns.has(key)?'care-cell-numeric':undefined}>
      <span className="care-table-mobile-label" aria-hidden="true">{t(heading)}</span>
      <div className="care-table-value">{render?render(row)??'—':String(row[key]??'—')}</div>
     </td>)}
     {actions&&<td role="cell" className="care-table-actions">
      <L className="care-table-mobile-label" aria-hidden="true">Actions</L>
      <div className="care-table-value care-table-action-list">{rowActions||<span className="care-cell-muted">—</span>}</div>
     </td>}
    </tr>
   })}</tbody>
  </table>
 </div>
}
export function ExportButton({path,filename='garbhika-data.json'}){const [error,setError]=useState('');return <><L as="button" onClick={async()=>{try{const data=await get(path),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),500)}catch(e){setError(e.message)}}}>Download my data</L>{error&&<L as="p" role="alert">{error}</L>}</>}
