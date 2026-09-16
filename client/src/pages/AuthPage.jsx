import { useState } from 'react'
import { ArrowLeft, Check, Eye, EyeOff, KeyRound, LockKeyhole, Mail, UserRound } from 'lucide-react'

const pageClassName = [
  'relative isolate grid min-h-svh place-items-center overflow-x-hidden overflow-y-auto px-5 py-[42px]',
  "font-sans text-[#f4dfc2] [background:radial-gradient(circle_at_50%_20%,rgba(117,74,36,0.22),transparent_36%),linear-gradient(145deg,#100701,#1b0d04_45%,#261205)]",
  "before:pointer-events-none before:fixed before:inset-0 before:-z-20 before:opacity-[0.18] before:content-['']",
  'before:[background-image:radial-gradient(circle_at_center,rgba(255,255,255,0.35)_0_0.6px,transparent_0.8px)] before:[background-size:4px_4px]',
  'max-[520px]:items-start max-[520px]:px-3 max-[520px]:py-[18px]',
  'motion-reduce:[&_*]:scroll-auto motion-reduce:[&_*]:transition-none',
].join(' ')

const ambientLightClassName =
  'pointer-events-none fixed -z-10 size-[420px] rounded-full bg-[#e09b45] opacity-[0.11] blur-[100px]'

const cardClassName = [
  'w-full max-w-[620px] border border-[rgba(224,187,128,0.5)] bg-[rgba(59,40,25,0.94)]',
  'rounded-[22px] shadow-[0_30px_90px_rgba(0,0,0,0.43),inset_0_1px_rgba(255,255,255,0.035)] backdrop-blur-[18px]',
].join(' ')

const eyebrowClassName =
  'mb-2.5 text-[0.67rem] font-semibold tracking-[0.24em] text-[#d6ab5c] uppercase'

const headingClassName =
  "m-0 font-['Cinzel',Georgia,serif] text-[clamp(1.65rem,5vw,2.2rem)] leading-[1.15] tracking-[0.025em] text-[#f4dfc2] uppercase"

const fieldClassName =
  "grid gap-2 font-[Georgia,'Times_New_Roman',serif] text-[0.94rem] font-semibold text-[#e8d1b2]"

const inputWrapClassName = [
  'flex min-h-12 items-center gap-2.5 rounded-lg border border-[rgba(244,218,177,0.12)] bg-[rgba(111,86,65,0.46)] px-3.5',
  'text-[rgba(244,223,194,0.62)] transition-[border-color,box-shadow,background] duration-150',
  'focus-within:border-[rgba(222,176,99,0.74)] focus-within:bg-[rgba(115,87,63,0.58)] focus-within:shadow-[0_0_0_3px_rgba(211,164,89,0.1)]',
].join(' ')

const inputClassName = [
  'min-w-0 flex-1 border-0 bg-transparent text-[0.88rem] leading-none font-normal text-[#fff2df] outline-none',
  'placeholder:text-[rgba(226,204,174,0.5)]',
  'autofill:[-webkit-text-fill-color:#fff2df] autofill:shadow-[inset_0_0_0_1000px_#59432f]',
].join(' ')

const textButtonClassName =
  'cursor-pointer border-0 bg-transparent p-0 font-[inherit] text-[#d6ab5c] hover:text-[#efca7f] hover:underline hover:underline-offset-[3px]'

const primaryButtonClassName = [
  "inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-transparent bg-[#f5d8b2] px-[18px]",
  "font-['Cinzel',Georgia,serif] text-[0.89rem] leading-none font-bold tracking-[0.045em] text-[#372012] shadow-[0_8px_22px_rgba(19,8,2,0.22)]",
  'transition-[transform,background,box-shadow] duration-150 hover:-translate-y-px hover:bg-[#ffe6c6] hover:shadow-[0_10px_28px_rgba(19,8,2,0.32)] active:translate-y-0',
].join(' ')

const pageSwitchClassName =
  "mt-[27px] flex flex-wrap items-center justify-center gap-[7px] border-t border-[rgba(221,187,137,0.28)] pt-6 font-[Georgia,'Times_New_Roman',serif] text-[0.95rem] text-[#c9ad89]"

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
      <main className={pageClassName}>
        <div className={`${ambientLightClassName} -top-[180px] -left-[100px]`} />
        <div className={`${ambientLightClassName} -right-[100px] -bottom-[220px]`} />

        <section
          className={`${cardClassName} px-[clamp(28px,7vw,72px)] py-16 text-center max-[520px]:mt-[15vh] max-[520px]:rounded-2xl max-[520px]:px-6 max-[520px]:py-12`}
          aria-live="polite"
        >
          <div className="mx-auto mb-[25px] grid size-[66px] place-items-center rounded-full border border-[rgba(224,187,128,0.7)] bg-[rgba(215,172,92,0.1)] text-[#d6ab5c] shadow-[0_0_36px_rgba(215,172,92,0.12)] [&_svg]:size-[30px]">
            <Check aria-hidden="true" />
          </div>
          <p className={eyebrowClassName}>Hopeless Opus</p>
          <h1 className={headingClassName}>{isSignup ? 'Signed up!' : 'Logged in!'}</h1>
          <p className="mx-auto mt-[13px] mb-[29px] leading-[1.6] text-[#c9ad89]">
            {isSignup
              ? `Welcome, ${form.name}. Your account is ready.`
              : `Welcome back. You are logged in as ${form.email}.`}
          </p>
          <button className={primaryButtonClassName} type="button" onClick={() => changeMode(mode)}>
            <ArrowLeft size={17} aria-hidden="true" />
            Back to {isSignup ? 'sign up' : 'login'}
          </button>
        </section>
      </main>
    )
  }

  return (
    <main className={pageClassName}>
      <div className={`${ambientLightClassName} -top-[180px] -left-[100px]`} />
      <div className={`${ambientLightClassName} -right-[100px] -bottom-[220px]`} />

      <section
        className={`${cardClassName} px-[clamp(28px,6vw,64px)] pt-[42px] pb-9 max-[520px]:rounded-2xl max-[520px]:px-5 max-[520px]:pt-[30px] max-[520px]:pb-[26px]`}
        aria-labelledby="auth-title"
      >
        <div
          className="mx-auto mb-[18px] grid size-[42px] rotate-45 place-items-center border border-[rgba(224,187,128,0.58)] text-[#d6ab5c] max-[520px]:mb-[15px]"
          aria-hidden="true"
        >
          <span className="-rotate-45 font-['Cinzel',Georgia,serif] text-[18px] leading-none font-bold">H</span>
        </div>

        <div className="mb-[30px] text-center max-[520px]:mb-[25px]">
          <p className={eyebrowClassName}>Hopeless Opus</p>
          <h1 className={headingClassName} id="auth-title">{authTitle}</h1>
          <p className="mt-[9px] font-[Georgia,'Times_New_Roman',serif] text-[1.02rem] text-[#c9ad89]">{authSubtitle}</p>
        </div>

        <form className="grid gap-[19px]" onSubmit={handleSubmit}>
          {isSignup && (
            <label className={fieldClassName}>
              <span>Full name</span>
              <span className={inputWrapClassName}>
                <UserRound size={17} aria-hidden="true" />
                <input
                  className={inputClassName}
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
            <label className={fieldClassName}>
              <span>Email address</span>
              <span className={inputWrapClassName}>
                <Mail size={17} aria-hidden="true" />
                <input
                  className={inputClassName}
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
            <label className={fieldClassName}>
              <span>Email verification code</span>
              <span className={inputWrapClassName}>
                <KeyRound size={17} aria-hidden="true" />
                <input
                  className={inputClassName}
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
            <label className={fieldClassName}>
              <span>{isForgotPassword ? 'New password' : 'Password'}</span>
              <span className={inputWrapClassName}>
                <LockKeyhole size={17} aria-hidden="true" />
                <input
                  className={inputClassName}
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
                  className="grid cursor-pointer place-items-center border-0 bg-transparent p-0 text-[rgba(244,223,194,0.65)]"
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
            <label className={fieldClassName}>
              <span>Confirm password</span>
              <span className={inputWrapClassName}>
                <LockKeyhole size={17} aria-hidden="true" />
                <input
                  className={inputClassName}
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
            <div className="-mt-0.5 flex items-center justify-between gap-4 text-[0.82rem] max-[520px]:flex-col max-[520px]:items-start max-[520px]:gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-[#c9ad89]">
                <input className="m-0 size-[15px] accent-[#d6ab5c]" type="checkbox" />
                <span>Remember me</span>
              </label>
              <button
                className={textButtonClassName}
                type="button"
                onClick={() => changeMode('forgot-email')}
              >
                Forgot password?
              </button>
            </div>
          )}

          {message && (
            <p
              className="-mt-[3px] border-l-2 border-[#d6ab5c] bg-[rgba(29,15,6,0.35)] px-2.5 py-[7px] text-[0.81rem] text-[#edd5b4]"
              role="alert"
            >
              {message}
            </p>
          )}

          <button className={primaryButtonClassName} type="submit">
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
          <div className={pageSwitchClassName}>
            <button
              className="inline-flex cursor-pointer items-center gap-[7px] border-0 bg-transparent p-0 font-[inherit] text-[#d6ab5c] hover:text-[#efca7f]"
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
          <div className={pageSwitchClassName}>
            <span>{isSignup ? 'Already have an account?' : "Don't have an account?"}</span>
            <button className={textButtonClassName} type="button" onClick={() => changeMode(isSignup ? 'login' : 'signup')}>
              {isSignup ? 'Sign in' : 'Sign up here'}
            </button>
          </div>
        )}
      </section>
    </main>
  )
}

export default AuthPage
