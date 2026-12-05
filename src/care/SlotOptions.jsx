import {L} from '../i18n/Locale.jsx'
import {CareIcon,Empty,istTime} from './ui.jsx'

export default function SlotOptions({slots,value,onSelect,busy,empty='No open times on this date. Choose another date.'}) {
 return <fieldset className="booking-slots">
  <legend><CareIcon>schedule</CareIcon><L>Available times</L><span>IST</span></legend>
  {busy?<L as="p" role="status" className="care-subtle">Checking availability…</L>
   :slots.length?<div className="booking-slot-grid">
    {slots.map(slot=><button key={slot.startAt} type="button" aria-pressed={value===slot.startAt} onClick={()=>onSelect(slot.startAt)}>{istTime(slot.startAt)}</button>)}
   </div>:<Empty>{empty}</Empty>}
 </fieldset>
}
