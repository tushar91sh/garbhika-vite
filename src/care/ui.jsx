import {T,useLocale} from '../i18n/Locale.jsx'
import {L} from '../i18n/Locale.jsx'
import {useId,cloneElement,isValidElement} from 'react'
import { useCallback,useEffect,useState } from 'react'
import { useSelector } from 'react-redux'
import { get } from '../api/client.js'
import './care.css'
export function useData(path,poll=0) {
 const user=useSelector(s=>s.auth.user),identity=`${user?.id||user?._id||'guest'}:${user?.role||'guest'}`,key=`${identity}:${path||'none'}`
 const [data,setData]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[revision,setRevision]=useState(0),[loadedKey,setLoadedKey]=useState('')
 const reload=useCallback(()=>setRevision(x=>x+1),[])
 useEffect(()=>{let live=true;setData(null);setError('');setLoading(!!path);setLoadedKey('');if(!path){setLoading(false);setLoadedKey(key);return ()=>{live=false}}
 const load=()=>get(path).then(d=>{if(live){setData(d);setError('')}}).catch(e=>live&&setError(e.message)).finally(()=>{if(live){setLoading(false);setLoadedKey(key)}})
 load();const timer=poll?setInterval(load,poll):null;return ()=>{live=false;if(timer)clearInterval(timer)}
 },[path,key,revision,poll])
 const current=loadedKey===key
 return {data:current?data:null,error:current?error:'',loading:!current||loading,reload}
}
export function Status({resource,children}) {if(resource.loading&&!resource.data)return <div className="care-skeleton" role="status">Loading your space…</div>;if(resource.error)return <div role="alert" className="care-error">{resource.error} <L as="button" onClick={resource.reload}>Retry</L></div>;return children(resource.data)}
export const Card=({children,title,action})=><section className="care-card">{(title||action)&&<header><L as="h2">{title}</L>{action}</header>}{children}</section>
export const Empty=({children='Nothing here yet.'})=><L as="p" className="care-empty">{children}</L>
export const Badge=({children})=><span className="care-badge">{String(children||'').replaceAll('_',' ')}</span>
export function Field({label,children,...props}) {const generated=useId(),controlId=(isValidElement(children)&&children.props.id)||props.id||generated,labelId=generated+'-label';const control=isValidElement(children)&&['input','select','textarea'].includes(children.type)?cloneElement(children,{id:controlId,'aria-labelledby':labelId}):children;return <label className="care-field" htmlFor={controlId}><span id={labelId}><T>{label}</T></span>{control||<input {...props} id={controlId} aria-labelledby={labelId}/>}</label>}
export function Select({label,value,onChange,options,required}) {return <Field label={label}><select value={value} onChange={onChange} required={required}>{options.map(x=><L as="option" key={x.value??x} value={x.value??x}>{x.label??x}</L>)}</select></Field>}
export function Toggle({label,checked,onChange,disabled=false}){const [error,setError]=useState(''),[busy,setBusy]=useState(false);return <div><label className="care-toggle"><input type="checkbox" checked={!!checked} disabled={busy||disabled} onChange={async e=>{setError('');setBusy(true);try{await onChange(e.target.checked)}catch(err){setError(err.message)}finally{setBusy(false)}}}/><span><T>{label}</T></span></label>{error&&<L as="p" role="alert" className="care-error">{error}</L>}</div>}
export function Modal({title,children,close,wide=false}) {useEffect(()=>{const prev=document.body.style.overflow,previousFocus=document.activeElement;document.body.style.overflow='hidden';const listener=e=>{if(e.key==='Escape')close();if(e.key==='Tab'){const dialog=document.querySelector('.care-modal'),nodes=dialog?.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]');if(nodes?.length){const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}}};document.addEventListener('keydown',listener);return()=>{document.body.style.overflow=prev;document.removeEventListener('keydown',listener);previousFocus?.focus?.()}},[close]);return <div className="care-overlay" onClick={e=>e.target===e.currentTarget&&close()}><section className={'care-modal '+(wide?'wide':'')} role="dialog" aria-modal="true" aria-label={title}><header><L as="h2">{title}</L><L as="button" autoFocus aria-label="Close dialog" onClick={close}>✕</L></header>{children}</section></div>}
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
   setError(error.message)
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
export function Table({columns,items,actions}) {return !items?.length?<Empty/>:<div className="care-table-wrap"><table><thead><tr>{columns.map(([k,label])=><L as="th" key={k}>{label}</L>)}{actions&&<L as="th">Actions</L>}</tr></thead><tbody>{items.map((row,i)=><tr key={row._id||i}>{columns.map(([k,,render])=><td key={k}>{render?render(row):String(row[k]??'—')}</td>)}{actions&&<td><div className="care-actions">{actions(row)}</div></td>}</tr>)}</tbody></table></div>}
export function ExportButton({path,filename='garbhika-data.json'}){const [error,setError]=useState('');return <><L as="button" onClick={async()=>{try{const data=await get(path),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),500)}catch(e){setError(e.message)}}}>Download my data</L>{error&&<L as="p" role="alert">{error}</L>}</>}
