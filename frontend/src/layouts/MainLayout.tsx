
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Plane,
  Bell,
  Search,
  ChevronRight,
  LogOut,
  LayoutDashboard,
  Users,
  FileText,
  Settings,
  Cog,
  Boxes,
  ShoppingCart,
  Factory,
  ClipboardCheck,
  Truck,
  Menu,
  X,
} from 'lucide-react'
import './MainLayout.css'
import { useState } from 'react'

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

const navigation = [
  {
    label: 'OVERVIEW',
    items: [
      { title: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { title: 'MD Dashboard', path: '/md-dashboard', icon: LayoutDashboard, mdOnly: true },
    ],
  },
  {
  label: 'CUSTOMER & COMMERCIAL',
  items: [
    { title: 'Customer Enquiries', path: '/customer-enquiries', icon: Users },
    { title: 'Quotations', path: '/quotations', icon: FileText },
    { title: 'Customer Purchase Orders', path: '/customer-pos', icon: ShoppingCart },
  ],
},
  {
    label: 'ENGINEERING',
    items: [
      { title: 'Engineering', path: '/engineering', icon: Cog },
      { title: 'Part Master', path: '/engineering/part-master', icon: Boxes },
      { title: 'Drawing Management', path: '/engineering/drawings', icon: FileText },
      { title: 'Technical Review', path: '/engineering/technical-review', icon: ClipboardCheck },
      { title: 'Engineering Task Management', path: '/engineering/tasks', icon: ClipboardCheck },
      { title: 'Configuration Management', path: '/engineering/configurations', icon: ClipboardCheck },
    ],
  },
 {
  label: 'MANUFACTURING',
  items: [
    { title: 'BOM & Routing', path: '/modules/bom', icon: Boxes },
    { title: 'Procurement', path: '/modules/procurement', icon: ShoppingCart },
    { title: 'Inventory', path: '/modules/inventory', icon: Boxes },
    { title: 'Work Order Management', path: '/work-orders', icon: Factory },
    { title: 'Production', path: '/modules/production', icon: Factory },
    { title: 'Quality Control', path: '/modules/quality', icon: ClipboardCheck },
    { title: 'Dispatch', path: '/modules/dispatch', icon: Truck },
  ],
},
]

export function MainLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const user = getDemoUser()
  const isMD = user?.role === 'MD'

  const homePath = isMD ? '/md-dashboard' : '/dashboard'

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

  function isActive(path: string) {
    if (path === '/dashboard' || path === '/md-dashboard') {
      return location.pathname === path
    }

    if (path === '/engineering') {
      return location.pathname === '/engineering'
    }

    return location.pathname === path
  }

  return (
    <div className="app-shell">
      <header className="top-header">
        <button
          className="mobile-menu-button"
          type="button"
          aria-label="Toggle navigation"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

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
          <button className="icon-button" type="button" aria-label="Search">
            <Search size={19} />
          </button>

          <button className="icon-button" type="button" aria-label="Notifications">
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
            type="button"
            aria-label="Logout"
            title="Logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <button
          className="sidebar-mobile-overlay"
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside className={`app-sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-heading">
          <span>WORKSPACE</span>
          <span className="sidebar-unit">{user?.unit ?? 'All Units'}</span>
        </div>

        <nav className="sidebar-navigation">
          {navigation.map((group) => {
            const items = group.items.filter(
              (item) => !item.mdOnly || isMD,
            )

            return (
              <div className="sidebar-group" key={group.label}>
                <p className="sidebar-group-label">{group.label}</p>

                {items.map((item) => {
                  const Icon = item.icon
                  const active = isActive(item.path)

                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`sidebar-link ${active ? 'active' : ''}`}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Icon size={17} />
                      <span>{item.title}</span>
                      {active && <span className="sidebar-active-indicator" />}
                    </Link>
                  )
                })}
              </div>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-icon">
            <Settings size={17} />
          </div>
          <div>
            <strong>AEROCORE ERP</strong>
            <span>Precision Manufacturing</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <div className="breadcrumb">
          <Link to={homePath}>Home</Link>
          {location.pathname !== homePath && (
            <>
              <ChevronRight size={14} />
              <span className="breadcrumb-current">{currentPage}</span>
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
