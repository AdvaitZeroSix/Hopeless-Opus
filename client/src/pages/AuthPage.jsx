import { useState } from 'react'
import { ArrowLeft, Check, Eye, EyeOff, KeyRound, LockKeyhole, Mail, UserRound } from 'lucide-react'
import './AuthPage.css'

const initialForm = {
  name: '',
  email: '',
  otp: '',
  password: '',
  confirmPassword: '',
}

function AuthPage({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode)
  const [form, setForm] = useState(initialForm)
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [isComplete, setIsComplete] = useState(false)

  const isSignup = mode === 'signup'
  const isForgotEmail = mode === 'forgot-email'
  const isForgotOtp = mode === 'forgot-otp'
  const isForgotPassword = mode === 'forgot-password'
  const isForgotFlow = isForgotEmail || isForgotOtp || isForgotPassword
  const needsPasswordConfirmation = isSignup || isForgotPassword
  const authTitle = isSignup
    ? 'Create an account'
    : isForgotEmail
      ? 'Forgot password'
      : isForgotOtp
        ? 'Verify OTP'
        : isForgotPassword
          ? 'Reset password'
          : 'Welcome back'
  const authSubtitle = isSignup
    ? 'Begin your journey into the unknown'
    : isForgotEmail
      ? 'Enter your email to receive a verification code'
      : isForgotOtp
        ? `Enter the code sent to ${form.email}`
        : isForgotPassword
          ? 'Choose and confirm your new password'
          : 'Sign in to continue to your account'

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setMessage('')
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setForm(initialForm)
    setMessage('')
    setIsComplete(false)
    setShowPassword(false)
  }

  function returnToEmailStep() {
    setMode('forgot-email')
    setForm({ ...initialForm, email: form.email })
    setMessage('')
    setShowPassword(false)
  }

  function returnToOtpStep() {
    setMode('forgot-otp')
    setForm({ ...initialForm, email: form.email, otp: form.otp })
    setMessage('')
    setShowPassword(false)
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (isForgotEmail) {
      setMode('forgot-otp')
      setMessage('')
      return
    }

    if (isForgotOtp) {
      setMode('forgot-password')
      setMessage('')
      return
    }

    if (needsPasswordConfirmation && form.password !== form.confirmPassword) {
      setMessage('Your passwords do not match.')
      return
    }

    if (isForgotPassword) {
      setMode('login')
      setForm({ ...initialForm, email: form.email })
      setShowPassword(false)
      setMessage('Password reset successfully. Log in with your new password.')
      return
    }

    setMessage('')
    setIsComplete(true)
  }

  if (isComplete) {
    return (
      <main className="auth-page">
        <div className="auth-ambient-light auth-ambient-light--one" />
        <div className="auth-ambient-light auth-ambient-light--two" />

        <section className="auth-success-card" aria-live="polite">
          <div className="auth-success-icon">
            <Check aria-hidden="true" />
          </div>
          <p className="auth-eyebrow">Hopeless Opus</p>
          <h1>{isSignup ? 'Signed up!' : 'Logged in!'}</h1>
          <p>
            {isSignup
              ? `Welcome, ${form.name}. Your account is ready.`
              : `Welcome back. You are logged in as ${form.email}.`}
          </p>
          <button className="auth-primary-button" type="button" onClick={() => changeMode(mode)}>
            <ArrowLeft size={17} aria-hidden="true" />
            Back to {isSignup ? 'sign up' : 'login'}
          </button>
        </section>
      </main>
    )
  }

  return (
    <main className="auth-page">
      <div className="auth-ambient-light auth-ambient-light--one" />
      <div className="auth-ambient-light auth-ambient-light--two" />

      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand-mark" aria-hidden="true">
          <span>H</span>
        </div>

        <div className="auth-page-heading">
          <p className="auth-eyebrow">Hopeless Opus</p>
          <h1 id="auth-title">{authTitle}</h1>
          <p>{authSubtitle}</p>
        </div>

        <form onSubmit={handleSubmit}>
          {isSignup && (
            <label className="auth-field">
              <span>Full name</span>
              <span className="auth-input-wrap">
                <UserRound size={17} aria-hidden="true" />
                <input
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={form.name}
                  onChange={updateField}
                  required
                />
              </span>
            </label>
          )}

          {!isForgotOtp && !isForgotPassword && (
            <label className="auth-field">
              <span>Email address</span>
              <span className="auth-input-wrap">
                <Mail size={17} aria-hidden="true" />
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={updateField}
                  required
                />
              </span>
            </label>
          )}

          {isForgotOtp && (
            <label className="auth-field">
              <span>Email verification code</span>
              <span className="auth-input-wrap">
                <KeyRound size={17} aria-hidden="true" />
                <input
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Enter the 6-digit OTP"
                  value={form.otp}
                  onChange={updateField}
                  pattern="[0-9]{6}"
                  maxLength="6"
                  title="Enter the six-digit OTP sent to your email"
                  required
                />
              </span>
            </label>
          )}

          {!isForgotEmail && !isForgotOtp && (
            <label className="auth-field">
              <span>{isForgotPassword ? 'New password' : 'Password'}</span>
              <span className="auth-input-wrap">
                <LockKeyhole size={17} aria-hidden="true" />
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={needsPasswordConfirmation ? 'new-password' : 'current-password'}
                  placeholder={isForgotPassword ? 'Enter a new password' : 'Enter your password'}
                  value={form.password}
                  onChange={updateField}
                  minLength="6"
                  required
                />
                <button
                  className="auth-visibility-button"
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
          )}

          {needsPasswordConfirmation && (
            <label className="auth-field">
              <span>Confirm password</span>
              <span className="auth-input-wrap">
                <LockKeyhole size={17} aria-hidden="true" />
                <input
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Enter your password again"
                  value={form.confirmPassword}
                  onChange={updateField}
                  minLength="6"
                  required
                />
              </span>
            </label>
          )}

          {mode === 'login' && (
            <div className="auth-form-options">
              <label className="auth-remember-me">
                <input type="checkbox" />
                <span>Remember me</span>
              </label>
              <button
                className="auth-text-button"
                type="button"
                onClick={() => changeMode('forgot-email')}
              >
                Forgot password?
              </button>
            </div>
          )}

          {message && <p className="auth-form-message" role="alert">{message}</p>}

          <button className="auth-primary-button" type="submit">
            {isSignup
              ? 'Create account'
              : isForgotEmail
                ? 'Send OTP'
                : isForgotOtp
                  ? 'Verify OTP'
                  : isForgotPassword
                    ? 'Reset password'
                    : 'Sign in'}
          </button>
        </form>

        {isForgotFlow ? (
          <div className="auth-page-switch">
            <button
              className="auth-back-button"
              type="button"
              onClick={
                isForgotPassword
                  ? returnToOtpStep
                  : isForgotOtp
                    ? returnToEmailStep
                    : () => changeMode('login')
              }
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {isForgotPassword ? 'Back to OTP' : isForgotOtp ? 'Change email' : 'Back to login'}
            </button>
          </div>
        ) : (
          <div className="auth-page-switch">
            <span>{isSignup ? 'Already have an account?' : "Don't have an account?"}</span>
            <button className="auth-text-button" type="button" onClick={() => changeMode(isSignup ? 'login' : 'signup')}>
              {isSignup ? 'Sign in' : 'Sign up here'}
            </button>
          </div>
        )}
      </section>
    </main>
  )
}

export default AuthPage
