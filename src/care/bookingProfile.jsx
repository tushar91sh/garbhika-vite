import { Link } from 'react-router-dom'
import { L } from '../i18n/Locale.jsx'
import './mother-onboarding.css'

export const isMotherAccount = user => ['mother', 'user'].includes(user?.role)

export function needsMotherProfile(user) {
  return isMotherAccount(user) && !(user.bookingProfileComplete ?? (user.profile?.completed === true))
}

export function motherProfilePath(next) {
  return next ? '/onboarding?next=' + encodeURIComponent(next) : '/dashboard/profile'
}

export function CompleteProfileNotice({ next, showLink = true, headingId }) {
  return (
    <section className="mother-booking-notice" role="status">
      <span className="material-symbols-outlined" aria-hidden="true">info</span>
      <div>
        <L as="strong" id={headingId}>Complete your profile to book a session</L>
        <L as="p">You can explore your dashboard now. Save your journey stage and accept the terms and privacy policy to start booking.</L>
      </div>
      {showLink && <Link to={motherProfilePath(next)} className="mother-profile-link"><L>Complete your profile</L></Link>}
    </section>
  )
}
