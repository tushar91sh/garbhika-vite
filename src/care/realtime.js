import { io } from 'socket.io-client'
import { accessToken,get } from '../api/client.js'
let socket,loading
export async function realtime(){
 if(socket)return socket
 if(!loading)loading=(async()=>{
  await get('/auth/me')
  const api=(import.meta.env.VITE_API_URL||'/api'),origin=api.startsWith('http')?new URL(api).origin:undefined
  socket=io(origin,{auth:cb=>cb({token:accessToken()}),withCredentials:true})
  socket.on('connect_error',async()=>{try{await get('/auth/me');socket.auth={token:accessToken()}}catch{}})
  return socket
 })().catch(e=>{loading=null;throw e})
 return loading
}
export function stopRealtime(){socket?.disconnect();socket=null;loading=null}
