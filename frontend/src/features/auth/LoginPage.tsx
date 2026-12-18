
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plane,
  ShieldCheck,
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  Building2,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'
import './LoginPage.css'

type Role = 'MD' | 'UNIT_ADMIN' | 'MANAGER' | 'EMPLOYEE'

type Unit = 'Peenya' | 'Hebbal' | 'Devanahalli' | 'All Units'

interface DemoUser {
  email: string
  role: Role
  unit: Unit
  name: string
}

export function LoginPage() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('UNIT_ADMIN')
  const [unit, setUnit] = useState<Unit>('Peenya')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const cleanEmail = email.trim()

    if (!cleanEmail || !password.trim()) {
      setError('Please enter your email address and password.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    const selectedUnit: Unit = role === 'MD' ? 'All Units' : unit

    const demoUser: DemoUser = {
      email: cleanEmail,
      role,
      unit: selectedUnit,
      name: cleanEmail.split('@')[0],
    }

    try {
      localStorage.setItem(
        'aerocore_demo_user',
        JSON.stringify(demoUser),
      )

      navigate(role === 'MD' ? '/md-dashboard' : '/dashboard', {
  replace: true,
})
    } catch {
      setError('Unable to save your demo session. Please try again.')
    }
  }

  return (
    <div className="auth-page">

      {/* LEFT BRANDING PANEL */}
      <section className="auth-visual">

        <div className="auth-brand">
          <div className="auth-brand-icon">
            <Plane size={27} />
          </div>

          <div>
            <strong>AEROCORE</strong>
            <span>AEROSPACE MANUFACTURING ERP</span>
          </div>
        </div>

        <div className="auth-visual-content">

          <span className="auth-eyebrow">
            PRECISION • PERFORMANCE • CONTROL
          </span>

          <h1>
            Engineering excellence.
            <br />
            Operational intelligence.
          </h1>

          <p>
            One connected platform for aerospace manufacturing,
            engineering, quality and production operations.
            Manage every stage with accuracy, visibility and control.
          </p>

          <div className="auth-visual-stats">

            <div>
              <strong>03</strong>
              <span>Manufacturing Units</span>
            </div>

            <div>
              <strong>01</strong>
              <span>Connected Platform</span>
            </div>

          </div>

          <div className="auth-unit-list">

            <div>
              <CheckCircle2 size={16} />
              Peenya Manufacturing Unit
            </div>

            <div>
              <CheckCircle2 size={16} />
              Hebbal Manufacturing Unit
            </div>

            <div>
              <CheckCircle2 size={16} />
              Devanahalli Manufacturing Unit
            </div>

          </div>
        </div>

        <div className="auth-visual-footer">
          AEROCORE ERP · 2026
          <span>Built for aerospace precision manufacturing</span>
        </div>

      </section>

      {/* RIGHT LOGIN PANEL */}
      <section className="auth-form-side">

        <form className="auth-form" onSubmit={handleLogin}>

          <div className="auth-mobile-brand">
            <Plane size={25} />
            <span>AEROCORE</span>
          </div>

          <div className="auth-form-heading">

            <span className="auth-eyebrow">
              WELCOME BACK
            </span>

            <h2>Sign in to your workspace</h2>

            <p>
              Enter your account details to access manufacturing
              operations and business information.
            </p>

          </div>

          {/* EMAIL */}
          <label className="auth-label" htmlFor="login-email">
            Email address
          </label>

          <div className="auth-input-wrap">
            <Mail size={18} />

            <input
              id="login-email"
              type="email"
              placeholder="name@company.com"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          {/* PASSWORD */}
          <label className="auth-label" htmlFor="login-password">
            Password
          </label>

          <div className="auth-input-wrap">
            <LockKeyhole size={18} />

            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowPassword((previous) => !previous)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          {/* ROLE */}
          <label className="auth-label" htmlFor="login-role">
            Access role
          </label>

          <div className="auth-input-wrap">
            <ShieldCheck size={18} />

            <select
              id="login-role"
              className="auth-select auth-select-inside"
              value={role}
              onChange={(event) => {
                setRole(event.target.value as Role)
                setError('')
              }}
            >
              <option value="MD">Managing Director (MD)</option>
              <option value="UNIT_ADMIN">Unit Administrator</option>
              <option value="MANAGER">Manager</option>
              <option value="EMPLOYEE">Employee</option>
            </select>
          </div>

          {/* UNIT */}
          <label className="auth-label" htmlFor="login-unit">
            Manufacturing unit
          </label>

          <div className="auth-input-wrap">
            <Building2 size={18} />

            <select
              id="login-unit"
              className="auth-select auth-select-inside"
              value={role === 'MD' ? 'All Units' : unit}
              disabled={role === 'MD'}
              onChange={(event) => {
                setUnit(event.target.value as Unit)
                setError('')
              }}
            >
              {role === 'MD' ? (
                <option value="All Units">All Manufacturing Units</option>
              ) : (
                <>
                  <option value="Peenya">Peenya</option>
                  <option value="Hebbal">Hebbal</option>
                  <option value="Devanahalli">Devanahalli</option>
                </>
              )}
            </select>
          </div>

          {role === 'MD' && (
            <p className="auth-unit-hint">
              MD access includes all three manufacturing units.
            </p>
          )}

          {/* ERROR */}
          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          {/* SUBMIT */}
          <button
            type="submit"
            className="auth-submit"
          >
            <span>Sign in to AEROCORE</span>
            <ArrowRight size={18} />
          </button>

          {/* SECURITY */}
          <div className="auth-security-note">
            <ShieldCheck size={17} />

            <span>
              Frontend demo access · Authentication not connected
            </span>
          </div>

          <div className="auth-bottom-text">
            AEROCORE Aerospace Manufacturing Platform
          </div>

        </form>

      </section>

    </div>
  )
}
