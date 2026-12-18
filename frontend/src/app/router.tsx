
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom'

import { MainLayout } from '../layouts/MainLayout'
import { LoginPage } from '../features/auth/LoginPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { MDDashboardPage } from '../features/dashboard/MDDashboardPage'
import { CustomerEnquiriesPage } from '../features/customers/CustomerEnquiriesPage'
import { ModulePage } from '../features/ModulePage'
import { EngineeringPage } from '../features/engineering/EngineeringPage'
import { PartMasterPage } from '../features/engineering/pages/PartMasterPage'
import { DrawingManagementPage } from '../features/engineering/pages/DrawingManagementPage'
import { TechnicalReviewPage } from '../features/engineering/pages/TechnicalReviewPage'
import { QuotationsPage } from '../features/commercial/pages/QuotationsPage'
import { ConfigurationManagementPage } from '../features/engineering/pages/ConfigurationManagementPage'
import { CustomerPurchaseOrdersPage } from '../features/commercial/pages/CustomerPurchaseOrdersPage'
import { WorkOrdersPage } from '../features/production/pages/WorkOrdersPage'
import { EngineeringTaskManagementPage } from '../features/engineering/pages/EngineeringTaskManagementPage'
import { BOMRoutingPage } from '../features/bom/pages/BOMRoutingPage'
import { InventoryManagementPage } from '../features/inventory/pages/InventoryManagementPage'
import { ProcurementManagementPage } from '../features/procurement/pages/ProcurementManagementPage'
import { ProductionManagementPage } from '../features/production/pages/ProductionManagementPage'
import { QualityControlPage } from '../features/quality/pages/QualityControlPage'
import { DispatchManagementPage } from '../features/dispatch/pages/DispatchManagementPage'
import WelcomePage from '../features/home/WelcomePage'

type DemoRole = 'MD' | 'UNIT_ADMIN' | 'MANAGER' | 'EMPLOYEE'
type DemoUnit = 'Peenya' | 'Hebbal' | 'Devanahalli' | 'All Units'

interface DemoUser {
  email: string
  role: DemoRole
  unit: DemoUnit
  name: string
}

function getDemoUser(): DemoUser | null {
  try {
    const storedUser = localStorage.getItem('aerocore_demo_user')

    if (!storedUser) return null

    const user = JSON.parse(storedUser) as DemoUser

    const validRoles: DemoRole[] = [
      'MD',
      'UNIT_ADMIN',
      'MANAGER',
      'EMPLOYEE',
    ]

    const validUnits: DemoUnit[] = [
      'Peenya',
      'Hebbal',
      'Devanahalli',
      'All Units',
    ]

    if (!validRoles.includes(user.role) || !validUnits.includes(user.unit)) {
      return null
    }

    if (user.role === 'MD' && user.unit !== 'All Units') {
      return null
    }

    if (user.role !== 'MD' && user.unit === 'All Units') {
      return null
    }

    return user
  } catch {
    return null
  }
}

function RequireAuth() {
  const user = getDemoUser()

  return user ? <MainLayout /> : <Navigate to="/login" replace />
}

function RequireMD() {
  const user = getDemoUser()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return user.role === 'MD'
    ? <Outlet />
    : <Navigate to="/dashboard" replace />
}

function RequireUnitUser() {
  const user = getDemoUser()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return user.role !== 'MD'
    ? <Outlet />
    : <Navigate to="/md-dashboard" replace />
}



export const router = createBrowserRouter([
  // Public welcome page
  {
    path: '/',
    element: <WelcomePage />,
  },

  // Public login page
  {
    path: '/login',
    element: <LoginPage />,
  },

  // Protected ERP application
  {
    element: <RequireAuth />,
    children: [
      {
        element: <RequireUnitUser />,
        children: [
          {
            path: 'dashboard',
            element: <DashboardPage />,
          },
        ],
      },
      {
        element: <RequireMD />,
        children: [
          {
            path: 'md-dashboard',
            element: <MDDashboardPage />,
          },
        ],
      },
      {
        path: 'customer-enquiries',
        element: <CustomerEnquiriesPage />,
      },
      {
        path: 'modules/:moduleId',
        element: <ModulePage />,
      },
      {
        path: 'engineering',
        element: <EngineeringPage />,
      },
      {
        path: 'engineering/part-master',
        element: <PartMasterPage />,
      },
      {
        path: 'engineering/drawings',
        element: <DrawingManagementPage />,
      },
      {
        path: 'engineering/technical-review',
        element: <TechnicalReviewPage />,
      },
      {
        path: 'engineering/configurations',
        element: <ConfigurationManagementPage />,
      },
      {
        path: 'engineering/tasks',
        element: <EngineeringTaskManagementPage />,
      },
      {
        path: 'engineering/:section',
        element: <EngineeringPage />,
      },
      {
        path: 'quotations',
        element: <QuotationsPage />,
      },
      {
        path: 'customer-pos',
        element: <CustomerPurchaseOrdersPage />,
      },
      {
        path: 'work-orders',
        element: <WorkOrdersPage />,
      },
      {
        path: 'modules/bom',
        element: <BOMRoutingPage />,
      },
      {
        path: 'modules/production',
        element: <ProductionManagementPage />,
      },
      {
        path: 'modules/inventory',
        element: <InventoryManagementPage />,
      },
      {
        path: 'modules/procurement',
        element: <ProcurementManagementPage />,
      },
      {
        path: 'modules/quality',
        element: <QualityControlPage />,
      },
      {
        path: 'modules/dispatch',
        element: <DispatchManagementPage />,
      },
    ],
  },

  // Unknown routes
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
