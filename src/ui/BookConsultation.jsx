import React from 'react'
import { CompleteProfileNotice, needsMotherProfile } from '../care/bookingProfile.jsx'
import { UiTag, UiHead, css, invoke, connectPage } from './runtime.jsx'
import { adapt, mountBridge, updateBridge, unmountBridge } from './bridge.js'
import { InlineBookingFields, BridgeStatus } from './extras.jsx'
import Footer from './Footer.jsx'
import Navigation from './Navigation.jsx'

class Component extends React.Component {
  state = { form: { name: '', email: '', preferredDate: '', notes: '' }, errors: {}, sent: false }

  renderVals() {
    return {
      form: this.state.form,
      errors: this.state.errors,
      sent: this.state.sent,
      notSent: !this.state.sent,
      reviewing: this.state._bookingReview === true,
      bookingResult: this.state._bookingResult,
      change: event => {
        const { name, value } = event.target
        this.setState(state => ({ form: { ...state.form, [name]: value } }))
      },
      reset: () => this.setState({ sent: false, errors: {}, _bookingReview: false, _bookingResult: null, _choice: {}, bookingAccepted: false, form: { name: '', email: '', preferredDate: '', notes: '' } }),
    }
  }
}

class Connected extends Component {
  constructor(props) { super(props); this.state = this.state || {} }
  componentDidMount() { super.componentDidMount?.(); mountBridge(this, 'Book') }
  componentDidUpdate(prevProps, prevState) { updateBridge(this, 'Book', prevProps, prevState) }
  componentWillUnmount() { unmountBridge(this); super.componentWillUnmount?.() }

  render() {
    const v = adapt(this, this.renderVals(), 'Book')
    const choice = this.state._choice || {}
    const paymentRequired = this.state._bookingPaymentAvailable === true
    const sessionTime = choice.mode === 'request'
      ? `${this.state.form.preferredDate || ''} · ${choice.window || 'Preferred time window'}`
      : choice.startAt
        ? `${new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(choice.startAt))} IST`
        : 'Choose an available time'
    const result = v.bookingResult
    return <div className="zip-ui zip-BookConsultation">
      <UiHead title="Book a Consultation — Garbhika" css={'*{box-sizing:border-box}body{margin:0;background:#fff7fd;color:#1e1a20;font-family:var(--garbhika-body-font);-webkit-font-smoothing:antialiased}a{color:#330d3b}'} />
      <Navigation active="" />
      <main className="zip-consultation-main">
        <section className="zip-consultation-intro">
          <span className="zip-consultation-eyebrow"><span /> PERSONALISED PREGNANCY SUPPORT</span>
          <h1>Book a session</h1>
          <p>Choose an approved expert, a service and a time that works for you. Your booking details stay together in one simple form.</p>
        </section>

        <section className="zip-consultation-card" aria-labelledby="zip-consultation-title">
          {needsMotherProfile(this.props.user) && !v.sent ? <CompleteProfileNotice next="/book-consultation/" headingId="zip-consultation-title"/> : v.sent ? <div className="zip-consultation-success" role="status">
            <span className="material-symbols-outlined">check_circle</span>
            <h2 id="zip-consultation-title">{result?.status === 'confirmed' ? 'Your session is confirmed' : 'Your time request was sent'}</h2>
            <p>{result?.status === 'confirmed' ? 'The appointment is confirmed. You and your expert can see it in your dashboards.' : 'The expert will review your preferred time. You can follow its status in your customer dashboard.'}</p>
            {result?.status === 'confirmed' && result.meeting?.revision && <p>Garbhika will email your Google Meet link when it’s ready.</p>}
            {result?._id && <small>Booking reference: {result._id}</small>}
            <button type="button" className="zip-consultation-submit" onClick={event => invoke(this, v.reset, event)}>Book another session</button>
          </div> : v.reviewing ? <div className="zip-consultation-review">
            <div className="zip-consultation-card-heading">
              <div><span>REVIEW BEFORE CONFIRMING</span><h2 id="zip-consultation-title">Booking summary</h2></div>
              <span className="zip-consultation-step">1 <i /> 2 <i /> 3</span>
            </div>
            <dl className="zip-consultation-summary">
              <div><dt>Expert</dt><dd>{choice.expertName || 'Selected expert'}{choice.expertHeadline ? ` · ${choice.expertHeadline}` : ''}</dd></div>
              <div><dt>Service</dt><dd>{choice.serviceTitle || 'Selected service'}{choice.serviceDurationMin ? ` · ${choice.serviceDurationMin} min` : ''}</dd></div>
              <div><dt>Appointment</dt><dd>{sessionTime}</dd></div>
              <div><dt>Customer</dt><dd>{v.form.name} · {v.form.email}</dd></div>
              <div><dt>Session fee</dt><dd>{choice.servicePriceInr ? `₹${choice.servicePriceInr}` : 'Shown in service details'}</dd></div>
              <div><dt>Payment</dt><dd>{paymentRequired ? 'Secure payment will open after you confirm.' : 'Not collected now. Payment is temporarily bypassed.'}</dd></div>
              {v.form.notes && <div className="zip-consultation-summary-wide"><dt>Your note</dt><dd>{v.form.notes}</dd></div>}
            </dl>
            {!paymentRequired && choice.mode !== 'request' && <p className="zip-consultation-confirm-note">Confirming will reserve this available appointment immediately. No payment will be collected.</p>}
            {choice.mode === 'request' && <p className="zip-consultation-confirm-note">This is a preferred-time request. The booking becomes confirmed after the expert accepts a time.</p>}
            <div className="zip-consultation-review-actions">
              <button type="button" className="zip-consultation-back" onClick={() => this.setState({_bookingReview: false})}>Back to edit</button>
              <button type="button" className="zip-consultation-submit" onClick={event => invoke(this, v.confirmBooking, event)}>{choice.mode === 'request' ? 'Send time request' : paymentRequired ? 'Continue to payment' : 'Confirm booking'} <span className="material-symbols-outlined">arrow_forward</span></button>
            </div>
          </div> : <form className="zip-consultation-form" onSubmit={event => invoke(this, v.review, event)} noValidate>
            <div className="zip-consultation-card-heading">
              <div><span>YOUR APPOINTMENT</span><h2 id="zip-consultation-title">Session details</h2></div>
              <span className="zip-consultation-step">1 <i /> 2 <i /> 3</span>
            </div>

            <div className="zip-consultation-options"><InlineBookingFields logic={this} slotsAsButtons /></div>

            <div className="zip-consultation-divider"><span />Your details<span /></div>
            <div className="zip-consultation-personal">
              <label className="zip-field">Your name
                <input name="name" autoComplete="name" value={v.form.name} onChange={event => invoke(this, v.change, event)} placeholder="Full name" required />
                {v.errors.name && <small className="zip-consultation-error">{v.errors.name}</small>}
              </label>
              <label className="zip-field">Email address
                <input name="email" type="email" autoComplete="email" value={v.form.email} onChange={event => invoke(this, v.change, event)} placeholder="you@example.com" required />
                {v.errors.email && <small className="zip-consultation-error">{v.errors.email}</small>}
              </label>
              <label className="zip-field zip-consultation-reason">What would you like help with?
                <textarea name="notes" rows="3" maxLength="500" value={v.form.notes} onChange={event => invoke(this, v.change, event)} placeholder="A short note helps your expert prepare." required />
                {v.errors.notes && <small className="zip-consultation-error">{v.errors.notes}</small>}
              </label>
            </div>

            <button type="submit" className="zip-consultation-submit">Review booking <span className="material-symbols-outlined">arrow_forward</span></button>
            <p className="zip-consultation-footnote">Check the expert, appointment, fee and payment status before you confirm.</p>
          </form>}
        </section>
      </main>
      <Footer />
      <BridgeStatus logic={this} />
    </div>
  }
}

export default connectPage(Connected, 'Book')
