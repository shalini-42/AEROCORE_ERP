
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Plane,
  Bell,
  Search,
  ChevronRight,
  LogOut,
} from 'lucide-react'

type DemoUser = {
  email: string
  role: string
  unit: string
  name: string
}

function getDemoUser(): DemoUser | null {
  try {
    const storedUser = localStorage.getItem('aerocore_demo_user')

    return storedUser ? (JSON.parse(storedUser) as DemoUser) : null
  } catch {
    return null
  }
}

export function MainLayout() {
  const location = useLocation()
  const navigate = useNavigate()

  const user = getDemoUser()

  const homePath =
    user?.role === 'MD' ? '/md-dashboard' : '/dashboard'

  const currentPage =
    location.pathname === '/dashboard'
      ? 'Dashboard'
      : location.pathname === '/md-dashboard'
        ? 'MD Dashboard'
        : location.pathname === '/customer-enquiries'
          ? 'Customer Enquiries'
          : location.pathname
              .split('/')
              .pop()
              ?.replaceAll('-', ' ') ?? 'Dashboard'

  const displayName = user?.name
    ? user.name.charAt(0).toUpperCase() + user.name.slice(1)
    : 'Administrator'

  function handleLogout() {
    localStorage.removeItem('aerocore_demo_user')
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <header className="top-header">
        <Link to={homePath} className="brand">
          <div className="brand-mark">
            <Plane size={23} />
          </div>

          <div>
            <h1>AEROCORE</h1>
            <span>AEROSPACE MANUFACTURING ERP</span>
          </div>
        </Link>

        <div className="header-center">
          <div className="system-status">
            <span className="status-dot" />
            Manufacturing Operations
          </div>
        </div>

        <div className="header-actions">
          <button className="icon-button" aria-label="Search">
            <Search size={19} />
          </button>

          <button className="icon-button" aria-label="Notifications">
            <Bell size={19} />
            <span className="notification-dot" />
          </button>

          <div className="profile">
            <div className="profile-avatar">
              {displayName.slice(0, 2).toUpperCase()}
            </div>

            <div className="profile-info">
              <strong>{displayName}</strong>
              <span>
                {user?.role?.replaceAll('_', ' ') ?? 'Administrator'}
                {' · '}
                {user?.unit ?? 'All Units'}
              </span>
            </div>
          </div>

          <button
            className="icon-button"
            aria-label="Logout"
            title="Logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
          </button>
        </div>
      </header>

      <main className="main-content">
        <div className="breadcrumb">
          <Link to={homePath}>Home</Link>

          {location.pathname !== homePath && (
            <>
              <ChevronRight size={14} />
              <span className="breadcrumb-current">
                {currentPage}
              </span>
            </>
          )}
        </div>

        <Outlet />
      </main>

      <footer className="app-footer">
        <span>© 2026 AEROCORE ERP</span>
        <span>Aerospace Precision Manufacturing Platform</span>
      </footer>
    </div>
  )
}
