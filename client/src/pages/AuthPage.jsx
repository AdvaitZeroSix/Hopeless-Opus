import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import { register, login, forgotPassword } from '../lib/api'
import assetMap from '../story/cloudinaryAssetMap.json'

const backgroundVideo = assetMap['assets/home-page-bg.mp4']


const initialForm = {
  teamId: '',
  name: '',
  email: '',
  phone: '',
  registrationNumber: '',
  institute: '',
  delegateId: '',
  playerTwoName: '',
  playerTwoEmail: '',
  playerTwoPhone: '',
  playerTwoRegistrationNumber: '',
  playerTwoInstitute: '',
  playerTwoDelegateId: '',
  otp: '',
  password: '',
  confirmPassword: '',
}

const emptyPlayerTwo = Object.fromEntries(
  Object.keys(initialForm).filter((key) => key.startsWith('playerTwo')).map((key) => [key, '']),
)

const inputClassName = [
  'min-h-11 w-full rounded-[4px] border border-[#6e4a26] bg-[rgba(12,6,2,0.55)] px-3.5 py-2.5',
  'font-sans text-[0.9rem] font-normal tracking-normal text-[#fff3df] normal-case outline-none placeholder:text-[#8f7560]',
  'transition-[border-color,box-shadow] duration-150 hover:border-[#8a5f30]',
  'focus:border-[#e8b65c] focus:shadow-[0_0_0_3px_rgba(232,182,92,0.18)]',
  'autofill:[-webkit-text-fill-color:#fff3df] autofill:shadow-[inset_0_0_0_1000px_#1e1007]',
].join(' ')

const primaryButtonClassName = [
  'flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#f3cf86]/60 px-5',
  'bg-[linear-gradient(180deg,#f0c56f,#c98f3c)] shadow-[inset_0_1px_0_rgba(255,240,200,0.6),0_6px_18px_rgba(0,0,0,0.35)]',
  "font-['Cinzel',Georgia,serif] text-[0.9rem] font-bold tracking-[0.12em] text-[#2a1508] uppercase",
  'transition-[filter,transform] duration-150 hover:-translate-y-px hover:brightness-110 active:translate-y-0',
].join(' ')

const textLinkClassName =
  'font-semibold text-[#e8b65c] underline-offset-4 hover:text-[#f6d48e] hover:underline'

// Same backdrop as Home and Rules so the auth pages read as part of the site.
// The layers are fixed so the long register form scrolls over a still scene.
function AuthShell({ children }) {
  return (
    <main className="relative isolate min-h-svh w-full overflow-x-hidden bg-[#17100b] text-[#f4dfc2] [font-family:Georgia,'Times_New_Roman',serif]">
      <video
        className="fixed inset-0 z-[-3] h-full w-full object-cover object-center"
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
      >
        <source src={backgroundVideo} type="video/mp4" />
      </video>
      <div
        className="pointer-events-none fixed inset-0 z-[-2] bg-[radial-gradient(ellipse_at_center,rgba(14,7,3,0.4),rgba(10,5,2,0.85))]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-[2px] z-[-1] border border-[#bb8736]/[0.78] shadow-[inset_0_0_0_3px_rgba(38,19,8,0.48),inset_0_0_0_4px_rgba(205,153,67,0.35)]"
        aria-hidden="true"
      />
      <Navbar />
      <div className="flex min-h-[calc(100svh-63px)] items-center justify-center px-4 pt-6 pb-12 max-sm:px-3 max-sm:pt-4">
        {children}
      </div>
    </main>
  )
}

const cornerClassName = 'pointer-events-none absolute size-5 border-[#e8b65c]/80 max-sm:size-3.5'

function AuthCard({ wide = false, className = '', children, ...props }) {
  return (
    <section
      className={`relative w-full ${wide ? 'max-w-[960px]' : 'max-w-[480px]'} border border-[#965d19]/80 bg-[linear-gradient(165deg,rgba(36,18,8,0.94),rgba(66,40,20,0.9))] px-[clamp(20px,5vw,48px)] py-10 shadow-[inset_0_0_0_3px_rgba(23,11,4,0.6),inset_0_0_0_4px_rgba(171,109,34,0.45),0_28px_80px_rgba(0,0,0,0.6)] backdrop-blur-[3px] max-sm:py-8 ${className}`}
      {...props}
    >
      <span className={`${cornerClassName} top-2 left-2 border-t-2 border-l-2`} aria-hidden="true" />
      <span className={`${cornerClassName} top-2 right-2 border-t-2 border-r-2`} aria-hidden="true" />
      <span className={`${cornerClassName} bottom-2 left-2 border-b-2 border-l-2`} aria-hidden="true" />
      <span className={`${cornerClassName} right-2 bottom-2 border-r-2 border-b-2`} aria-hidden="true" />
      {children}
    </section>
  )
}

function Ornament() {
  return (
    <span className="flex items-center justify-center gap-3 text-[10px] text-[#c58a3a]" aria-hidden="true">
      <span className="h-px w-14 bg-gradient-to-r from-transparent to-[#c58a3a]" />
      ✦
      <span className="h-px w-14 bg-gradient-to-l from-transparent to-[#c58a3a]" />
    </span>
  )
}

function FormSection({ id, title, hint, children }) {
  return (
    <section className="grid content-start gap-4" aria-labelledby={id}>
      <header className="grid gap-1">
        <h2
          className="flex items-center gap-3 font-['Cinzel',Georgia,serif] text-[0.95rem] font-bold tracking-[0.1em] text-[#e8b65c] uppercase"
          id={id}
        >
          {title}
          <span className="h-px flex-1 bg-gradient-to-r from-[#965d19]/80 to-transparent" aria-hidden="true" />
        </h2>
        {hint && <p className="text-[0.82rem] text-[#b59674]">{hint}</p>}
      </header>
      {children}
    </section>
  )
}

function AuthInput({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = 'text',
  autoComplete,
  required = false,
  optional = false,
  inputMode,
  pattern,
  maxLength,
  title,
  trailing,
}) {
  return (
    <label className="grid gap-1.5 text-[0.72rem] font-bold tracking-[0.08em] text-[#dcc09a] uppercase">
      <span>
        {label}
        {optional && <span className="ml-1.5 font-normal tracking-normal text-[#9c8064] normal-case">(optional)</span>}
      </span>
      <span className="relative block">
        <input
          className={`${inputClassName} ${trailing ? 'pr-11' : ''}`}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          type={type}
          autoComplete={autoComplete}
          required={required}
          inputMode={inputMode}
          pattern={pattern}
          maxLength={maxLength}
          title={title}
        />
        {trailing}
      </span>
    </label>
  )
}

function AuthPage({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode)
  const [form, setForm] = useState(initialForm)
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [isComplete, setIsComplete] = useState(false)
  const [hasPlayerTwo, setHasPlayerTwo] = useState(true)

  const isSignup = mode === 'signup'
  const isForgotEmail = mode === 'forgot-email'
  const isForgotOtp = mode === 'forgot-otp'
  const isForgotPassword = mode === 'forgot-password'
  const isForgotFlow = isForgotEmail || isForgotOtp || isForgotPassword
  const needsPasswordConfirmation = isSignup || isForgotPassword

  const authTitle = isSignup
    ? 'Register'
    : isForgotEmail
      ? 'Forgot password'
      : isForgotOtp
        ? 'Verify OTP'
        : isForgotPassword
          ? 'Reset password'
          : 'Welcome back'

  const authSubtitle = isSignup
    ? 'Join the adventure and create your gaming profile'
    : isForgotEmail
      ? "Enter your email and we'll send you a link to reset your password"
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

  async function handleSubmit(event) {
    event.preventDefault()

    if (isForgotEmail) {
      try {
        const data = await forgotPassword(form.email)
        setMessage(data.message)
      } catch (error) {
        setMessage(error.message || 'Something went wrong. Please try again.')
      }
      return
    }

    if (needsPasswordConfirmation && form.password !== form.confirmPassword) {
      setMessage('Your passwords do not match.')
      return
    }

    setMessage('')

    try {
      if (isSignup) {
        // Keep typed player 2 details while toggling, but never send them for a solo team.
        await register(hasPlayerTwo ? form : { ...form, ...emptyPlayerTwo })
        setIsComplete(true)
      } else {
        const data = await login(form.email, form.password)
        window.location.href = data.user?.mustChangePassword ? '/change-password' : data.user?.role === 'admin' ? '/admin' : '/'
      }
    } catch (error) {
      setMessage(error.message || 'An error occurred. Please try again.')
    }
  }

  const passwordToggle = (
    <button
      className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center border-0 bg-transparent text-[#bca38d] hover:text-[#f4dfc2]"
      type="button"
      aria-label={showPassword ? 'Hide password' : 'Show password'}
      onClick={() => setShowPassword((visible) => !visible)}
    >
      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
    </button>
  )

  if (isComplete) {
    return (
      <AuthShell>
        <AuthCard className="text-center" aria-live="polite">
          <div className="mx-auto mb-6 grid size-16 place-items-center rounded-full border border-[#e8b65c]/70 bg-[rgba(232,182,92,0.1)] text-[#e8b65c] shadow-[0_0_24px_rgba(232,182,92,0.2)]">
            <Check size={30} aria-hidden="true" />
          </div>
          <Ornament />
          <h1 className="mt-3 font-['Cinzel',Georgia,serif] text-[clamp(1.6rem,5vw,2.2rem)] font-bold tracking-[0.06em] text-[#f6e3c4] uppercase">
            Signed up!
          </h1>
          <p className="mx-auto mt-3 mb-8 max-w-sm text-[#cfb08a]">
            Welcome, {form.name}. Your team registration is ready.
          </p>
          <button className={primaryButtonClassName} type="button" onClick={() => window.location.href = '/login'}>
            Go to login
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </AuthCard>
      </AuthShell>
    )
  }

  const passwordInput = (
    <AuthInput
      label={isForgotPassword ? 'New Password' : 'Password'}
      name="password"
      value={form.password}
      onChange={updateField}
      placeholder={isSignup ? 'Create a strong password' : isForgotPassword ? 'Enter a new password' : 'Enter your password'}
      type={showPassword ? 'text' : 'password'}
      autoComplete={isSignup || isForgotPassword ? 'new-password' : 'current-password'}
      required
      trailing={passwordToggle}
    />
  )

  const confirmPasswordInput = (
    <AuthInput
      label="Confirm Password"
      name="confirmPassword"
      value={form.confirmPassword}
      onChange={updateField}
      placeholder="Enter the password again"
      type={showPassword ? 'text' : 'password'}
      autoComplete="new-password"
      required
    />
  )

  return (
    <AuthShell>
      <AuthCard wide={isSignup} aria-labelledby="auth-title">
        <header className="mb-8 text-center">
          <Ornament />
          <h1
            className="mt-3 font-['Cinzel',Georgia,serif] text-[clamp(1.6rem,4vw,2.2rem)] leading-tight font-bold tracking-[0.06em] text-[#f6e3c4] uppercase [text-shadow:0_2px_8px_rgba(0,0,0,0.5)]"
            id="auth-title"
          >
            {authTitle}
          </h1>
          <p className="mt-2 text-[0.95rem] text-[#cfb08a]">{authSubtitle}</p>
        </header>

        <form className={isSignup ? 'grid gap-9' : 'grid gap-5'} onSubmit={handleSubmit}>
          {isSignup && (
            <>
              <FormSection id="team-heading" title="Team">
                <div className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
                  <AuthInput
                    label="Team ID"
                    name="teamId"
                    value={form.teamId}
                    onChange={updateField}
                    placeholder="Enter your Team ID"
                    autoComplete="off"
                    required
                  />
                  <fieldset className="m-0 min-w-0 border-0 p-0">
                    <legend className="mb-1.5 p-0 text-[0.72rem] font-bold tracking-[0.08em] text-[#dcc09a] uppercase">
                      Players
                    </legend>
                    <div className="grid min-h-11 grid-cols-2 gap-1 rounded-[4px] border border-[#6e4a26] bg-[rgba(12,6,2,0.55)] p-1">
                      {[[false, 'Solo'], [true, 'Team of two']].map(([value, label]) => (
                        <label
                          key={label}
                          className={`grid cursor-pointer place-items-center rounded-[3px] font-sans text-[0.88rem] transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#e8b65c] ${
                            hasPlayerTwo === value
                              ? 'bg-[linear-gradient(180deg,#f0c56f,#c98f3c)] font-semibold text-[#2a1508]'
                              : 'text-[#cfb08a] hover:text-[#f6e3c4]'
                          }`}
                        >
                          <input
                            className="sr-only"
                            type="radio"
                            name="playerCount"
                            checked={hasPlayerTwo === value}
                            onChange={() => setHasPlayerTwo(value)}
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
              </FormSection>

              <div className={`grid grid-cols-1 gap-x-8 gap-y-9 ${hasPlayerTwo ? 'md:grid-cols-2' : ''}`}>
                <FormSection id="team-leader-heading" title="Team Leader">
                  <div className={`grid gap-4 ${hasPlayerTwo ? '' : 'md:grid-cols-2 md:gap-x-8'}`}>
                    <AuthInput
                      label="Name"
                      name="name"
                      value={form.name}
                      onChange={updateField}
                      placeholder="Enter your full name"
                      autoComplete="name"
                      required
                    />
                    <AuthInput
                      label="Email"
                      name="email"
                      value={form.email}
                      onChange={updateField}
                      placeholder="Enter your email address"
                      type="email"
                      autoComplete="email"
                      required
                    />
                    <AuthInput
                      label="Phone"
                      name="phone"
                      value={form.phone}
                      onChange={updateField}
                      placeholder="Enter your phone number"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      required
                    />
                    <AuthInput
                      label="Registration Number"
                      name="registrationNumber"
                      value={form.registrationNumber}
                      onChange={updateField}
                      placeholder="Enter your registration number"
                      autoComplete="off"
                      required
                    />
                    <AuthInput
                      label="Institute"
                      name="institute"
                      value={form.institute}
                      onChange={updateField}
                      placeholder="Enter your institute"
                      autoComplete="organization"
                      required
                    />
                    <AuthInput
                      label="Delegate ID"
                      name="delegateId"
                      value={form.delegateId}
                      onChange={updateField}
                      placeholder="Enter your delegate ID"
                      autoComplete="off"
                      required
                    />
                  </div>
                </FormSection>

                {hasPlayerTwo && (
                  <FormSection id="player-two-heading" title="Player Two">
                    <AuthInput
                      label="Name"
                      name="playerTwoName"
                      value={form.playerTwoName}
                      onChange={updateField}
                      placeholder="Enter player 2's full name"
                      autoComplete="off"
                      required
                    />
                    <AuthInput
                      label="Email"
                      name="playerTwoEmail"
                      value={form.playerTwoEmail}
                      onChange={updateField}
                      placeholder="Enter player 2's email"
                      type="email"
                      autoComplete="off"
                      required
                    />
                    <AuthInput
                      label="Phone"
                      name="playerTwoPhone"
                      value={form.playerTwoPhone}
                      onChange={updateField}
                      placeholder="Enter player 2's phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="off"
                      optional
                    />
                    <AuthInput
                      label="Registration Number"
                      name="playerTwoRegistrationNumber"
                      value={form.playerTwoRegistrationNumber}
                      onChange={updateField}
                      placeholder="Enter player 2's registration number"
                      autoComplete="off"
                      required
                    />
                    <AuthInput
                      label="Institute"
                      name="playerTwoInstitute"
                      value={form.playerTwoInstitute}
                      onChange={updateField}
                      placeholder="Enter player 2's institute"
                      autoComplete="off"
                      optional
                    />
                    <AuthInput
                      label="Delegate ID"
                      name="playerTwoDelegateId"
                      value={form.playerTwoDelegateId}
                      onChange={updateField}
                      placeholder="Enter player 2's delegate ID"
                      autoComplete="off"
                      optional
                    />
                  </FormSection>
                )}
              </div>

              <FormSection id="password-heading" title="Team Password">
                <div className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
                  {passwordInput}
                  {confirmPasswordInput}
                </div>
              </FormSection>
            </>
          )}

          {!isSignup && !isForgotOtp && !isForgotPassword && (
            <AuthInput
              label="Email Address"
              name="email"
              value={form.email}
              onChange={updateField}
              placeholder="Enter your email"
              type="email"
              autoComplete="email"
              required
            />
          )}

          {isForgotOtp && (
            <AuthInput
              label="Email Verification Code"
              name="otp"
              value={form.otp}
              onChange={updateField}
              placeholder="Enter the 6-digit OTP"
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength="6"
              title="Enter the six-digit OTP sent to your email"
              required
            />
          )}

          {!isSignup && !isForgotEmail && !isForgotOtp && (
            <div className="grid gap-2">
              {passwordInput}
              {mode === 'login' && (
                <button
                  className="cursor-pointer justify-self-end border-0 bg-transparent p-0 text-[0.84rem] text-[#e8b65c] hover:text-[#f6d48e] hover:underline hover:underline-offset-4"
                  type="button"
                  onClick={() => changeMode('forgot-email')}
                >
                  Forgot password?
                </button>
              )}
            </div>
          )}

          {isForgotPassword && confirmPasswordInput}

          {message && (
            <p
              className="border-l-2 border-[#e8b65c] bg-[rgba(12,6,2,0.55)] px-3 py-2 font-sans text-[0.84rem] text-[#f4dfc2]"
              role="alert"
            >
              {message}
            </p>
          )}

          <button className={`${primaryButtonClassName} ${isSignup ? 'md:mx-auto md:max-w-xs' : ''}`} type="submit">
            {isSignup
              ? 'Register'
              : isForgotEmail
                ? 'Send reset link'
                : isForgotOtp
                  ? 'Verify OTP'
                  : isForgotPassword
                    ? 'Reset password'
                    : 'Sign in'}
          </button>
        </form>

        <div className="mt-7 flex justify-center border-t border-[#965d19]/40 pt-5 text-[0.9rem] text-[#cfb08a]">
          {isForgotFlow ? (
            <button
              className="inline-flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-[#e8b65c] hover:text-[#f6d48e]"
              type="button"
              onClick={
                isForgotPassword
                  ? returnToOtpStep
                  : isForgotOtp
                    ? returnToEmailStep
                    : () => changeMode('login')
              }
            >
              <ArrowLeft size={15} aria-hidden="true" />
              {isForgotPassword ? 'Back to OTP' : isForgotOtp ? 'Change email' : 'Back to login'}
            </button>
          ) : (
            <p>
              {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
              <a className={textLinkClassName} href={isSignup ? '/login' : '/register'}>
                {isSignup ? 'Sign in' : 'Register here'}
              </a>
            </p>
          )}
        </div>
      </AuthCard>
    </AuthShell>
  )
}

export default AuthPage
