import {L} from '../i18n/Locale.jsx'
import {CareIcon,Field,Modal} from '../care/ui.jsx'
import { CompleteProfileNotice, needsMotherProfile } from '../care/bookingProfile.jsx'
import {InlineBookingFields} from './extras.jsx'
import {invoke} from './runtime.jsx'

export default function ExpertBookingDialog({logic,view}) {
 const {active,form,errors,sent,bookingMessage}=view
 const result=logic.state._bookingResult
 const requested=result?.mode==='request'
 const busy=logic.state._busy
 const update=event=>invoke(logic,view.change,event)
 const close=()=>invoke(logic,view.close)

 return <div className="care-root expert-public-booking">
  <Modal title={sent?(requested?'Time request sent':'Booking submitted'):'Book a consultation'} booking close={close}>
   {needsMotherProfile(logic.props.user)&&!sent?<CompleteProfileNotice next="/experts/"/>:sent?<div className="public-booking-success" role="status">
    <span className="booking-confirmation-mark"><CareIcon>check</CareIcon></span>
    <L as="p">{requested?'Your expert will review the requested time. Follow its status in Sessions.':bookingMessage||'Check Sessions for your appointment status.'}</L>
    {result?.status==='confirmed'&&result.meeting?.revision&&<L as="p">Garbhika will email your Google Meet link when it’s ready.</L>}
    <L as="button" type="button" className="primary" onClick={close}>Done</L>
   </div>:<form className="public-expert-form" noValidate onSubmit={event=>invoke(logic,view.submit,event)}>
    <div className="public-booking-expert">
     {active.image&&<img src={active.image} alt=""/>}
     <div><strong>{active.name}</strong><small>{active.role}</small></div>
    </div>
    <InlineBookingFields logic={logic} slotsAsButtons>
     <div className="public-booking-details">
      <L as="h3">Your details</L>
      <div className="workspace-field-grid">
       <div>
        <Field label="Your name" name="name" value={form.name} onChange={update} autoComplete="name" required/>
        {errors.name&&<L as="small" className="care-field-error">{errors.name}</L>}
       </div>
       <div>
        <Field label="Email address" name="email" type="email" value={form.email} onChange={update} autoComplete="email" required/>
        {errors.email&&<L as="small" className="care-field-error">{errors.email}</L>}
       </div>
      </div>
      <Field label="Reason for booking (required)"><textarea name="notes" rows={2} required maxLength={500} value={form.notes} onChange={update} placeholder="Briefly describe the support you’re looking for."/></Field>
      {errors.notes&&<L as="small" className="care-field-error">{errors.notes}</L>}
     </div>
    </InlineBookingFields>
    {logic.state._error&&<L as="p" className="care-error" role="alert">{logic.state._error}</L>}
    <div className="public-booking-footer">
     <L as="button" type="button" className="care-action-muted" onClick={close}>Close</L>
     <L as="button" type="submit" className="primary" disabled={busy}>{busy?'Submitting…':logic.props.user?'Continue to booking':'Continue to sign in'}<CareIcon>arrow_forward</CareIcon></L>
    </div>
   </form>}
  </Modal>
 </div>
}
