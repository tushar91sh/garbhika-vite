import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import AuthShell from '../components/common/AuthShell.jsx'
import { MotherProfile } from '../care/Mother.jsx'
import { L } from '../i18n/Locale.jsx'
import { homePathFor, safeNext } from '../components/routing/Guards.jsx'
import { isMotherAccount, needsMotherProfile } from '../care/bookingProfile.jsx'
import '../care/care.css'

export default function Onboarding() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useSelector(state => state.auth.user)
  const params = new URLSearchParams(location.search)
  const next = safeNext(params.get('next'))

  if (!isMotherAccount(user)) return <Navigate to={homePathFor(user)} replace/>

  if (params.get('verified') === '1') {
    const profilePath = next ? '/onboarding?next=' + encodeURIComponent(next) : '/onboarding'
    return (
      <AuthShell hideTabs title="Email verified" subtitle="Choose how you’d like to continue.">
        <div className="mother-onboarding-choices">
          <div className="mother-onboarding-choice">
            <Link replace to={profilePath} className="mother-profile-link"><L>Complete your profile</L></Link>
            <L as="p">{needsMotherProfile(user) ? 'Set up your care profile so you can book sessions.' : 'Review or update your care profile.'}</L>
          </div>
          <div className="mother-onboarding-choice">
            <Link replace to="/dashboard" className="mother-profile-link mother-onboarding-secondary"><L>Go to dashboard</L></Link>
            <L as="p">{needsMotherProfile(user) ? 'Explore your dashboard and complete your profile later.' : 'Continue to your dashboard.'}</L>
          </div>
        </div>
      </AuthShell>
    )
  }

  return (
    <section className="care-root care-public">
      <L as="h1">Complete your profile</L>
      <L as="p">Tell us your stage and choose how you want to share information with your care team.</L>
      <MotherProfile onSaved={() => navigate(next || '/dashboard', { replace: true })}/>
    </section>
  )
}
