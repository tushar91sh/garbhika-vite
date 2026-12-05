import React,{createContext,useContext,useEffect,useId,useMemo,useState} from 'react'
import {useSelector} from 'react-redux'
import {patch} from '../api/client.js'
import {languages} from './languages.js'
import {translate} from './translate.js'
import './locale.css'
import './fonts.css'
const Context=createContext({locale:'en',t:x=>x})
function stored(){try{const c=localStorage.getItem('garbhika_locale');return languages.some(l=>l.code===c)?c:'en'}catch{return 'en'}}
export function LocaleProvider({children}){
 const [locale,setLocale]=useState(stored),[error,setError]=useState(''),user=useSelector(s=>s.auth.user)
 useEffect(()=>{if(user?.interfaceLanguage&&languages.some(l=>l.code===user.interfaceLanguage))setLocale(user.interfaceLanguage)},[user?.id,user?.interfaceLanguage])
 useEffect(()=>{const language=languages.find(l=>l.code===locale);document.documentElement.lang=locale;document.documentElement.dir=language?.dir||'ltr';try{localStorage.setItem('garbhika_locale',locale)}catch{}},[locale])
 const value=useMemo(()=>({
  locale,
  t:text=>translate(text,locale),
  error,
  async change(code){
   setLocale(code)
   setError('')
   if(user)try{await patch('/me/interface-language',{language:code})}catch{setError('Language saved on this device. Account preference could not be synced.')}
  },
 }),[locale,error,user])
 return <Context.Provider value={value}>{children}<LanguageControl floating/></Context.Provider>
}
export const useLocale=()=>useContext(Context)
export function LanguageControl({ floating = false }){
 const {locale,t,error,change}=useLocale()
 const [open,setOpen]=useState(false)
 const panelId=useId()
 const selectId=useId()
 return (
  <div className={floating ? 'language-control language-control-floating' : 'language-control workspace-language'} translate="no">
   <button type="button" aria-expanded={open} aria-controls={panelId} onClick={()=>setOpen(v=>!v)}>
    {!floating && <span className="material-symbols-outlined" aria-hidden="true">translate</span>}
    {t('Language')} · {languages.find(l=>l.code===locale)?.native}
   </button>
   {open&&<section id={panelId} aria-label="Interface language">
    <label htmlFor={selectId}>{t('Language')}</label>
    <select id={selectId} value={locale} onChange={e=>change(e.target.value)}>
     {languages.map(l=><option key={l.code} value={l.code} lang={l.code}>{l.native} — {l.name}</option>)}
    </select>
    <button type="button" onClick={()=>setOpen(false)}>{t('Close')}</button>
    <p>Navigation and common controls are translated. Other content stays in its original language.</p>
    {error&&<p role="status">{error}</p>}
   </section>}
  </div>
 )
}
export function translateChildren(children,t){return React.Children.map(children,c=>typeof c==='string'?t(c):c)}
export function L({as='span',children,...props}){const {t}=useLocale();const extra={...props};for(const key of ['title','aria-label','placeholder'])if(typeof extra[key]==='string')extra[key]=t(extra[key]);if(as==='option'&&extra.value===undefined&&typeof children==='string')extra.value=children;return React.createElement(as,extra,props.translate==='no'?children:translateChildren(children,t))}
export function T({children}){const {t}=useLocale();return <>{translateChildren(children,t)}</>}
