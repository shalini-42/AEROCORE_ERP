
import { Link } from 'react-router-dom'
import {
  Users,
  PencilRuler,
  GitBranch,
  ShoppingCart,
  Boxes,
  Factory,
  ClipboardCheck,
  PackageCheck,
  ArrowUpRight,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  CalendarDays,
  Plus,
  Building2,
} from 'lucide-react'
import './DashboardPage.css'

type Unit = 'Peenya' | 'Hebbal' | 'Devanahalli' | 'All Units'

interface DemoUser {
  email: string
  role: 'MD' | 'UNIT_ADMIN' | 'MANAGER' | 'EMPLOYEE'
  unit: Unit
  name: string
}

interface UnitMetrics {
  workOrders: number
  engineeringReviews: number
  qualityPassRate: number
  pendingDeliveries: number
  inProgress: number
  completed: number
  onHold: number
}

const unitData: Record<Exclude<Unit, 'All Units'>, UnitMetrics> = {
  Peenya: {
    workOrders: 42,
    engineeringReviews: 8,
    qualityPassRate: 97.2,
    pendingDeliveries: 12,
    inProgress: 18,
    completed: 32,
    onHold: 4,
  },
  Hebbal: {
    workOrders: 36,
    engineeringReviews: 7,
    qualityPassRate: 96.4,
    pendingDeliveries: 10,
    inProgress: 14,
    completed: 27,
    onHold: 3,
  },
  Devanahalli: {
    workOrders: 50,
    engineeringReviews: 9,
    qualityPassRate: 98.1,
    pendingDeliveries: 20,
    inProgress: 22,
    completed: 38,
    onHold: 5,
  },
}

const emptyMetrics: UnitMetrics = {
  workOrders: 0,
  engineeringReviews: 0,
  qualityPassRate: 0,
  pendingDeliveries: 0,
  inProgress: 0,
  completed: 0,
  onHold: 0,
}

function getDemoUser(): DemoUser | null {
  try {
    const storedUser = localStorage.getItem('aerocore_demo_user')

    if (!storedUser) return null

    return JSON.parse(storedUser) as DemoUser
  } catch {
    return null
  }
}

function getMetrics(unit: Unit): UnitMetrics {
  if (unit !== 'All Units') {
    return unitData[unit] ?? emptyMetrics
  }

  const units = Object.values(unitData)

  return {
    workOrders: units.reduce((sum, item) => sum + item.workOrders, 0),
    engineeringReviews: units.reduce(
      (sum, item) => sum + item.engineeringReviews,
      0,
    ),
    qualityPassRate:
      units.reduce((sum, item) => sum + item.qualityPassRate, 0) /
      units.length,
    pendingDeliveries: units.reduce(
      (sum, item) => sum + item.pendingDeliveries,
      0,
    ),
    inProgress: units.reduce((sum, item) => sum + item.inProgress, 0),
    completed: units.reduce((sum, item) => sum + item.completed, 0),
    onHold: units.reduce((sum, item) => sum + item.onHold, 0),
  }
}

const modules = [
  {
    title: 'Customer Enquiry',
    description: 'Manage customer requirements, RFQs and quotations.',
    icon: Users,
    color: 'blue',
    path: '/customer-enquiries',
    count: '12 Open',
  },
  {
    title: 'Engineering',
    description: 'Part designs, technical drawings and revisions.',
    icon: PencilRuler,
    color: 'purple',
    path: '/engineering',
    count: '08 Reviews',
  },
  {
    title: 'BOM & Routing',
    description: 'Bill of materials and manufacturing process planning.',
    icon: GitBranch,
    color: 'green',
    path: '/modules/bom',
    count: '24 Active',
  },
  {
    title: 'Procurement',
    description: 'Purchase requests, suppliers and purchase orders.',
    icon: ShoppingCart,
    color: 'orange',
    path: '/modules/procurement',
    count: '06 Pending',
  },
  {
    title: 'Inventory',
    description: 'Raw materials, stock and material traceability.',
    icon: Boxes,
    color: 'cyan',
    path: '/modules/inventory',
    count: '156 Items',
  },
  {
    title: 'Production',
    description: 'Work orders, CNC operations and production tracking.',
    icon: Factory,
    color: 'indigo',
    path: '/modules/production',
    count: '18 Running',
  },
  {
    title: 'Quality Control',
    description: 'Inspection, FAI and non-conformance management.',
    icon: ClipboardCheck,
    color: 'teal',
    path: '/modules/quality',
    count: '05 Inspections',
  },
  {
    title: 'Dispatch',
    description: 'Final approval, packing and customer deliveries.',
    icon: PackageCheck,
    color: 'rose',
    path: '/modules/dispatch',
    count: '04 Ready',
  },
]

export function DashboardPage() {
  const user = getDemoUser()

  const selectedUnit: Unit =
    user?.unit === 'Peenya' ||
    user?.unit === 'Hebbal' ||
    user?.unit === 'Devanahalli'
      ? user.unit
      : 'All Units'

  const metrics = getMetrics(selectedUnit)

  const stats = [
    {
      title: 'Active Work Orders',
      value: metrics.workOrders.toString(),
      change: 'Production workload',
      icon: Factory,
      color: 'blue',
    },
    {
      title: 'Engineering Reviews',
      value: metrics.engineeringReviews.toString(),
      change: 'Awaiting review',
      icon: PencilRuler,
      color: 'purple',
    },
    {
      title: 'Quality Pass Rate',
      value: `${metrics.qualityPassRate.toFixed(1)}%`,
      change: 'Illustrative metric',
      icon: CheckCircle2,
      color: 'green',
    },
    {
      title: 'Pending Deliveries',
      value: metrics.pendingDeliveries.toString(),
      change: 'Dispatch pipeline',
      icon: PackageCheck,
      color: 'orange',
    },
  ]

  const unitLabel =
    selectedUnit === 'All Units'
      ? 'All Manufacturing Units'
      : `${selectedUnit} Manufacturing Unit`

  return (
    <div className="dashboard-page">
      <section className="welcome-section">
        <div>
          <span className="eyebrow">OPERATIONS OVERVIEW</span>

          <h2>
            {selectedUnit === 'All Units'
              ? 'Manufacturing Dashboard'
              : `${selectedUnit} Dashboard`}
          </h2>

          <p>
            Monitor manufacturing operations, engineering, quality and
            production activities.
          </p>

          <div className="module-count" style={{ marginTop: 12 }}>
            <Building2 size={15} />
            {' '}{unitLabel}
          </div>
        </div>

        <Link to="/customer-enquiries" className="primary-button">
          <Plus size={18} />
          New Customer Enquiry
        </Link>
      </section>

      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div className="stat-card" key={stat.title}>
              <div className={`stat-icon ${stat.color}`}>
                <Icon size={22} />
              </div>

              <div className="stat-details">
                <span>{stat.title}</span>
                <strong>{stat.value}</strong>
                <small>{stat.change}</small>
              </div>

              <ArrowUpRight className="stat-arrow" size={17} />
            </div>
          )
        })}
      </section>

      <section className="section-heading">
        <div>
          <span className="eyebrow">WORKSPACE</span>
          <h3>Manufacturing Modules</h3>
          <p>Select a module to start its workflow.</p>
        </div>

        <span className="module-count">08 MODULES</span>
      </section>

      <section className="module-grid">
        {modules.map((module) => {
          const Icon = module.icon

          return (
            <Link
              to={module.path}
              className="module-card"
              key={module.title}
            >
              <div className="module-card-top">
                <div className={`module-icon ${module.color}`}>
                  <Icon size={25} />
                </div>

                <ArrowUpRight size={19} className="module-arrow" />
              </div>

              <h4>{module.title}</h4>
              <p>{module.description}</p>

              <div className="module-card-footer">
                <span>{module.count}</span>
                <span className="open-module">
                  Open module <ArrowUpRight size={14} />
                </span>
              </div>
            </Link>
          )
        })}
      </section>

      <section className="bottom-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Activities</h3>
              <p>Latest manufacturing workflow updates</p>
            </div>

            <Clock3 size={19} />
          </div>

          <div className="activity-item">
            <div className="activity-icon blue">
              <Users size={17} />
            </div>

            <div>
              <strong>Customer enquiry received</strong>
              <p>New aerospace component RFQ registered.</p>
              <small>{selectedUnit} · Sample activity</small>
            </div>
          </div>

          <div className="activity-item">
            <div className="activity-icon purple">
              <PencilRuler size={17} />
            </div>

            <div>
              <strong>Engineering review</strong>
              <p>Technical drawing submitted for review.</p>
              <small>{selectedUnit} · Sample activity</small>
            </div>
          </div>

          <div className="activity-item">
            <div className="activity-icon green">
              <CheckCircle2 size={17} />
            </div>

            <div>
              <strong>Quality inspection</strong>
              <p>Inspection workflow updated.</p>
              <small>{selectedUnit} · Sample activity</small>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Production Snapshot</h3>
              <p>{unitLabel} · Illustrative production status</p>
            </div>

            <CalendarDays size={19} />
          </div>

          <div className="production-row">
            <div className="production-label">
              <span>In Progress</span>
              <strong>{metrics.inProgress}</strong>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill blue-fill"
                style={{
                  width: `${
                    (metrics.inProgress /
                      Math.max(
                        metrics.inProgress +
                          metrics.completed +
                          metrics.onHold,
                        1,
                      )) *
                    100
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="production-row">
            <div className="production-label">
              <span>Completed</span>
              <strong>{metrics.completed}</strong>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill green-fill"
                style={{
                  width: `${
                    (metrics.completed /
                      Math.max(
                        metrics.inProgress +
                          metrics.completed +
                          metrics.onHold,
                        1,
                      )) *
                    100
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="production-row">
            <div className="production-label">
              <span>On Hold</span>
              <strong>{metrics.onHold}</strong>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill orange-fill"
                style={{
                  width: `${
                    (metrics.onHold /
                      Math.max(
                        metrics.inProgress +
                          metrics.completed +
                          metrics.onHold,
                        1,
                      )) *
                    100
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="snapshot-note">
            <AlertTriangle size={16} />
            Sample figures for frontend demonstration. Not live production data.
          </div>
        </div>
      </section>
    </div>
  )
}
