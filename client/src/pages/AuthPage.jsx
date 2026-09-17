import { useState } from 'react'
import { ArrowLeft, Check, Eye, EyeOff } from 'lucide-react'
import { register, login } from '../lib/api'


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

const pageClassName = [
  'min-h-svh overflow-y-auto bg-[#170b04] px-4 py-8 text-[#f4dfc2]',
  "font-[Georgia,'Times_New_Roman',serif] max-sm:px-3 max-sm:py-3",
  'motion-reduce:[&_*]:scroll-auto motion-reduce:[&_*]:transition-none',
].join(' ')

const inputClassName = [
  'min-h-11 w-full rounded-[7px] border border-transparent bg-[#533d2e] px-3.5 py-2.5',
  'font-sans text-[0.86rem] font-normal text-[#fff3df] outline-none placeholder:text-[#a98f7c]',
  'transition-[border-color,background,box-shadow] duration-150',
  'focus:border-[#cda566] focus:bg-[#5b4332] focus:shadow-[0_0_0_3px_rgba(205,165,102,0.12)]',
  'autofill:[-webkit-text-fill-color:#fff3df] autofill:shadow-[inset_0_0_0_1000px_#533d2e]',
].join(' ')

const primaryButtonClassName = [
  "flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[7px] border-0 bg-[#f6d8b1] px-5",
  "font-['Cinzel',Georgia,serif] text-[0.85rem] font-bold text-[#351d10]",
  'transition-[background,transform,box-shadow] duration-150 hover:-translate-y-px hover:bg-[#ffe5c3] hover:shadow-[0_9px_24px_rgba(14,6,2,0.28)] active:translate-y-0',
].join(' ')

const textLinkClassName =
  'font-sans text-[0.82rem] font-semibold text-[#d7a95d] underline-offset-4 hover:text-[#f0ca83] hover:underline'

function AuthInput({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = 'text',
  autoComplete,
  required = false,
  showRequired = required,
  inputMode,
  pattern,
  maxLength,
  title,
  trailing,
}) {
  return (
    <label className="grid gap-1.5 text-[0.75rem] font-semibold text-[#e9cfad]">
      <span>
        {label}
        {showRequired && <span aria-hidden="true">*</span>}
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

  async function handleSubmit(event) {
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

    try {
      if (isSignup) {
        await register(form)
        setIsComplete(true)
      } else {
        await login(form.email, form.password)
        // Redirect to /play after successful login
        window.location.href = '/'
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
      <main className={`${pageClassName} grid place-items-center`}>
        <section
          className="w-full max-w-[650px] bg-[#351d0f] px-[clamp(28px,7vw,72px)] py-16 text-center shadow-[0_24px_80px_rgba(0,0,0,0.32)]"
          aria-live="polite"
        >
          <div className="mx-auto mb-6 grid size-16 place-items-center rounded-full border border-[#cfa96d] bg-[rgba(207,169,109,0.1)] text-[#d7aa61]">
            <Check size={30} aria-hidden="true" />
          </div>
          <h1 className="font-['Cinzel',Georgia,serif] text-[clamp(1.8rem,5vw,2.4rem)] font-bold uppercase">
            {isSignup ? 'Signed up!' : 'Logged in!'}
          </h1>
          <p className="mx-auto mt-3 mb-8 max-w-md text-[#c8aa89]">
            {isSignup
              ? `Welcome, ${form.name}. Your team registration is ready.`
              : `Welcome back. You are logged in as ${form.email}.`}
          </p>
          <button className={primaryButtonClassName} type="button" onClick={() => window.location.href = isSignup ? '/login' : '/play'}>
            <ArrowLeft size={16} aria-hidden="true" />
            {isSignup ? 'Go to login' : 'Continue to play'}
          </button>

        </section>
      </main>
    )
  }

  return (
    <main className={`${pageClassName} ${isSignup ? '' : 'grid place-items-center'}`}>
      <section
        className={`mx-auto w-full bg-[#351d0f] shadow-[0_24px_80px_rgba(0,0,0,0.3)] ${
          isSignup
            ? 'max-w-[1060px] px-[clamp(22px,5vw,64px)] py-8 sm:py-10'
            : 'max-w-[650px] px-[clamp(24px,6vw,58px)] py-10'
        }`}
        aria-labelledby="auth-title"
      >
        <header className={`${isSignup ? 'mb-7' : 'mb-8'} text-center`}>
          <h1
            className="font-['Cinzel',Georgia,serif] text-[clamp(1.75rem,4vw,2.25rem)] leading-tight font-bold text-[#f4dfc2] uppercase"
            id="auth-title"
          >
            {authTitle}
          </h1>
          <p className="mt-2 text-[0.92rem] text-[#c9ad8c]">{authSubtitle}</p>
        </header>

        <form className={isSignup ? 'grid gap-5' : 'grid gap-[19px]'} onSubmit={handleSubmit}>
          {isSignup && (
            <>
              <AuthInput
                label="Team ID"
                name="teamId"
                value={form.teamId}
                onChange={updateField}
                placeholder="Enter your Team ID"
                autoComplete="off"
                required
              />

              <section className="grid gap-4" aria-labelledby="team-leader-heading">
                <h2
                  className="font-['Cinzel',Georgia,serif] text-[1.1rem] font-bold text-[#e8c9a3]"
                  id="team-leader-heading"
                >
                  Team Leader Details
                </h2>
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
              </section>

              <section className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2" aria-label="Player two and password details">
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
                  showRequired={false}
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
                  placeholder="Enter institute name"
                  autoComplete="off"
                  showRequired={false}
                />
                <AuthInput
                  label="Delegate ID"
                  name="playerTwoDelegateId"
                  value={form.playerTwoDelegateId}
                  onChange={updateField}
                  placeholder="Enter delegate ID"
                  autoComplete="off"
                  showRequired={false}
                />
                <AuthInput
                  label="Password"
                  name="password"
                  value={form.password}
                  onChange={updateField}
                  placeholder="Enter a strong password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  showRequired={false}
                  trailing={passwordToggle}
                />
                <AuthInput
                  label="Confirm Password"
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={updateField}
                  placeholder="Confirm your password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  showRequired={false}
                />
              </section>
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
              showRequired={false}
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
              showRequired={false}
            />
          )}

          {!isSignup && !isForgotEmail && !isForgotOtp && (
            <AuthInput
              label={isForgotPassword ? 'New Password' : 'Password'}
              name="password"
              value={form.password}
              onChange={updateField}
              placeholder={isForgotPassword ? 'Enter a new password' : 'Enter your password'}
              type={showPassword ? 'text' : 'password'}
              autoComplete={isForgotPassword ? 'new-password' : 'current-password'}
              required
              showRequired={false}
              trailing={passwordToggle}
            />
          )}

          {isForgotPassword && (
            <AuthInput
              label="Confirm Password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={updateField}
              placeholder="Enter your password again"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              showRequired={false}
            />
          )}

          {mode === 'login' && (
            <div className="-mt-0.5 flex items-center justify-between gap-4 font-sans text-[0.8rem] max-sm:flex-col max-sm:items-start max-sm:gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-[#c6a986]">
                <input className="m-0 size-[15px] accent-[#d7a95d]" type="checkbox" />
                <span>Remember me</span>
              </label>
              <button
                className="cursor-pointer border-0 bg-transparent p-0 text-[#d7a95d] hover:text-[#f0ca83] hover:underline hover:underline-offset-4"
                type="button"
                onClick={() => changeMode('forgot-email')}
              >
                Forgot password?
              </button>
            </div>
          )}

          {message && (
            <p
              className="border-l-2 border-[#d7aa61] bg-[rgba(19,9,3,0.34)] px-3 py-2 font-sans text-[0.8rem] text-[#efd4b0]"
              role="alert"
            >
              {message}
            </p>
          )}

          <button className={primaryButtonClassName} type="submit">
            {isSignup
              ? 'Register'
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
          <div className="mt-6 flex justify-center border-t border-[rgba(231,198,151,0.18)] pt-5">
            <button
              className="inline-flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-[0.88rem] text-[#d7a95d] hover:text-[#f0ca83]"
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
          </div>
        ) : (
          <p className="mt-4 text-center text-[0.84rem] text-[#c5a782]">
            {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
            <a className={textLinkClassName} href={isSignup ? '/login' : '/register'}>
              {isSignup ? 'Sign in' : 'Register here'}
            </a>
          </p>
        )}
      </section>
    </main>
  )
}

export default AuthPage
