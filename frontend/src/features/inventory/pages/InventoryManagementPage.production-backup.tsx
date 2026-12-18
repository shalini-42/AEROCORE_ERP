
import { useMemo, useState, type FormEvent } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Factory,
  Filter,
  Package,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'
import './ProductionManagementPage.css'

type Unit = 'Peenya' | 'Hebbal' | 'Devanahalli'
type JobStatus = 'Planned' | 'In Progress' | 'On Hold' | 'Completed'
type OperationStatus = 'Pending' | 'In Progress' | 'On Hold' | 'Completed'

interface WorkOrder {
  id: string
  customer: string
  customerPONumber: string
  partNumber: string
  componentName: string
  drawingRevision: string
  plannedQuantity: number
  unit: Unit
  priority: string
  status: string
  targetCompletionDate: string
}

interface RoutingOperation {
  id: string
  sequence: number
  operationName: string
  workCentre: string
  machine: string
  department: string
  setupTime: number
  cycleTime: number
  inspectionRequired: boolean
  instructions: string
}

interface BOMItem {
  id: string
  itemCode: string
  description: string
  materialGrade: string
  specification: string
  quantityPerUnit: number
  unitOfMeasure: string
}

interface BOMRecord {
  id: string
  workOrderId: string
  partNumber: string
  componentName: string
  unit: Unit
  status: string
  items: BOMItem[]
  routing: RoutingOperation[]
}

interface MaterialIssueNote {
  id: string
  materialCheckId: string
  workOrderId: string
  partNumber: string
  componentName: string
  unit: Unit
  lines: {
    itemCode: string
    description: string
    materialGrade: string
    specification: string
    quantity: number
    unitOfMeasure: string
  }[]
  issuedBy: string
  issuedAt: string
  status: 'Issued'
}

interface ProductionOperation {
  id: string
  sequence: number
  operationName: string
  workCentre: string
  machine: string
  department: string
  setupTime: number
  cycleTime: number
  inspectionRequired: boolean
  instructions: string
  status: OperationStatus
  operatorName: string
  plannedQuantity: number
  completedQuantity: number
  rejectedQuantity: number
  startDate: string
  completionDate: string
  remarks: string
}

interface ProductionJob {
  id: string
  workOrderId: string
  bomId: string
  customer: string
  customerPONumber: string
  partNumber: string
  componentName: string
  drawingRevision: string
  unit: Unit
  priority: string
  plannedQuantity: number
  completedQuantity: number
  rejectedQuantity: number
  plannedStartDate: string
  targetCompletionDate: string
  status: JobStatus
  operations: ProductionOperation[]
  remarks: string
  createdAt: string
  updatedAt: string
}

const WO_KEY = 'aerocore_work_orders'
const BOM_KEY = 'aerocore_bom_records'
const PRODUCTION_KEY = 'aerocore_production_orders'
const ISSUE_KEY = 'aerocore_material_issues'

const units: Unit[] = ['Peenya', 'Hebbal', 'Devanahalli']

const readStorage = <T,>(key: string): T[] => {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T[] : []
  } catch {
    return []
  }
}

const createId = () =>
  `AERO-PROD-${Date.now().toString().slice(-8)}`

const today = () => new Date().toISOString().slice(0, 10)

const formatDate = (value: string) => {
  if (!value) return '—'
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN')
}

export function ProductionManagementPage() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(
    () => readStorage<WorkOrder>(WO_KEY),
  )

  const [boms] = useState<BOMRecord[]>(
    () => readStorage<BOMRecord>(BOM_KEY),
  )

  const [jobs, setJobs] = useState<ProductionJob[]>(
    () => readStorage<ProductionJob>(PRODUCTION_KEY),
  )

  const [activeTab, setActiveTab] = useState<'overview' | 'jobs' | 'operations'>('overview')
  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState('All Units')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedJob, setSelectedJob] = useState<ProductionJob | null>(null)

  const [selectedOperation, setSelectedOperation] = useState<{
    jobId: string
    operation: ProductionOperation
  } | null>(null)

  const [createForm, setCreateForm] = useState({
    workOrderId: '',
    plannedStartDate: today(),
    targetCompletionDate: '',
    remarks: '',
  })

  const [operationForm, setOperationForm] = useState({
    status: 'In Progress' as OperationStatus,
    operatorName: '',
    completedQuantity: '0',
    rejectedQuantity: '0',
    startDate: today(),
    completionDate: '',
    remarks: '',
  })

  const saveJobs = (updated: ProductionJob[]) => {
    setJobs(updated)
    localStorage.setItem(PRODUCTION_KEY, JSON.stringify(updated))
  }

  const reloadSourceData = () => {
    setWorkOrders(readStorage<WorkOrder>(WO_KEY))
    saveJobs(readStorage<ProductionJob>(PRODUCTION_KEY))
  }

  // Always read the latest MIN ledger before allowing production.
  const hasIssuedMIN = (workOrderId: string): boolean => {
    const latestIssues = readStorage<MaterialIssueNote>(ISSUE_KEY)

    return latestIssues.some(
      (issue) =>
        issue.workOrderId === workOrderId &&
        issue.status === 'Issued',
    )
  }

  const eligibleWorkOrders = useMemo(() => {
    return workOrders.filter((wo) => {
      const approvedBOM = boms.some(
        (bom) =>
          bom.workOrderId === wo.id &&
          bom.status === 'Approved' &&
          Array.isArray(bom.routing) &&
          bom.routing.length > 0 &&
          Array.isArray(bom.items) &&
          bom.items.length > 0,
      )

      const alreadyCreated = jobs.some(
        (job) => job.workOrderId === wo.id,
      )

      return (
        wo.status === 'Released' &&
        approvedBOM &&
        !alreadyCreated
      )
    })
  }, [workOrders, boms, jobs])

  const filteredJobs = useMemo(() => {
    const query = search.toLowerCase().trim()

    return jobs.filter((job) => {
      const matchesSearch =
        !query ||
        job.id.toLowerCase().includes(query) ||
        job.workOrderId.toLowerCase().includes(query) ||
        job.customer.toLowerCase().includes(query) ||
        job.partNumber.toLowerCase().includes(query) ||
        job.componentName.toLowerCase().includes(query)

      const matchesUnit =
        unitFilter === 'All Units' || job.unit === unitFilter

      const matchesStatus =
        statusFilter === 'All Statuses' || job.status === statusFilter

      return matchesSearch && matchesUnit && matchesStatus
    })
  }, [jobs, search, unitFilter, statusFilter])

  const allOperations = jobs.flatMap((job) =>
    job.operations.map((operation) => ({
      ...operation,
      jobId: job.id,
      partNumber: job.partNumber,
      unit: job.unit,
    })),
  )

  const completedJobs = jobs.filter((job) => job.status === 'Completed').length
  const activeJobs = jobs.filter((job) => job.status === 'In Progress').length
  const onHoldJobs = jobs.filter((job) => job.status === 'On Hold').length

  const totalPlanned = jobs.reduce((sum, job) => sum + job.plannedQuantity, 0)
  const totalCompleted = jobs.reduce((sum, job) => sum + job.completedQuantity, 0)
  const totalRejected = jobs.reduce((sum, job) => sum + job.rejectedQuantity, 0)

  const productionEfficiency =
    totalPlanned > 0
      ? Math.min(100, Math.round((totalCompleted / totalPlanned) * 100))
      : 0

  const updateJob = (
    jobId: string,
    updater: (job: ProductionJob) => ProductionJob,
  ) => {
    const updated = jobs.map((job) =>
      job.id === jobId ? updater(job) : job,
    )

    saveJobs(updated)

    if (selectedJob?.id === jobId) {
      setSelectedJob(updated.find((job) => job.id === jobId) ?? null)
    }
  }

  const createProductionJob = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const wo = workOrders.find((item) => item.id === createForm.workOrderId)
    if (!wo) return

    if (wo.status !== 'Released') {
      alert('Only released Work Orders can enter production planning.')
      return
    }

    const bom = boms.find(
      (item) => item.workOrderId === wo.id && item.status === 'Approved',
    )

    if (!bom || bom.routing.length === 0 || bom.items.length === 0) {
      alert('An approved BOM with materials and routing operations is required.')
      return
    }

    if (!createForm.plannedStartDate || !createForm.targetCompletionDate) {
      alert('Please enter both production dates.')
      return
    }

    if (createForm.plannedStartDate > createForm.targetCompletionDate) {
      alert('Planned start date cannot be after the target completion date.')
      return
    }

    if (jobs.some((job) => job.workOrderId === wo.id)) {
      alert('A production job already exists for this Work Order.')
      return
    }

    const job: ProductionJob = {
      id: createId(),
      workOrderId: wo.id,
      bomId: bom.id,
      customer: wo.customer,
      customerPONumber: wo.customerPONumber,
      partNumber: wo.partNumber,
      componentName: wo.componentName,
      drawingRevision: wo.drawingRevision,
      unit: wo.unit,
      priority: wo.priority,
      plannedQuantity: wo.plannedQuantity,
      completedQuantity: 0,
      rejectedQuantity: 0,
      plannedStartDate: createForm.plannedStartDate,
      targetCompletionDate: createForm.targetCompletionDate,
      status: 'Planned',
      operations: [...bom.routing]
        .sort((a, b) => a.sequence - b.sequence)
        .map((operation) => ({
          ...operation,
          id: `${Date.now().toString().slice(-6)}-${operation.id}`,
          status: 'Pending',
          operatorName: '',
          plannedQuantity: wo.plannedQuantity,
          completedQuantity: 0,
          rejectedQuantity: 0,
          startDate: '',
          completionDate: '',
          remarks: '',
        })),
      remarks: createForm.remarks,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    saveJobs([...jobs, job])
    setShowCreateModal(false)

    setCreateForm({
      workOrderId: '',
      plannedStartDate: today(),
      targetCompletionDate: '',
      remarks: '',
    })
  }

  const openOperation = (
    job: ProductionJob,
    operation: ProductionOperation,
  ) => {
    // Pending operations cannot be started without an issued MIN.
    if (
      operation.status === 'Pending' &&
      !hasIssuedMIN(job.workOrderId)
    ) {
      alert(
        `Production cannot start for ${job.workOrderId}.\n\n` +
        'Material Issue Note (MIN) has not been issued.\n\n' +
        'Please complete these steps:\n' +
        '1. Open Inventory Management.\n' +
        '2. Verify BOM material requirements.\n' +
        '3. Reserve available stock.\n' +
        '4. Create and issue the Material Issue Note.\n' +
        '5. Return to Production Management.',
      )
      return
    }

    setSelectedOperation({
      jobId: job.id,
      operation,
    })

    setOperationForm({
      status: operation.status === 'Pending'
        ? 'In Progress'
        : operation.status,
      operatorName: operation.operatorName,
      completedQuantity: String(operation.completedQuantity),
      rejectedQuantity: String(operation.rejectedQuantity),
      startDate: operation.startDate || today(),
      completionDate: operation.completionDate,
      remarks: operation.remarks,
    })
  }

  const saveOperation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!selectedOperation) return

    const { jobId, operation } = selectedOperation

    const currentJob = jobs.find((job) => job.id === jobId)
    if (!currentJob) return

    // Final verification prevents bypassing the gate through the form.
    if (
      operationForm.status !== 'Pending' &&
      !hasIssuedMIN(currentJob.workOrderId)
    ) {
      alert(
        'Cannot start or update this production operation. ' +
        'An issued Material Issue Note is required first.',
      )
      return
    }

    const completed = Number(operationForm.completedQuantity)
    const rejected = Number(operationForm.rejectedQuantity)

    if (
      !Number.isFinite(completed) ||
      !Number.isFinite(rejected) ||
      completed < 0 ||
      rejected < 0 ||
      completed + rejected > operation.plannedQuantity
    ) {
      alert('Completed and rejected quantities cannot exceed the planned operation quantity.')
      return
    }

    if (!operationForm.operatorName.trim()) {
      alert('Please enter the operator name.')
      return
    }

    if (operationForm.status === 'Completed' && !operationForm.completionDate) {
      alert('Enter the operation completion date.')
      return
    }

    if (
      operationForm.completionDate &&
      operationForm.startDate &&
      operationForm.completionDate < operationForm.startDate
    ) {
      alert('Completion date cannot be before the start date.')
      return
    }

    updateJob(jobId, (job) => {
      const operations = job.operations.map((item) =>
        item.id === operation.id
          ? {
              ...item,
              status: operationForm.status,
              operatorName: operationForm.operatorName.trim(),
              completedQuantity: completed,
              rejectedQuantity: rejected,
              startDate: operationForm.startDate,
              completionDate: operationForm.completionDate,
              remarks: operationForm.remarks,
            }
          : item,
      )

      const allDone =
        operations.length > 0 &&
        operations.every((item) => item.status === 'Completed')

      const hasHold = operations.some(
        (item) => item.status === 'On Hold',
      )

      const hasStarted = operations.some(
        (item) =>
          item.status === 'In Progress' ||
          item.status === 'Completed',
      )

      const completedQty = Math.min(
        job.plannedQuantity,
        operations.length
          ? Math.min(...operations.map((item) => item.completedQuantity))
          : 0,
      )

      const rejectedQty = Math.max(
        0,
        ...operations.map((item) => item.rejectedQuantity),
      )

      return {
        ...job,
        operations,
        completedQuantity: completedQty,
        rejectedQuantity: rejectedQty,
        status: allDone
          ? 'Completed'
          : hasHold
            ? 'On Hold'
            : hasStarted
              ? 'In Progress'
              : 'Planned',
        updatedAt: new Date().toISOString(),
      }
    })

    setSelectedOperation(null)
  }

  const changeJobStatus = (job: ProductionJob, status: JobStatus) => {
    // Prevent direct status changes from bypassing MIN verification.
    if (
      (status === 'In Progress' || status === 'Completed') &&
      !hasIssuedMIN(job.workOrderId)
    ) {
      alert(
        'This Work Order cannot enter production without an issued Material Issue Note (MIN).',
      )
      return
    }

    if (status === 'Completed') {
      const unfinished = job.operations.some(
        (operation) => operation.status !== 'Completed',
      )

      if (unfinished) {
        alert('Complete all routing operations before completing this production job.')
        return
      }
    }

    updateJob(job.id, (current) => ({
      ...current,
      status,
      updatedAt: new Date().toISOString(),
    }))
  }

  const getProgress = (job: ProductionJob) => {
    if (!job.operations.length) return 0

    const done = job.operations.filter(
      (item) => item.status === 'Completed',
    ).length

    return Math.round((done / job.operations.length) * 100)
  }

  const getBadgeClass = (status: string) =>
    `prod-status prod-status-${status.toLowerCase().replace(/ /g, '-')}`

  const renderMINStatus = (job: ProductionJob) => {
    const issued = hasIssuedMIN(job.workOrderId)

    return (
      <span className={getBadgeClass(issued ? 'Issued' : 'Pending')}>
        {issued ? 'MIN Issued' : 'MIN Pending'}
      </span>
    )
  }

  return (
    <div className="production-management-page">
      <div className="prod-page-heading">
        <div>
          <span className="prod-eyebrow">MANUFACTURING OPERATIONS</span>
          <h1>Production Management</h1>
          <p>Plan production jobs and monitor every manufacturing operation.</p>
        </div>

        <div className="prod-heading-actions">
          <button className="prod-btn prod-btn-light" onClick={reloadSourceData}>
            <RefreshCw size={16} /> Refresh
          </button>

          <button
            className="prod-btn prod-btn-primary"
            onClick={() => setShowCreateModal(true)}
            disabled={eligibleWorkOrders.length === 0}
          >
            <Plus size={17} /> Create Production Job
          </button>
        </div>
      </div>

      <div className="prod-info-strip">
        <Factory size={19} />
        <div>
          <strong>Production planning and material issue rule</strong>
          <span>
            Only released Work Orders with approved BOM and routing can enter
            production planning. An issued Material Issue Note is mandatory
            before starting operations.
          </span>
        </div>
      </div>

      <div className="prod-stats-grid">
        <div className="prod-stat-card">
          <span className="prod-stat-icon blue"><Factory size={20} /></span>
          <div>
            <span>Total Jobs</span>
            <strong>{jobs.length}</strong>
            <small>Production orders created</small>
          </div>
        </div>

        <div className="prod-stat-card">
          <span className="prod-stat-icon green"><Play size={20} /></span>
          <div>
            <span>In Progress</span>
            <strong>{activeJobs}</strong>
            <small>Active production jobs</small>
          </div>
        </div>

        <div className="prod-stat-card">
          <span className="prod-stat-icon amber"><Clock3 size={20} /></span>
          <div>
            <span>On Hold</span>
            <strong>{onHoldJobs}</strong>
            <small>Jobs requiring attention</small>
          </div>
        </div>

        <div className="prod-stat-card">
          <span className="prod-stat-icon purple"><CheckCircle2 size={20} /></span>
          <div>
            <span>Completed</span>
            <strong>{completedJobs}</strong>
            <small>Finished production jobs</small>
          </div>
        </div>
      </div>

      <div className="prod-performance-card">
        <div className="prod-performance-heading">
          <div>
            <span className="prod-section-label">PRODUCTION OUTPUT</span>
            <h2>Overall Production Progress</h2>
          </div>
          <strong>{productionEfficiency}%</strong>
        </div>

        <div className="prod-progress-track">
          <div
            className="prod-progress-fill"
            style={{ width: `${productionEfficiency}%` }}
          />
        </div>

        <div className="prod-performance-metrics">
          <span>
            Planned quantity <strong>{totalPlanned.toLocaleString('en-IN')}</strong>
          </span>
          <span>
            Completed quantity <strong>{totalCompleted.toLocaleString('en-IN')}</strong>
          </span>
          <span>
            Rejected quantity <strong>{totalRejected.toLocaleString('en-IN')}</strong>
          </span>
        </div>
      </div>

      <div className="prod-tabs">
        <button
          className={activeTab === 'overview' ? 'active' : ''}
          onClick={() => setActiveTab('overview')}
        >
          <Activity size={16} /> Overview
        </button>

        <button
          className={activeTab === 'jobs' ? 'active' : ''}
          onClick={() => setActiveTab('jobs')}
        >
          <Package size={16} /> Production Jobs
        </button>

        <button
          className={activeTab === 'operations' ? 'active' : ''}
          onClick={() => setActiveTab('operations')}
        >
          <Settings size={16} /> Operation Tracking
        </button>
      </div>

      {activeTab === 'overview' && (
        <div className="prod-overview-grid">
          <section className="prod-panel">
            <div className="prod-panel-heading">
              <div>
                <h2>Recent Production Jobs</h2>
                <p>Latest manufacturing activities</p>
              </div>
              <button className="prod-text-btn" onClick={() => setActiveTab('jobs')}>
                View all
              </button>
            </div>

            {jobs.length === 0 ? (
              <div className="prod-empty">
                <Factory size={30} />
                <strong>No production jobs yet</strong>
                <span>Create a job from a released Work Order.</span>
              </div>
            ) : (
              jobs.slice(-5).reverse().map((job) => (
                <button
                  className="prod-recent-row"
                  key={job.id}
                  onClick={() => setSelectedJob(job)}
                >
                  <span className="prod-recent-icon"><Package size={18} /></span>

                  <span className="prod-recent-info">
                    <strong>{job.partNumber}</strong>
                    <small>{job.id} · {job.unit}</small>
                  </span>

                  <span className={getBadgeClass(job.status)}>
                    {job.status}
                  </span>
                </button>
              ))
            )}
          </section>

          <section className="prod-panel">
            <div className="prod-panel-heading">
              <div>
                <h2>Unit-wise Production</h2>
                <p>Job distribution across facilities</p>
              </div>
            </div>

            {units.map((unit) => {
              const count = jobs.filter((job) => job.unit === unit).length
              const percentage = jobs.length
                ? Math.round((count / jobs.length) * 100)
                : 0

              return (
                <div className="prod-unit-row" key={unit}>
                  <div>
                    <strong>{unit}</strong>
                    <span>{count} jobs</span>
                  </div>

                  <div className="prod-unit-track">
                    <div style={{ width: `${percentage}%` }} />
                  </div>

                  <small>{percentage}%</small>
                </div>
              )
            })}

            <div className="prod-alert-note">
              <AlertTriangle size={17} />
              <span>
                Production quantities are tracked per job and operation.
                Verify quality before accepting finished output.
              </span>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'jobs' && (
        <section className="prod-panel">
          <div className="prod-panel-heading">
            <div>
              <h2>Production Jobs</h2>
              <p>Manage jobs created from released Work Orders.</p>
            </div>
            <span className="prod-count">{filteredJobs.length} jobs</span>
          </div>

          <div className="prod-filters">
            <div className="prod-search">
              <Search size={17} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search job, part or customer..."
              />
            </div>

            <div className="prod-filter-select">
              <Filter size={16} />
              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
              >
                <option>All Units</option>
                {units.map((unit) => (
                  <option key={unit}>{unit}</option>
                ))}
              </select>
            </div>

            <select
              className="prod-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option>All Statuses</option>
              <option>Planned</option>
              <option>In Progress</option>
              <option>On Hold</option>
              <option>Completed</option>
            </select>
          </div>

          <div className="prod-table-wrap">
            <table className="prod-table">
              <thead>
                <tr>
                  <th>Production Job</th>
                  <th>Part / Component</th>
                  <th>Unit</th>
                  <th>Quantity</th>
                  <th>Target Date</th>
                  <th>Progress</th>
                  <th>Material Issue</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredJobs.map((job) => (
                  <tr key={job.id}>
                    <td>
                      <strong>{job.id}</strong>
                      <small>{job.workOrderId}</small>
                    </td>

                    <td>
                      <strong>{job.partNumber}</strong>
                      <small>{job.componentName}</small>
                    </td>

                    <td>{job.unit}</td>
                    <td>{job.completedQuantity} / {job.plannedQuantity}</td>
                    <td>{formatDate(job.targetCompletionDate)}</td>

                    <td>
                      <div className="prod-table-progress">
                        <div>
                          <span style={{ width: `${getProgress(job)}%` }} />
                        </div>
                        <small>{getProgress(job)}%</small>
                      </div>
                    </td>

                    <td>{renderMINStatus(job)}</td>

                    <td>
                      <span className={getBadgeClass(job.status)}>
                        {job.status}
                      </span>
                    </td>

                    <td>
                      <button
                        className="prod-action-btn"
                        onClick={() => setSelectedJob(job)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredJobs.length === 0 && (
                  <tr>
                    <td colSpan={9}>
                      <div className="prod-empty">
                        <Package size={28} />
                        <strong>No matching production jobs</strong>
                        <span>Create a job or adjust your filters.</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'operations' && (
        <section className="prod-panel">
          <div className="prod-panel-heading">
            <div>
              <h2>Operation Tracking</h2>
              <p>Track routing operations from approved BOMs.</p>
            </div>
            <span className="prod-count">{allOperations.length} operations</span>
          </div>

          <div className="prod-table-wrap">
            <table className="prod-table">
              <thead>
                <tr>
                  <th>Job / Part</th>
                  <th>Sequence</th>
                  <th>Operation</th>
                  <th>Work Centre</th>
                  <th>Machine</th>
                  <th>Operator</th>
                  <th>Output</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {jobs.flatMap((job) =>
                  job.operations.map((operation) => (
                    <tr key={operation.id}>
                      <td>
                        <strong>{job.id}</strong>
                        <small>{job.partNumber}</small>
                      </td>

                      <td>{operation.sequence}</td>

                      <td>
                        <strong>{operation.operationName}</strong>
                        <small>{operation.department}</small>
                      </td>

                      <td>{operation.workCentre || '—'}</td>
                      <td>{operation.machine || '—'}</td>
                      <td>{operation.operatorName || 'Not assigned'}</td>
                      <td>{operation.completedQuantity} / {operation.plannedQuantity}</td>

                      <td>
                        <span className={getBadgeClass(operation.status)}>
                          {operation.status}
                        </span>
                      </td>

                      <td>
                        <button
                          className="prod-action-btn"
                          onClick={() => openOperation(job, operation)}
                        >
                          Update
                        </button>
                      </td>
                    </tr>
                  )),
                )}

                {allOperations.length === 0 && (
                  <tr>
                    <td colSpan={9}>
                      <div className="prod-empty">
                        <Settings size={28} />
                        <strong>No operations available</strong>
                        <span>Create a production job to load its BOM routing.</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {showCreateModal && (
        <div
          className="prod-modal-backdrop"
          onClick={() => setShowCreateModal(false)}
        >
          <div className="prod-modal" onClick={(e) => e.stopPropagation()}>
            <div className="prod-modal-heading">
              <div>
                <span className="prod-eyebrow">PRODUCTION PLANNING</span>
                <h2>Create Production Job</h2>
              </div>

              <button
                className="prod-close-btn"
                onClick={() => setShowCreateModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={createProductionJob}>
              <label>
                Released Work Order <span>*</span>
                <select
                  required
                  value={createForm.workOrderId}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      workOrderId: e.target.value,
                    })
                  }
                >
                  <option value="">Select eligible Work Order</option>

                  {eligibleWorkOrders.map((wo) => (
                    <option key={wo.id} value={wo.id}>
                      {wo.id} — {wo.partNumber} — {wo.unit}
                    </option>
                  ))}
                </select>
              </label>

              {createForm.workOrderId && (() => {
                const wo = workOrders.find(
                  (item) => item.id === createForm.workOrderId,
                )

                return wo ? (
                  <div className="prod-source-preview">
                    <strong>{wo.componentName}</strong>
                    <span>Customer: {wo.customer}</span>
                    <span>Part: {wo.partNumber} · Drawing Rev: {wo.drawingRevision}</span>
                    <span>Planned quantity: {wo.plannedQuantity} · Unit: {wo.unit}</span>
                  </div>
                ) : null
              })()}

              <div className="prod-form-grid">
                <label>
                  Planned Start Date <span>*</span>
                  <input
                    type="date"
                    required
                    value={createForm.plannedStartDate}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        plannedStartDate: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Target Completion Date <span>*</span>
                  <input
                    type="date"
                    required
                    min={createForm.plannedStartDate}
                    value={createForm.targetCompletionDate}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        targetCompletionDate: e.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <label>
                Planning Remarks
                <textarea
                  rows={3}
                  value={createForm.remarks}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      remarks: e.target.value,
                    })
                  }
                  placeholder="Add production planning instructions..."
                />
              </label>

              <div className="prod-modal-actions">
                <button
                  type="button"
                  className="prod-btn prod-btn-light"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="prod-btn prod-btn-primary"
                  disabled={!eligibleWorkOrders.length}
                >
                  Create Job
                </button>
              </div>

              {eligibleWorkOrders.length === 0 && (
                <p className="prod-form-hint">
                  No eligible Work Orders. Release a Work Order and approve its BOM first.
                </p>
              )}
            </form>
          </div>
        </div>
      )}

      {selectedJob && (
        <div
          className="prod-modal-backdrop"
          onClick={() => setSelectedJob(null)}
        >
          <div
            className="prod-modal prod-modal-wide"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="prod-modal-heading">
              <div>
                <span className="prod-eyebrow">PRODUCTION JOB DETAILS</span>
                <h2>{selectedJob.id}</h2>
                <p>{selectedJob.partNumber} · {selectedJob.unit}</p>
              </div>

              <button
                className="prod-close-btn"
                onClick={() => setSelectedJob(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="prod-detail-grid">
              <div>
                <span>Work Order</span>
                <strong>{selectedJob.workOrderId}</strong>
              </div>

              <div>
                <span>Customer</span>
                <strong>{selectedJob.customer}</strong>
              </div>

              <div>
                <span>Component</span>
                <strong>{selectedJob.componentName}</strong>
              </div>

              <div>
                <span>Drawing Revision</span>
                <strong>{selectedJob.drawingRevision}</strong>
              </div>

              <div>
                <span>Planned Quantity</span>
                <strong>{selectedJob.plannedQuantity}</strong>
              </div>

              <div>
                <span>Completed Quantity</span>
                <strong>{selectedJob.completedQuantity}</strong>
              </div>

              <div>
                <span>Planned Start</span>
                <strong>{formatDate(selectedJob.plannedStartDate)}</strong>
              </div>

              <div>
                <span>Target Completion</span>
                <strong>{formatDate(selectedJob.targetCompletionDate)}</strong>
              </div>
            </div>

            <div className="prod-panel-heading prod-inner-heading">
              <div>
                <h3>Material Issue Verification</h3>
                <p>Materials must be issued before production operations start.</p>
              </div>

              {hasIssuedMIN(selectedJob.workOrderId) ? (
                <span className={getBadgeClass('Issued')}>
                  <ShieldCheck size={14} /> MIN Issued
                </span>
              ) : (
                <span className={getBadgeClass('Pending')}>
                  <AlertTriangle size={14} /> MIN Pending
                </span>
              )}
            </div>

            {!hasIssuedMIN(selectedJob.workOrderId) && (
              <div className="prod-alert-note">
                <AlertTriangle size={17} />
                <span>
                  No issued Material Issue Note is recorded for this Work Order.
                  Open Inventory Management, reserve the required stock, and issue
                  the MIN before starting any operation.
                </span>
              </div>
            )}

            <div className="prod-panel-heading prod-inner-heading">
              <div>
                <h3>Routing Operations</h3>
                <p>Update each operation as production progresses.</p>
              </div>

              <span className={getBadgeClass(selectedJob.status)}>
                {selectedJob.status}
              </span>
            </div>

            <div className="prod-operation-list">
              {selectedJob.operations.map((operation) => (
                <div className="prod-operation-item" key={operation.id}>
                  <span className="prod-operation-number">
                    {operation.sequence}
                  </span>

                  <div className="prod-operation-info">
                    <strong>{operation.operationName}</strong>
                    <small>
                      {operation.workCentre} · {operation.machine || 'Machine not assigned'}
                    </small>
                    <small>
                      Operator: {operation.operatorName || 'Not assigned'} ·
                      Output: {operation.completedQuantity}/{operation.plannedQuantity}
                    </small>
                  </div>

                  <span className={getBadgeClass(operation.status)}>
                    {operation.status}
                  </span>

                  <button
                    className="prod-action-btn"
                    onClick={() => openOperation(selectedJob, operation)}
                  >
                    Update
                  </button>
                </div>
              ))}
            </div>

            <div className="prod-job-controls">
              <label>
                Job Status
                <select
                  value={selectedJob.status}
                  onChange={(e) =>
                    changeJobStatus(selectedJob, e.target.value as JobStatus)
                  }
                >
                  <option>Planned</option>
                  <option>In Progress</option>
                  <option>On Hold</option>
                  <option>Completed</option>
                </select>
              </label>

              <button
                className="prod-btn prod-btn-light"
                onClick={() => setSelectedJob(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedOperation && (
        <div
          className="prod-modal-backdrop"
          onClick={() => setSelectedOperation(null)}
        >
          <div className="prod-modal" onClick={(e) => e.stopPropagation()}>
            <div className="prod-modal-heading">
              <div>
                <span className="prod-eyebrow">OPERATION UPDATE</span>
                <h2>{selectedOperation.operation.operationName}</h2>
                <p>
                  Sequence {selectedOperation.operation.sequence} ·
                  Planned quantity {selectedOperation.operation.plannedQuantity}
                </p>
              </div>

              <button
                className="prod-close-btn"
                onClick={() => setSelectedOperation(null)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveOperation}>
              <label>
                Operation Status
                <select
                  value={operationForm.status}
                  onChange={(e) =>
                    setOperationForm({
                      ...operationForm,
                      status: e.target.value as OperationStatus,
                    })
                  }
                >
                  <option>Pending</option>
                  <option>In Progress</option>
                  <option>On Hold</option>
                  <option>Completed</option>
                </select>
              </label>

              <label>
                Operator Name <span>*</span>
                <input
                  required
                  value={operationForm.operatorName}
                  onChange={(e) =>
                    setOperationForm({
                      ...operationForm,
                      operatorName: e.target.value,
                    })
                  }
                  placeholder="Enter operator name"
                />
              </label>

              <div className="prod-form-grid">
                <label>
                  Completed Quantity
                  <input
                    type="number"
                    min="0"
                    max={selectedOperation.operation.plannedQuantity}
                    value={operationForm.completedQuantity}
                    onChange={(e) =>
                      setOperationForm({
                        ...operationForm,
                        completedQuantity: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Rejected Quantity
                  <input
                    type="number"
                    min="0"
                    max={selectedOperation.operation.plannedQuantity}
                    value={operationForm.rejectedQuantity}
                    onChange={(e) =>
                      setOperationForm({
                        ...operationForm,
                        rejectedQuantity: e.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <div className="prod-form-grid">
                <label>
                  Start Date
                  <input
                    type="date"
                    value={operationForm.startDate}
                    onChange={(e) =>
                      setOperationForm({
                        ...operationForm,
                        startDate: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Completion Date
                  <input
                    type="date"
                    value={operationForm.completionDate}
                    onChange={(e) =>
                      setOperationForm({
                        ...operationForm,
                        completionDate: e.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <label>
                Operation Remarks
                <textarea
                  rows={3}
                  value={operationForm.remarks}
                  onChange={(e) =>
                    setOperationForm({
                      ...operationForm,
                      remarks: e.target.value,
                    })
                  }
                  placeholder="Record production observations..."
                />
              </label>

              <div className="prod-modal-actions">
                <button
                  type="button"
                  className="prod-btn prod-btn-light"
                  onClick={() => setSelectedOperation(null)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="prod-btn prod-btn-primary"
                >
                  Save Operation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
