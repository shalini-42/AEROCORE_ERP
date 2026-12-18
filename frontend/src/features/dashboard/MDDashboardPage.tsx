
import { useState } from 'react'
import {
  Building2,
  Users,
  ClipboardList,
  FileCheck,
  ShoppingCart,
  Factory,
  Package,
  ShieldCheck,
  Truck,
  ArrowUpRight,
  ArrowDownRight,
  Clock3,
  AlertTriangle,
  CheckCircle2,
  Activity,
  Boxes,
  ChevronRight,
} from 'lucide-react'
import './MDDashboardPage.css'

type UnitName = 'All Units' | 'Peenya' | 'Hebbal' | 'Devanahalli'

const unitData = {
  Peenya: {
    enquiries: 42,
    quotations: 28,
    workOrders: 18,
    production: 76,
    quality: 91,
    dispatch: 14,
    pending: 5,
    purchase: 4,
  },
  Hebbal: {
    enquiries: 36,
    quotations: 24,
    workOrders: 15,
    production: 68,
    quality: 88,
    dispatch: 11,
    pending: 6,
    purchase: 3,
  },
  Devanahalli: {
    enquiries: 50,
    quotations: 32,
    workOrders: 13,
    production: 82,
    quality: 95,
    dispatch: 9,
    pending: 6,
    purchase: 5,
  },
}

type UnitMetrics = typeof unitData.Peenya

const emptyMetrics: UnitMetrics = {
  enquiries: 0,
  quotations: 0,
  workOrders: 0,
  production: 0,
  quality: 0,
  dispatch: 0,
  pending: 0,
  purchase: 0,
}

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  trend,
}: {
  title: string
  value: string | number
  subtitle: string
  icon: typeof Users
  color: string
  trend?: 'up' | 'down'
}) {
  return (
    <div className="md-metric-card">
      <div className="md-metric-top">
        <div>
          <span>{title}</span>
          <h2>{value}</h2>
        </div>
        <div
          className="md-metric-icon"
          style={{ background: `${color}15`, color }}
        >
          <Icon size={21} />
        </div>
      </div>
      <div className="md-metric-bottom">
        {trend === 'up' ? (
          <ArrowUpRight size={15} />
        ) : trend === 'down' ? (
          <ArrowDownRight size={15} />
        ) : null}
        <span>{subtitle}</span>
      </div>
    </div>
  )
}

export function MDDashboardPage() {
  const [selectedUnit, setSelectedUnit] = useState<UnitName>('All Units')

  const units = Object.keys(unitData) as Array<keyof typeof unitData>

  const metrics = selectedUnit === 'All Units'
    ? units.reduce(
        (total, unit) => {
          const current = unitData[unit]
          return {
            enquiries: total.enquiries + current.enquiries,
            quotations: total.quotations + current.quotations,
            workOrders: total.workOrders + current.workOrders,
            production: total.production + current.production,
            quality: total.quality + current.quality,
            dispatch: total.dispatch + current.dispatch,
            pending: total.pending + current.pending,
            purchase: total.purchase + current.purchase,
          }
        },
        { ...emptyMetrics },
      )
    : unitData[selectedUnit]

  const averageProduction = Math.round(metrics.production / (
    selectedUnit === 'All Units' ? 3 : 1
  ))

  const averageQuality = Math.round(metrics.quality / (
    selectedUnit === 'All Units' ? 3 : 1
  ))

  const unitCards = [
    {
      name: 'Peenya',
      location: 'Bengaluru · Karnataka',
      icon: Building2,
      color: '#3978c5',
    },
    {
      name: 'Hebbal',
      location: 'Bengaluru · Karnataka',
      icon: Factory,
      color: '#8b65c8',
    },
    {
      name: 'Devanahalli',
      location: 'Bengaluru · Karnataka',
      icon: Boxes,
      color: '#179b85',
    },
  ] as const

  return (
    <div className="md-dashboard">

      <div className="md-dashboard-heading">
        <div>
          <div className="md-eyebrow">EXECUTIVE CONTROL CENTRE</div>
          <h1>Management Dashboard</h1>
          <p>Consolidated manufacturing operations across all units.</p>
        </div>

        <div className="md-heading-actions">
          <span className="md-live-indicator">
            <span /> Demo overview
          </span>
          <select
            value={selectedUnit}
            onChange={(event) => setSelectedUnit(event.target.value as UnitName)}
            className="md-unit-filter"
            aria-label="Filter manufacturing unit"
          >
            <option value="All Units">All Manufacturing Units</option>
            <option value="Peenya">Peenya</option>
            <option value="Hebbal">Hebbal</option>
            <option value="Devanahalli">Devanahalli</option>
          </select>
        </div>
      </div>

      <div className="md-welcome-panel">
        <div>
          <span>MANAGING DIRECTOR VIEW</span>
          <h2>One platform. Three manufacturing units.</h2>
          <p>
            Monitor business activity, production performance,
            procurement and quality from one consolidated workspace.
          </p>
        </div>
        <div className="md-welcome-icon">
          <Activity size={43} />
        </div>
      </div>

      <div className="md-section-heading">
        <div>
          <h2>Business Overview</h2>
          <p>Operational summary for {selectedUnit}</p>
        </div>
        <span className="md-sample-label">Illustrative sample data</span>
      </div>

      <div className="md-metric-grid">
        <MetricCard
          title="Customer Enquiries"
          value={metrics.enquiries}
          subtitle="Enquiry records"
          icon={Users}
          color="#3579c6"
          trend="up"
        />
        <MetricCard
          title="Quotations"
          value={metrics.quotations}
          subtitle="Quotation records"
          icon={ClipboardList}
          color="#8061be"
        />
        <MetricCard
          title="Active Work Orders"
          value={metrics.workOrders}
          subtitle="Work order records"
          icon={Factory}
          color="#159b82"
        />
        <MetricCard
          title="Pending Approvals"
          value={metrics.pending}
          subtitle="Awaiting review"
          icon={FileCheck}
          color="#d89432"
        />
        <MetricCard
          title="Purchase Requisitions"
          value={metrics.purchase}
          subtitle="Procurement requests"
          icon={ShoppingCart}
          color="#3978c5"
        />
        <MetricCard
          title="Dispatch Orders"
          value={metrics.dispatch}
          subtitle="Dispatch records"
          icon={Truck}
          color="#159b82"
        />
      </div>

      <div className="md-middle-grid">

        <section className="md-panel">
          <div className="md-panel-heading">
            <div>
              <h3>Manufacturing Units</h3>
              <p>Unit-wise operational summary</p>
            </div>
            <Building2 size={20} />
          </div>

          <div className="md-unit-list">
            {unitCards.map((unit) => {
              const data = unitData[unit.name]
              const isSelected = selectedUnit === unit.name

              return (
                <button
                  type="button"
                  className={`md-unit-card ${isSelected ? 'selected' : ''}`}
                  key={unit.name}
                  onClick={() => setSelectedUnit(unit.name)}
                >
                  <div
                    className="md-unit-icon"
                    style={{
                      color: unit.color,
                      background: `${unit.color}14`,
                    }}
                  >
                    <unit.icon size={21} />
                  </div>

                  <div className="md-unit-info">
                    <strong>{unit.name}</strong>
                    <span>{unit.location}</span>
                    <small>
                      {data.workOrders} work orders · {data.pending} pending approvals
                    </small>
                  </div>

                  <ChevronRight size={18} />
                </button>
              )
            })}
          </div>

          <button
            className="md-view-all"
            type="button"
            onClick={() => setSelectedUnit('All Units')}
          >
            View consolidated operations <ArrowUpRight size={16} />
          </button>
        </section>

        <section className="md-panel">
          <div className="md-panel-heading">
            <div>
              <h3>Performance Indicators</h3>
              <p>Average operational performance</p>
            </div>
            <Activity size={20} />
          </div>

          <div className="md-performance-item">
            <div className="md-performance-label">
              <span>Production Progress</span>
              <strong>{averageProduction}%</strong>
            </div>
            <div className="md-progress-track">
              <div
                className="md-progress-fill production"
                style={{ width: `${averageProduction}%` }}
              />
            </div>
          </div>

          <div className="md-performance-item">
            <div className="md-performance-label">
              <span>Quality Performance</span>
              <strong>{averageQuality}%</strong>
            </div>
            <div className="md-progress-track">
              <div
                className="md-progress-fill quality"
                style={{ width: `${averageQuality}%` }}
              />
            </div>
          </div>

          <div className="md-performance-item">
            <div className="md-performance-label">
              <span>Enquiry to Quotation</span>
              <strong>
                {Math.round(
                  (metrics.quotations / Math.max(metrics.enquiries, 1)) * 100,
                )}%
              </strong>
            </div>
            <div className="md-progress-track">
              <div
                className="md-progress-fill enquiry"
                style={{
                  width: `${Math.min(
                    100,
                    (metrics.quotations / Math.max(metrics.enquiries, 1)) * 100,
                  )}%`,
                }}
              />
            </div>
          </div>

          <div className="md-performance-note">
            <ShieldCheck size={18} />
            <span>
              Performance indicators are sample values for frontend demonstration.
            </span>
          </div>
        </section>
      </div>

      <div className="md-section-heading">
        <div>
          <h2>Operational Monitoring</h2>
          <p>Key manufacturing process checkpoints</p>
        </div>
      </div>

      <div className="md-process-grid">
        <div className="md-process-card">
          <div className="md-process-icon blue"><ClipboardList size={20} /></div>
          <span>Engineering</span>
          <strong>Design & Drawings</strong>
          <small>Part master and drawing control</small>
        </div>

        <div className="md-process-card">
          <div className="md-process-icon purple"><Package size={20} /></div>
          <span>Inventory</span>
          <strong>Material Availability</strong>
          <small>Stock verification and traceability</small>
        </div>

        <div className="md-process-card">
          <div className="md-process-icon orange"><ShoppingCart size={20} /></div>
          <span>Procurement</span>
          <strong>Purchase Requisitions</strong>
          <small>Shortage-based purchasing</small>
        </div>

        <div className="md-process-card">
          <div className="md-process-icon green"><Factory size={20} /></div>
          <span>Production</span>
          <strong>Manufacturing Progress</strong>
          <small>Work orders and operations</small>
        </div>

        <div className="md-process-card">
          <div className="md-process-icon red"><ShieldCheck size={20} /></div>
          <span>Quality</span>
          <strong>Inspection & Testing</strong>
          <small>Quality checks and approvals</small>
        </div>

        <div className="md-process-card">
          <div className="md-process-icon teal"><Truck size={20} /></div>
          <span>Dispatch</span>
          <strong>Delivery Management</strong>
          <small>Packing and shipment tracking</small>
        </div>
      </div>

      <div className="md-bottom-grid">

        <section className="md-panel">
          <div className="md-panel-heading">
            <div>
              <h3>Management Attention</h3>
              <p>Items requiring review</p>
            </div>
            <AlertTriangle size={20} />
          </div>

          <div className="md-attention-row">
            <div className="md-attention-icon warning">
              <Clock3 size={18} />
            </div>
            <div>
              <strong>Pending Approvals</strong>
              <span>Review engineering and operational approvals</span>
            </div>
            <b>{metrics.pending}</b>
          </div>

          <div className="md-attention-row">
            <div className="md-attention-icon info">
              <ShoppingCart size={18} />
            </div>
            <div>
              <strong>Procurement Requests</strong>
              <span>Review material shortage requests</span>
            </div>
            <b>{metrics.purchase}</b>
          </div>

          <div className="md-attention-row">
            <div className="md-attention-icon success">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <strong>Operational Units</strong>
              <span>Three manufacturing units configured</span>
            </div>
            <b>03</b>
          </div>
        </section>

        <section className="md-panel">
          <div className="md-panel-heading">
            <div>
              <h3>Unit Performance Comparison</h3>
              <p>Production progress by location</p>
            </div>
            <Activity size={20} />
          </div>

          {unitCards.map((unit) => (
            <div className="md-comparison-row" key={unit.name}>
              <div>
                <span>{unit.name}</span>
                <strong>{unitData[unit.name].production}%</strong>
              </div>
              <div className="md-progress-track">
                <div
                  className="md-progress-fill production"
                  style={{ width: `${unitData[unit.name].production}%` }}
                />
              </div>
            </div>
          ))}

          <p className="md-comparison-footnote">
            Sample production progress for interface demonstration.
          </p>
        </section>
      </div>

      <div className="md-dashboard-footer">
        <div>
          <Activity size={17} />
          <span>Executive overview · All manufacturing units</span>
        </div>
        <span>Frontend prototype · Sample data</span>
      </div>

    </div>
  )
}
