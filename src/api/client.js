const API_URL=(import.meta.env.VITE_API_URL||'/api').replace(/\/$/,'')
export const TOKEN_KEY='garbhika_token'
let memoryToken=null,refreshing=null
try{localStorage.removeItem(TOKEN_KEY)}catch{}
export const accessToken=()=>memoryToken
export function setSessionToken(token){memoryToken=token||null;try{localStorage.removeItem(TOKEN_KEY)}catch{}}
export class ApiError extends Error{constructor(message,status){super(message);this.status=status}}
const unavailableMessage = 'Sorry, this service is temporarily unavailable. Please try again shortly.'
const technicalError = value => /(?:\bstack\b|\btrace\b|\bexception\b|\bundefined\b|\bnull\b|\bE[A-Z_]{3,}\b|\b(?:mongodb|mongoose|redis|kms|aws|s3|jwt|secret|environment variable|env var|api key|health_data_key|internal server|database)\b|\bat\s+\w+\s*\()/i.test(String(value || ''))
export const friendlyErrorMessage = (value, fallback = 'We could not complete that. Please try again.') => {
  const message = typeof value === 'string' ? value.trim() : ''
  return message && !technicalError(message) ? message : fallback
}
const readJson = response => response.json().catch(()=>({}))
const responseError = (response, data, fallback) => new ApiError(
  import.meta.env.PROD && response.status >= 500 ? unavailableMessage : friendlyErrorMessage(data.message, fallback),
  response.status,
)
async function request(url, options) {
  try {
    return await fetch(url,options)
  } catch (error) {
    if (import.meta.env.PROD && error.name !== 'AbortError') throw new ApiError(unavailableMessage,0)
    throw error
  }
}
const withRefreshLock=fn=>globalThis.navigator?.locks?.request?globalThis.navigator.locks.request('garbhika-refresh',fn):fn()
async function refresh(){if(!refreshing)refreshing=withRefreshLock(()=>request(API_URL+'/auth/refresh',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:'{}'}).then(async r=>{const d=await readJson(r);if(!r.ok)throw responseError(r,d,'Session expired.');setSessionToken(d.token);return d})).finally(()=>{refreshing=null});return refreshing}
export async function api(path,options={}){
 const {body,headers,...rest}=options
 const send=()=>request(API_URL+path,{...rest,credentials:'include',headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...(memoryToken?{Authorization:'Bearer '+memoryToken}:{}),...headers},...(body!==undefined?{body:JSON.stringify(body)}:{})})
 let response=await send()
 if(response.status===401&&!/^\/auth\/(login|admin\/login|register|refresh|verification)/.test(path)){
   try{await refresh();response=await send()}catch(e){if(e.status===401)window.dispatchEvent(new Event('garbhika:session-expired'));throw e}
 }
 const data=await readJson(response);if(!response.ok)throw responseError(response,data,'Request failed. Please try again.');return data
}
export const get=path=>api(path)
export const post=(path,body)=>api(path,{method:'POST',body})
export const patch=(path,body)=>api(path,{method:'PATCH',body})
export async function download(path,filename){const data=await api(path);const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
