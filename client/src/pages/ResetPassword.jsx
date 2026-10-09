import { useState, useEffect } from 'react'
import { ArrowLeft, Check, Eye, EyeOff } from 'lucide-react'
import { verifyResetToken, resetPassword } from '../lib/api'

const pageClassName = [
  'min-h-svh overflow-y-auto bg-[#170b04] px-4 py-8 text-[#f4dfc2]',
  "font-[Georgia,'Times_New_Roman',serif] max-sm:px-3 max-sm:py-3",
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

function ResetPassword() {
  const [status, setStatus] = useState('loading') // loading | valid | invalid | done
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')

  // Extract token from URL: /reset-password/<token>
  const token = window.location.pathname.split('/reset-password/')[1]

  useEffect(() => {
    if (!token) { setStatus('invalid'); return }
    verifyResetToken(token)
      .then(() => setStatus('valid'))
      .catch(() => setStatus('invalid'))
  }, [token])

  async function handleSubmit(event) {
    event.preventDefault()
    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }
    try {
      await resetPassword(token, password)
      setStatus('done')
    } catch (error) {
      setMessage(error.message || 'Something went wrong. Please try again.')
    }
  }

  const passwordToggle = (
    <button
      className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center border-0 bg-transparent text-[#bca38d] hover:text-[#f4dfc2]"
      type="button"
      aria-label={showPassword ? 'Hide password' : 'Show password'}
      onClick={() => setShowPassword((v) => !v)}
    >
      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
    </button>
  )

  if (status === 'loading') {
    return (
      <main className={`${pageClassName} grid place-items-center`}>
        <p className="text-[#c9ad8c]">Verifying link…</p>
      </main>
    )
  }

  if (status === 'invalid') {
    return (
      <main className={`${pageClassName} grid place-items-center`}>
        <section className="w-full max-w-[480px] bg-[#351d0f] px-[clamp(24px,6vw,58px)] py-10 text-center shadow-[0_24px_80px_rgba(0,0,0,0.32)]">
          <h1 className="font-['Cinzel',Georgia,serif] text-[clamp(1.4rem,4vw,1.9rem)] font-bold uppercase text-[#f4dfc2]">
            Link expired
          </h1>
          <p className="mt-3 mb-8 text-[#c8aa89]">
            This reset link is invalid or has expired. Links are valid for 15 minutes.
          </p>
          <a href="/login" className={primaryButtonClassName} style={{ textDecoration: 'none' }}>
            <ArrowLeft size={16} aria-hidden="true" />
            Back to login
          </a>
        </section>
      </main>
    )
  }

  if (status === 'done') {
    return (
      <main className={`${pageClassName} grid place-items-center`}>
        <section className="w-full max-w-[480px] bg-[#351d0f] px-[clamp(24px,6vw,58px)] py-10 text-center shadow-[0_24px_80px_rgba(0,0,0,0.32)]">
          <div className="mx-auto mb-6 grid size-16 place-items-center rounded-full border border-[#cfa96d] bg-[rgba(207,169,109,0.1)] text-[#d7aa61]">
            <Check size={30} aria-hidden="true" />
          </div>
          <h1 className="font-['Cinzel',Georgia,serif] text-[clamp(1.4rem,4vw,1.9rem)] font-bold uppercase text-[#f4dfc2]">
            Password reset!
          </h1>
          <p className="mt-3 mb-8 text-[#c8aa89]">
            Your password has been updated. All devices have been logged out.
          </p>
          <a href="/login" className={primaryButtonClassName} style={{ textDecoration: 'none' }}>
            Sign in
          </a>
        </section>
      </main>
    )
  }

  return (
    <main className={`${pageClassName} grid place-items-center`}>
      <section
        className="mx-auto w-full max-w-[480px] bg-[#351d0f] px-[clamp(24px,6vw,58px)] py-10 shadow-[0_24px_80px_rgba(0,0,0,0.3)]"
        aria-labelledby="reset-title"
      >
        <header className="mb-8 text-center">
          <h1
            className="font-['Cinzel',Georgia,serif] text-[clamp(1.75rem,4vw,2.25rem)] leading-tight font-bold text-[#f4dfc2] uppercase"
            id="reset-title"
          >
            Reset password
          </h1>
          <p className="mt-2 text-[0.92rem] text-[#c9ad8c]">Choose and confirm your new password</p>
        </header>

        <form className="grid gap-[19px]" onSubmit={handleSubmit}>
          <label className="grid gap-1.5 text-[0.75rem] font-semibold text-[#e9cfad]">
            <span>New Password</span>
            <span className="relative block">
              <input
                className={`${inputClassName} pr-11`}
                name="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setMessage('') }}
                placeholder="Enter a new password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
              />
              {passwordToggle}
            </span>
          </label>

          <label className="grid gap-1.5 text-[0.75rem] font-semibold text-[#e9cfad]">
            <span>Confirm Password</span>
            <span className="relative block">
              <input
                className={inputClassName}
                name="confirmPassword"
                value={confirmPassword}
                onChange={(e) => { setConfirmPassword(e.target.value); setMessage('') }}
                placeholder="Enter your password again"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
              />
            </span>
          </label>

          {message && (
            <p
              className="border-l-2 border-[#d7aa61] bg-[rgba(19,9,3,0.34)] px-3 py-2 font-sans text-[0.8rem] text-[#efd4b0]"
              role="alert"
            >
              {message}
            </p>
          )}

          <button className={primaryButtonClassName} type="submit">
            Reset password
          </button>
        </form>

        <div className="mt-6 flex justify-center border-t border-[rgba(231,198,151,0.18)] pt-5">
          <a
            href="/login"
            className="inline-flex items-center gap-2 text-[0.88rem] text-[#d7a95d] hover:text-[#f0ca83]"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back to login
          </a>
        </div>
      </section>
    </main>
  )
}

export default ResetPassword
