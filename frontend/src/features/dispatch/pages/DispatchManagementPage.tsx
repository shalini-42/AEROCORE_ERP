
import { useEffect, useMemo, useState } from 'react'
import {
  PackageCheck,
  Truck,
  ClipboardCheck,
  Search,
  Plus,
  Eye,
  X,
  Save,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Download,
  RefreshCw,
  MapPin,
  Boxes,
  PauseCircle,
  PlayCircle,
  Ban,
} from 'lucide-react'
import './DispatchManagementPage.css'

type Unit = 'Peenya' | 'Hebbal' | 'Devanahalli'

type ProductionJob = {
  id: string
  workOrderId: string
  customer: string
  customerPONumber: string
  partNumber: string
  componentName: string
  drawingRevision: string
  unit: Unit
  plannedQuantity: number
  completedQuantity: number
  rejectedQuantity: number
  status: string
}

type InspectionRecord = {
  id: string
  reference?: string
  type: string
  workOrderId?: string
  partNumber: string
  componentName: string
  customer?: string
  unit: Unit
  quantity: number
  inspectedQuantity: number
  acceptedQuantity: number
  rejectedQuantity: number
  inspector: string
  status: string
}

type DispatchStatus =
  | 'Draft'
  | 'Awaiting Customer Approval'
  | 'Ready for Dispatch'
  | 'Dispatched'
  | 'In Transit'
  | 'Delivered'
  | 'On Hold'
  | 'Cancelled'

type ApprovalStatus = 'Pending' | 'Approved' | 'Not Required'

type DispatchRecord = {
  id: string
  productionJobId: string
  workOrderId: string
  customer: string
  customerPO: string
  partNumber: string
  componentName: string
  drawingRevision: string
  unit: Unit
  dispatchQuantity: number
  customerApprovalStatus: ApprovalStatus
  customerApprovalReference: string
  customerApprovalDate: string
  packageCount: number
  unitsPerPackage?: number
  packingMethod: string
  packingRemarks: string
  invoiceNumber: string
  deliveryChallanNumber: string
  eWayBillNumber: string
  shippingDocumentRemarks: string
  transporterName: string
  vehicleNumber: string
  trackingNumber: string
  dispatchDate: string
  expectedDeliveryDate: string
  actualDeliveryDate: string
  deliveryRemarks: string
  status: DispatchStatus
  previousStatus?: DispatchStatus
  createdAt: string
  updatedAt: string
}

type Tab = 'Overview' | 'Eligible Jobs' | 'Dispatch Register'

const DISPATCH_KEY = 'aerocore_dispatch_records'
const PRODUCTION_KEY = 'aerocore_production_orders'
const INSPECTION_KEY = 'aerocore_quality_inspections'

const emptyDispatchForm = {
  dispatchQuantity: '',
  customerApprovalStatus: 'Pending' as ApprovalStatus,
  customerApprovalReference: '',
  customerApprovalDate: '',
  packageCount: '1',
  unitsPerPackage: '',
  packingMethod: 'Standard Export Packing',
  packingRemarks: '',
  invoiceNumber: '',
  deliveryChallanNumber: '',
  eWayBillNumber: '',
  shippingDocumentRemarks: '',
  transporterName: '',
  vehicleNumber: '',
  trackingNumber: '',
  dispatchDate: '',
  expectedDeliveryDate: '',
  deliveryRemarks: '',
}

function readStorage<T,>(key: string): T[] {
  try {
    const value = localStorage.getItem(key)
    if (!value) return []

    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed as T[] : []
  } catch {
    return []
  }
}

function makeId() {
  const unique =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8).toUpperCase()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  return `AERO-DSP-${unique}`
}

function formatDate(value?: string) {
  if (!value) return '—'

  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function statusClass(status: string) {
  return status.toLowerCase().replaceAll(' ', '-')
}

function isValidFinalInspection(
  inspection: InspectionRecord,
  job: ProductionJob,
) {
  return (
    inspection.workOrderId === job.workOrderId &&
    inspection.partNumber === job.partNumber &&
    inspection.unit === job.unit &&
    inspection.type?.toLowerCase().includes('final') &&
    inspection.status === 'Passed' &&
    Number(inspection.inspectedQuantity) >= Number(job.completedQuantity) &&
    Number(inspection.acceptedQuantity) > 0 &&
    Number(inspection.rejectedQuantity) >= 0 &&
    Number(inspection.acceptedQuantity) <= Number(inspection.inspectedQuantity) &&
    Number(inspection.acceptedQuantity) +
      Number(inspection.rejectedQuantity) ===
      Number(inspection.inspectedQuantity)
  )
}

function getFinalInspection(
  job: ProductionJob,
  inspections: InspectionRecord[],
) {
  return inspections.find((inspection) =>
    isValidFinalInspection(inspection, job),
  )
}

function getUsedQuantity(
  jobId: string,
  records: DispatchRecord[],
) {
  return records
    .filter((item) =>
      item.productionJobId === jobId &&
      item.status !== 'Cancelled',
    )
    .reduce(
      (total, item) => total + Number(item.dispatchQuantity || 0),
      0,
    )
}

function getAvailableQuantity(
  job: ProductionJob,
  inspections: InspectionRecord[],
  records: DispatchRecord[],
) {
  const inspection = getFinalInspection(job, inspections)

  if (!inspection || job.status !== 'Completed') return 0

  const approvedQuantity = Math.min(
    Number(job.completedQuantity),
    Number(inspection.acceptedQuantity),
  )

  return Math.max(
    0,
    approvedQuantity - getUsedQuantity(job.id, records),
  )
}

export function DispatchManagementPage() {
  const [jobs, setJobs] = useState<ProductionJob[]>([])
  const [inspections, setInspections] = useState<InspectionRecord[]>([])
  const [dispatches, setDispatches] = useState<DispatchRecord[]>([])

  const [activeTab, setActiveTab] = useState<Tab>('Overview')
  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState('All Units')
  const [statusFilter, setStatusFilter] = useState('All Statuses')

  const [selectedJob, setSelectedJob] = useState<ProductionJob | null>(null)
  const [selectedDispatch, setSelectedDispatch] =
    useState<DispatchRecord | null>(null)

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyDispatchForm)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const reloadData = () => {
    setJobs(readStorage<ProductionJob>(PRODUCTION_KEY))
    setInspections(readStorage<InspectionRecord>(INSPECTION_KEY))
    setDispatches(readStorage<DispatchRecord>(DISPATCH_KEY))
  }

  useEffect(() => {
    reloadData()

    const handleStorage = (event: StorageEvent) => {
      if (
        !event.key ||
        [PRODUCTION_KEY, INSPECTION_KEY, DISPATCH_KEY].includes(event.key)
      ) {
        reloadData()
      }
    }

    window.addEventListener('storage', handleStorage)

    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const saveDispatches = (records: DispatchRecord[]) => {
    localStorage.setItem(DISPATCH_KEY, JSON.stringify(records))
    setDispatches(records)
  }

  const showMessage = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 3000)
  }

  const getPassedFinalInspection = (job: ProductionJob) =>
    getFinalInspection(job, inspections)

  const getAlreadyDispatchedQuantity = (jobId: string) =>
    getUsedQuantity(jobId, dispatches)

  const getRemainingQuantity = (job: ProductionJob) =>
    getAvailableQuantity(job, inspections, dispatches)

  const eligibleJobs = useMemo(() => {
    return jobs.filter((job) =>
      job.status === 'Completed' &&
      Number(job.completedQuantity) > 0 &&
      Boolean(getPassedFinalInspection(job)) &&
      getRemainingQuantity(job) > 0,
    )
  }, [jobs, inspections, dispatches])

  const filteredJobs = useMemo(() => {
    const term = search.toLowerCase()

    return eligibleJobs.filter((job) => {
      const matchesSearch =
        job.id.toLowerCase().includes(term) ||
        job.workOrderId.toLowerCase().includes(term) ||
        job.customer.toLowerCase().includes(term) ||
        job.partNumber.toLowerCase().includes(term)

      const matchesUnit =
        unitFilter === 'All Units' || job.unit === unitFilter

      return matchesSearch && matchesUnit
    })
  }, [eligibleJobs, search, unitFilter])

  const filteredDispatches = useMemo(() => {
    const term = search.toLowerCase()

    return dispatches.filter((dispatch) => {
      const matchesSearch =
        dispatch.id.toLowerCase().includes(term) ||
        dispatch.workOrderId.toLowerCase().includes(term) ||
        dispatch.customer.toLowerCase().includes(term) ||
        dispatch.partNumber.toLowerCase().includes(term) ||
        (dispatch.trackingNumber || '').toLowerCase().includes(term)

      const matchesUnit =
        unitFilter === 'All Units' || dispatch.unit === unitFilter

      const matchesStatus =
        statusFilter === 'All Statuses' ||
        dispatch.status === statusFilter

      return matchesSearch && matchesUnit && matchesStatus
    })
  }, [dispatches, search, unitFilter, statusFilter])

  const stats = useMemo(() => ({
    total: dispatches.length,
    awaitingApproval: dispatches.filter(
      (item) => item.status === 'Awaiting Customer Approval',
    ).length,
    ready: dispatches.filter(
      (item) => item.status === 'Ready for Dispatch',
    ).length,
    inTransit: dispatches.filter(
      (item) =>
        item.status === 'In Transit' ||
        item.status === 'Dispatched',
    ).length,
    delivered: dispatches.filter(
      (item) => item.status === 'Delivered',
    ).length,
  }), [dispatches])

  const openCreateForm = (job: ProductionJob) => {
    const remaining = getRemainingQuantity(job)

    if (remaining <= 0) {
      showMessage('No remaining quality-approved quantity is available.')
      return
    }

    setSelectedJob(job)
    setForm({
      ...emptyDispatchForm,
      dispatchQuantity: String(remaining),
    })
    setError('')
    setShowForm(true)
  }

  const closeCreateForm = () => {
    setShowForm(false)
    setSelectedJob(null)
    setForm(emptyDispatchForm)
    setError('')
  }

  const updateForm = (
    field: keyof typeof emptyDispatchForm,
    value: string,
  ) => {
    setForm((previous) => ({ ...previous, [field]: value }))
    setError('')
  }

  const createDispatch = () => {
    if (!selectedJob) return

    const latestJobs = readStorage<ProductionJob>(PRODUCTION_KEY)
    const latestInspections = readStorage<InspectionRecord>(INSPECTION_KEY)
    const latestDispatches = readStorage<DispatchRecord>(DISPATCH_KEY)

    const currentJob =
      latestJobs.find((job) => job.id === selectedJob.id) || selectedJob

    const currentInspection = getFinalInspection(
      currentJob,
      latestInspections.length ? latestInspections : inspections,
    )

    const currentRecords =
      latestDispatches.length || localStorage.getItem(DISPATCH_KEY)
        ? latestDispatches
        : dispatches

    const quantity = Number(form.dispatchQuantity)
    const packages = Number(form.packageCount)
    const unitsPerPackage = Number(form.unitsPerPackage)

    if (currentJob.status !== 'Completed') {
      setError('This production job is not marked Completed.')
      return
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError('Enter a valid whole-number dispatch quantity.')
      return
    }

    if (!currentInspection) {
      setError('A matching passed final inspection is required.')
      return
    }

    const approvedQuantity = Math.min(
      Number(currentJob.completedQuantity),
      Number(currentInspection.acceptedQuantity),
    )

    const alreadyUsed = getUsedQuantity(
      currentJob.id,
      currentRecords,
    )

    const remaining = Math.max(
      0,
      approvedQuantity - alreadyUsed,
    )

    if (remaining <= 0) {
      setError('No remaining quality-approved quantity is available.')
      reloadData()
      return
    }

    if (quantity > remaining) {
      setError(
        `Dispatch quantity cannot exceed the current remaining approved quantity (${remaining}).`,
      )
      reloadData()
      return
    }

    if (!Number.isInteger(packages) || packages <= 0) {
      setError('Enter a valid whole-number package count.')
      return
    }

    if (!Number.isInteger(unitsPerPackage) || unitsPerPackage <= 0) {
      setError('Enter a valid whole-number units-per-package value.')
      return
    }

    const expectedPackages = Math.ceil(quantity / unitsPerPackage)

    if (packages !== expectedPackages) {
      setError(
        `Package count mismatch. For ${quantity} units with ${unitsPerPackage} units per package, enter ${expectedPackages} packages.`,
      )
      return
    }

    if (
      form.customerApprovalStatus === 'Approved' &&
      (
        !form.customerApprovalReference.trim() ||
        !form.customerApprovalDate
      )
    ) {
      setError('Enter the customer approval reference and approval date.')
      return
    }

    if (
      form.dispatchDate &&
      form.expectedDeliveryDate &&
      form.expectedDeliveryDate < form.dispatchDate
    ) {
      setError('Expected delivery date cannot be before the dispatch date.')
      return
    }

    const status: DispatchStatus =
      form.customerApprovalStatus === 'Pending'
        ? 'Awaiting Customer Approval'
        : 'Ready for Dispatch'

    const now = new Date().toISOString()

    const record: DispatchRecord = {
      id: makeId(),
      productionJobId: currentJob.id,
      workOrderId: currentJob.workOrderId,
      customer: currentJob.customer,
      customerPO: currentJob.customerPONumber || '',
      partNumber: currentJob.partNumber,
      componentName: currentJob.componentName,
      drawingRevision: currentJob.drawingRevision,
      unit: currentJob.unit,
      dispatchQuantity: quantity,
      customerApprovalStatus: form.customerApprovalStatus,
      customerApprovalReference:
        form.customerApprovalReference.trim(),
      customerApprovalDate: form.customerApprovalDate,
      packageCount: packages,
      unitsPerPackage,
      packingMethod: form.packingMethod,
      packingRemarks: form.packingRemarks.trim(),
      invoiceNumber: form.invoiceNumber.trim(),
      deliveryChallanNumber: form.deliveryChallanNumber.trim(),
      eWayBillNumber: form.eWayBillNumber.trim(),
      shippingDocumentRemarks:
        form.shippingDocumentRemarks.trim(),
      transporterName: form.transporterName.trim(),
      vehicleNumber: form.vehicleNumber.trim(),
      trackingNumber: form.trackingNumber.trim(),
      dispatchDate: form.dispatchDate,
      expectedDeliveryDate: form.expectedDeliveryDate,
      actualDeliveryDate: '',
      deliveryRemarks: form.deliveryRemarks.trim(),
      status,
      createdAt: now,
      updatedAt: now,
    }

    saveDispatches([record, ...currentRecords])

    setJobs(latestJobs.length ? latestJobs : jobs)
    setInspections(
      latestInspections.length ? latestInspections : inspections,
    )

    closeCreateForm()

    showMessage(
      `Dispatch ${record.id} created successfully. Remaining approved quantity: ${remaining - quantity}.`,
    )
  }

  const updateDispatch = (
    id: string,
    updates: Partial<DispatchRecord>,
  ) => {
    const latestRecords = readStorage<DispatchRecord>(DISPATCH_KEY)

    const currentRecords =
      latestRecords.length || localStorage.getItem(DISPATCH_KEY)
        ? latestRecords
        : dispatches

    const updated = currentRecords.map((item) =>
      item.id === id
        ? { ...item, ...updates, updatedAt: new Date().toISOString() }
        : item,
    )

    saveDispatches(updated)
    setSelectedDispatch(
      updated.find((item) => item.id === id) || null,
    )
  }

  const approveCustomer = (record: DispatchRecord) => {
    if (record.status !== 'Awaiting Customer Approval') {
      showMessage('This dispatch is not awaiting customer approval.')
      return
    }

    if (
      !record.customerApprovalReference.trim() ||
      !record.customerApprovalDate
    ) {
      showMessage('Add the customer approval reference and date first.')
      return
    }

    updateDispatch(record.id, {
      customerApprovalStatus: 'Approved',
      status: 'Ready for Dispatch',
    })

    showMessage('Customer approval recorded. Dispatch is now ready.')
  }

  const markDispatched = (record: DispatchRecord) => {
    if (record.status !== 'Ready for Dispatch') {
      showMessage('Only records marked Ready for Dispatch can be dispatched.')
      return
    }

    if (record.customerApprovalStatus === 'Pending') {
      showMessage('Customer approval is pending.')
      return
    }

    if (!record.transporterName.trim() || !record.dispatchDate) {
      showMessage('Enter transporter name and dispatch date.')
      return
    }

    if (
      !record.invoiceNumber.trim() &&
      !record.deliveryChallanNumber.trim()
    ) {
      showMessage('Enter an invoice number or delivery challan number.')
      return
    }

    if (
      record.expectedDeliveryDate &&
      record.expectedDeliveryDate < record.dispatchDate
    ) {
      showMessage('Expected delivery date cannot be before dispatch date.')
      return
    }

    updateDispatch(record.id, { status: 'Dispatched' })
    showMessage('Shipment marked as dispatched.')
  }

  const markInTransit = (record: DispatchRecord) => {
    if (record.status !== 'Dispatched') {
      showMessage('Only dispatched shipments can be moved to In Transit.')
      return
    }

    updateDispatch(record.id, { status: 'In Transit' })
    showMessage('Shipment status updated to In Transit.')
  }

  const markDelivered = (record: DispatchRecord) => {
    if (record.status !== 'In Transit') {
      showMessage('Only shipments in transit can be marked as delivered.')
      return
    }

    if (!record.actualDeliveryDate) {
      showMessage('Enter the actual delivery date before confirming delivery.')
      return
    }

    if (
      record.dispatchDate &&
      record.actualDeliveryDate < record.dispatchDate
    ) {
      showMessage('Actual delivery date cannot be before dispatch date.')
      return
    }

    updateDispatch(record.id, { status: 'Delivered' })
    showMessage('Delivery confirmation recorded.')
  }

  const putOnHold = (record: DispatchRecord) => {
    if (
      ['Delivered', 'Cancelled', 'On Hold'].includes(record.status)
    ) return

    updateDispatch(record.id, {
      previousStatus: record.status,
      status: 'On Hold',
    })

    showMessage('Dispatch placed On Hold.')
  }

  const resumeDispatch = (record: DispatchRecord) => {
    if (record.status !== 'On Hold') return

    const previous = record.previousStatus

    const allowed: DispatchStatus[] = [
      'Draft',
      'Awaiting Customer Approval',
      'Ready for Dispatch',
      'Dispatched',
      'In Transit',
    ]

    if (!previous || !allowed.includes(previous)) {
      showMessage('Previous dispatch status could not be restored.')
      return
    }

    updateDispatch(record.id, {
      status: previous,
      previousStatus: undefined,
    })

    showMessage(`Dispatch resumed: ${previous}.`)
  }

  const cancelDispatch = (record: DispatchRecord) => {
    if (
      record.status === 'Delivered' ||
      record.status === 'Cancelled'
    ) {
      showMessage('This dispatch cannot be cancelled.')
      return
    }

    updateDispatch(record.id, {
      status: 'Cancelled',
      previousStatus: undefined,
    })

    showMessage('Dispatch cancelled. Its quantity is available again.')
  }

  const exportCSV = () => {
    const headers = [
      'Dispatch ID',
      'Work Order',
      'Customer',
      'Part Number',
      'Unit',
      'Quantity',
      'Package Count',
      'Units Per Package',
      'Packing Method',
      'Customer Approval',
      'Invoice',
      'Delivery Challan',
      'E-Way Bill',
      'Transporter',
      'Vehicle',
      'Tracking Number',
      'Dispatch Date',
      'Expected Delivery',
      'Actual Delivery',
      'Status',
    ]

    const rows = dispatches.map((item) => [
      item.id,
      item.workOrderId,
      item.customer,
      item.partNumber,
      item.unit,
      item.dispatchQuantity,
      item.packageCount,
      item.unitsPerPackage ?? '',
      item.packingMethod,
      item.customerApprovalStatus,
      item.invoiceNumber,
      item.deliveryChallanNumber,
      item.eWayBillNumber,
      item.transporterName,
      item.vehicleNumber,
      item.trackingNumber,
      item.dispatchDate,
      item.expectedDeliveryDate,
      item.actualDeliveryDate,
      item.status,
    ])

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) =>
          `"${String(value ?? '').replaceAll('"', '""')}"`,
        ).join(','),
      )
      .join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'aerocore-dispatch-register.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const handleCreateDispatchClick = () => {
    const currentJobs = readStorage<ProductionJob>(PRODUCTION_KEY)
    const currentInspections = readStorage<InspectionRecord>(INSPECTION_KEY)
    const currentDispatches = readStorage<DispatchRecord>(DISPATCH_KEY)

    setJobs(currentJobs)
    setInspections(currentInspections)
    setDispatches(currentDispatches)

    setActiveTab('Eligible Jobs')
    setSearch('')
    setStatusFilter('All Statuses')
    setUnitFilter('All Units')

    const eligible = currentJobs.filter((job) =>
      job.status === 'Completed' &&
      Number(job.completedQuantity) > 0 &&
      Boolean(getFinalInspection(job, currentInspections)) &&
      getAvailableQuantity(
        job,
        currentInspections,
        currentDispatches,
      ) > 0
    )

    if (eligible.length === 0) {
      showMessage(
        'No eligible jobs available. Complete production and pass final inspection before dispatch.'
      )
      return
    }

    const job = eligible[0]
    const remaining = getAvailableQuantity(
      job,
      currentInspections,
      currentDispatches,
    )

    setSelectedJob(job)
    setForm({
      ...emptyDispatchForm,
      dispatchQuantity: String(remaining),
    })
    setError('')
    setShowForm(true)
  }

  return (
    <div className="dispatch-management-page">
      <div className="dispatch-page-header">
        <div>
          <div className="dispatch-eyebrow">AEROCORE / OPERATIONS</div>

          <div className="dispatch-title-row">
            <div className="dispatch-title-icon">
              <Truck size={24} />
            </div>

            <div>
              <h1>Dispatch Management</h1>
              <p>Customer approval, packing, shipping and delivery tracking</p>
            </div>
          </div>
        </div>

        <div className="dispatch-header-actions">
          <button
            className="dispatch-primary-btn"
            onClick={handleCreateDispatchClick}
          >
            <Plus size={16} /> Create Dispatch
          </button>

          <button
            className="dispatch-outline-btn"
            onClick={reloadData}
          >
            <RefreshCw size={16} /> Refresh
          </button>

          <button
            className="dispatch-outline-btn"
            onClick={exportCSV}
          >
            <Download size={16} /> Export Register
          </button>
        </div>
      </div>

      <div className="dispatch-info-banner">
        <AlertCircle size={19} />
        <span>
          Only completed production jobs with passed final quality inspection
          are eligible. Multiple partial dispatches are supported, up to the
          total accepted final-inspection quantity. Records are stored locally
          in this frontend demo.
        </span>
      </div>

      <div className="dispatch-stats-grid">
        <div className="dispatch-stat-card">
          <div className="dispatch-stat-icon blue">
            <PackageCheck size={21} />
          </div>
          <div>
            <p>Total Dispatch Records</p>
            <h3>{stats.total}</h3>
          </div>
        </div>

        <div className="dispatch-stat-card">
          <div className="dispatch-stat-icon amber">
            <Clock3 size={21} />
          </div>
          <div>
            <p>Awaiting Approval</p>
            <h3>{stats.awaitingApproval}</h3>
          </div>
        </div>

        <div className="dispatch-stat-card">
          <div className="dispatch-stat-icon green">
            <ClipboardCheck size={21} />
          </div>
          <div>
            <p>Ready for Dispatch</p>
            <h3>{stats.ready}</h3>
          </div>
        </div>

        <div className="dispatch-stat-card">
          <div className="dispatch-stat-icon purple">
            <Truck size={21} />
          </div>
          <div>
            <p>Dispatched / In Transit</p>
            <h3>{stats.inTransit}</h3>
          </div>
        </div>

        <div className="dispatch-stat-card">
          <div className="dispatch-stat-icon teal">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <p>Delivered</p>
            <h3>{stats.delivered}</h3>
          </div>
        </div>
      </div>

      <div className="dispatch-tabs">
        {(['Overview', 'Eligible Jobs', 'Dispatch Register'] as Tab[]).map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? 'active' : ''}
            onClick={() => {
              setActiveTab(tab)
              setSearch('')
              setStatusFilter('All Statuses')
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Overview' && (
        <div className="dispatch-overview">
          <div className="dispatch-overview-grid">
            <section className="dispatch-panel">
              <div className="dispatch-panel-heading">
                <h2>Dispatch Workflow</h2>
              </div>

              <div className="dispatch-workflow-list">
                {[
                  ['01', 'Final Quality Clearance', 'Completed production and passed final inspection'],
                  ['02', 'Customer Approval', 'Capture customer approval reference and date'],
                  ['03', 'Packing & Documentation', 'Record package details and shipping documents'],
                  ['04', 'Shipment Dispatch', 'Record transporter, vehicle and tracking details'],
                  ['05', 'Delivery Confirmation', 'Record actual delivery date and remarks'],
                ].map(([number, title, description]) => (
                  <div className="dispatch-workflow-item" key={number}>
                    <div className="dispatch-workflow-number">{number}</div>
                    <div>
                      <strong>{title}</strong>
                      <p>{description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="dispatch-panel">
              <div className="dispatch-panel-heading">
                <h2>Operational Summary</h2>
              </div>

              <div className="dispatch-summary-list">
                <div>
                  <span>Jobs eligible for dispatch</span>
                  <strong>{eligibleJobs.length}</strong>
                </div>
                <div>
                  <span>Awaiting customer approval</span>
                  <strong>{stats.awaitingApproval}</strong>
                </div>
                <div>
                  <span>Ready for dispatch</span>
                  <strong>{stats.ready}</strong>
                </div>
                <div>
                  <span>Shipments in transit</span>
                  <strong>{stats.inTransit}</strong>
                </div>
                <div>
                  <span>Successfully delivered</span>
                  <strong>{stats.delivered}</strong>
                </div>
              </div>

              <button
                className="dispatch-primary-btn dispatch-full-btn"
                onClick={() => setActiveTab('Eligible Jobs')}
              >
                <Boxes size={16} /> View Eligible Production Jobs
              </button>
            </section>
          </div>

          <section className="dispatch-panel">
            <div className="dispatch-panel-heading">
              <h2>Recent Dispatches</h2>

              <button
                className="dispatch-text-btn"
                onClick={() => setActiveTab('Dispatch Register')}
              >
                View Register
              </button>
            </div>

            {dispatches.length === 0 ? (
              <div className="dispatch-empty">
                No dispatch records yet. Completed and quality-cleared jobs
                will appear under Eligible Jobs.
              </div>
            ) : (
              <div className="dispatch-table-wrap">
                <table className="dispatch-table">
                  <thead>
                    <tr>
                      <th>Dispatch ID</th>
                      <th>Customer</th>
                      <th>Part Number</th>
                      <th>Unit</th>
                      <th>Quantity</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {dispatches.slice(0, 5).map((item) => (
                      <tr key={item.id}>
                        <td><strong>{item.id}</strong></td>
                        <td>{item.customer}</td>
                        <td>{item.partNumber}</td>
                        <td>{item.unit}</td>
                        <td>{item.dispatchQuantity}</td>
                        <td>
                          <span className={`dispatch-status ${statusClass(item.status)}`}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'Eligible Jobs' && (
        <section className="dispatch-panel">
          <div className="dispatch-panel-heading">
            <div>
              <h2>Quality-Cleared Production Jobs</h2>
              <p>
                Completed jobs with passed final inspection and remaining
                approved quantity
              </p>
            </div>

            <span className="dispatch-count">
              {eligibleJobs.length} eligible
            </span>
          </div>

          <div className="dispatch-toolbar">
            <div className="dispatch-search-wrap">
              <Search size={17} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search work order, customer or part number..."
              />
            </div>

            <select
              value={unitFilter}
              onChange={(event) => setUnitFilter(event.target.value)}
            >
              <option>All Units</option>
              <option>Peenya</option>
              <option>Hebbal</option>
              <option>Devanahalli</option>
            </select>
          </div>

          {filteredJobs.length === 0 ? (
            <div className="dispatch-empty">
              No eligible jobs found. Check production completion, final
              inspection approval and remaining quantity.
            </div>
          ) : (
            <div className="dispatch-table-wrap">
              <table className="dispatch-table">
                <thead>
                  <tr>
                    <th>Work Order</th>
                    <th>Customer</th>
                    <th>Part Number</th>
                    <th>Completed Qty</th>
                    <th>Already Dispatched</th>
                    <th>Remaining Qty</th>
                    <th>Unit</th>
                    <th>Quality</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredJobs.map((job) => (
                    <tr key={job.id}>
                      <td>
                        <strong>{job.workOrderId}</strong>
                        <small>{job.id}</small>
                      </td>
                      <td>{job.customer}</td>
                      <td>
                        {job.partNumber}
                        <small>{job.componentName}</small>
                      </td>
                      <td>{job.completedQuantity}</td>
                      <td>{getAlreadyDispatchedQuantity(job.id)}</td>
                      <td>
                        <strong>{getRemainingQuantity(job)}</strong>
                      </td>
                      <td>{job.unit}</td>
                      <td>
                        <span className="dispatch-status passed">
                          Final Inspection Passed
                        </span>
                      </td>
                      <td>
                        <button
                          className="dispatch-small-btn"
                          onClick={() => openCreateForm(job)}
                        >
                          <Plus size={14} /> Create Dispatch
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'Dispatch Register' && (
        <section className="dispatch-panel">
          <div className="dispatch-panel-heading">
            <div>
              <h2>Dispatch Register</h2>
              <p>Manage individual partial shipments and delivery status</p>
            </div>

            <span className="dispatch-count">
              {filteredDispatches.length} records
            </span>
          </div>

          <div className="dispatch-toolbar">
            <div className="dispatch-search-wrap">
              <Search size={17} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search dispatch, work order, customer or tracking..."
              />
            </div>

            <select
              value={unitFilter}
              onChange={(event) => setUnitFilter(event.target.value)}
            >
              <option>All Units</option>
              <option>Peenya</option>
              <option>Hebbal</option>
              <option>Devanahalli</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option>All Statuses</option>
              <option>Draft</option>
              <option>Awaiting Customer Approval</option>
              <option>Ready for Dispatch</option>
              <option>Dispatched</option>
              <option>In Transit</option>
              <option>Delivered</option>
              <option>On Hold</option>
              <option>Cancelled</option>
            </select>
          </div>

          {filteredDispatches.length === 0 ? (
            <div className="dispatch-empty">
              No dispatch records match your filters.
            </div>
          ) : (
            <div className="dispatch-table-wrap">
              <table className="dispatch-table">
                <thead>
                  <tr>
                    <th>Dispatch ID</th>
                    <th>Work Order</th>
                    <th>Customer</th>
                    <th>Part Number</th>
                    <th>Quantity</th>
                    <th>Dispatch Date</th>
                    <th>Tracking</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredDispatches.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.id}</strong></td>
                      <td>{item.workOrderId}</td>
                      <td>{item.customer}</td>
                      <td>{item.partNumber}</td>
                      <td>{item.dispatchQuantity}</td>
                      <td>{formatDate(item.dispatchDate)}</td>
                      <td>{item.trackingNumber || '—'}</td>
                      <td>
                        <span className={`dispatch-status ${statusClass(item.status)}`}>
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="dispatch-view-btn"
                          onClick={() => setSelectedDispatch(item)}
                        >
                          <Eye size={15} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {showForm && selectedJob && (
        <div
          className="dispatch-modal-backdrop"
          onClick={closeCreateForm}
        >
          <div
            className="dispatch-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="dispatch-modal-header">
              <div>
                <h2>Create Dispatch Record</h2>
                <p>
                  {selectedJob.workOrderId} · {selectedJob.partNumber}
                </p>
              </div>

              <button onClick={closeCreateForm}>
                <X size={19} />
              </button>
            </div>

            <div className="dispatch-form-body">
              {error && (
                <div className="dispatch-form-error">{error}</div>
              )}

              <div className="dispatch-form-section">
                <h3>Production Details</h3>

                <div className="dispatch-detail-strip">
                  <div>
                    <span>Customer</span>
                    <strong>{selectedJob.customer}</strong>
                  </div>
                  <div>
                    <span>Production Completed</span>
                    <strong>{selectedJob.completedQuantity}</strong>
                  </div>
                  <div>
                    <span>Manufacturing Unit</span>
                    <strong>{selectedJob.unit}</strong>
                  </div>
                  <div>
                    <span>Previously Dispatched</span>
                    <strong>{getAlreadyDispatchedQuantity(selectedJob.id)}</strong>
                  </div>
                  <div>
                    <span>Remaining Approved Qty</span>
                    <strong>{getRemainingQuantity(selectedJob)}</strong>
                  </div>
                </div>

                <div className="dispatch-form-grid">
                  <label>
                    Dispatch Quantity *
                    <input
                      type="number"
                      min="1"
                      max={getRemainingQuantity(selectedJob)}
                      step="1"
                      value={form.dispatchQuantity}
                      onChange={(event) =>
                        updateForm('dispatchQuantity', event.target.value)
                      }
                    />
                  </label>

                  <label>
                    Customer Approval Status *
                    <select
                      value={form.customerApprovalStatus}
                      onChange={(event) =>
                        updateForm('customerApprovalStatus', event.target.value)
                      }
                    >
                      <option>Pending</option>
                      <option>Approved</option>
                      <option>Not Required</option>
                    </select>
                  </label>

                  {form.customerApprovalStatus === 'Approved' && (
                    <>
                      <label>
                        Approval Reference *
                        <input
                          value={form.customerApprovalReference}
                          onChange={(event) =>
                            updateForm(
                              'customerApprovalReference',
                              event.target.value,
                            )
                          }
                          placeholder="Customer approval reference"
                        />
                      </label>

                      <label>
                        Approval Date *
                        <input
                          type="date"
                          value={form.customerApprovalDate}
                          onChange={(event) =>
                            updateForm('customerApprovalDate', event.target.value)
                          }
                        />
                      </label>
                    </>
                  )}
                </div>
              </div>

              <div className="dispatch-form-section">
                <h3>Packing Details</h3>

                <div className="dispatch-form-grid">
                  <label>
                    Dispatch Quantity *
                    <input
                      type="number"
                      value={form.dispatchQuantity}
                      readOnly
                    />
                  </label>

                  <label>
                    Units Per Package *
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={form.unitsPerPackage}
                      onChange={(event) =>
                        updateForm('unitsPerPackage', event.target.value)
                      }
                      placeholder="Example: 30"
                    />
                  </label>

                  <label>
                    Number of Packages *
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={form.packageCount}
                      onChange={(event) =>
                        updateForm('packageCount', event.target.value)
                      }
                    />
                  </label>

                  <label>
                    Packing Method
                    <select
                      value={form.packingMethod}
                      onChange={(event) =>
                        updateForm('packingMethod', event.target.value)
                      }
                    >
                      <option>Standard Export Packing</option>
                      <option>Wooden Crate</option>
                      <option>Protective Foam Packing</option>
                      <option>Carton Packing</option>
                      <option>Customer Specified Packing</option>
                    </select>
                  </label>

                  <div className="dispatch-form-full">
                    {Number(form.dispatchQuantity) > 0 &&
                      Number.isInteger(Number(form.unitsPerPackage)) &&
                      Number(form.unitsPerPackage) > 0 && (
                        <p>
                          Expected packages:{' '}
                          <strong>
                            {Math.ceil(
                              Number(form.dispatchQuantity) /
                              Number(form.unitsPerPackage),
                            )}
                          </strong>
                          {' '}· The final package may contain fewer units.
                        </p>
                      )}
                  </div>

                  <label className="dispatch-form-full">
                    Packing Remarks
                    <textarea
                      value={form.packingRemarks}
                      onChange={(event) =>
                        updateForm('packingRemarks', event.target.value)
                      }
                      placeholder="Packing instructions and remarks..."
                    />
                  </label>
                </div>
              </div>

              <div className="dispatch-form-section">
                <h3>Shipping Documents</h3>

                <div className="dispatch-form-grid">
                  <label>
                    Invoice Number
                    <input
                      value={form.invoiceNumber}
                      onChange={(event) =>
                        updateForm('invoiceNumber', event.target.value)
                      }
                    />
                  </label>

                  <label>
                    Delivery Challan Number
                    <input
                      value={form.deliveryChallanNumber}
                      onChange={(event) =>
                        updateForm('deliveryChallanNumber', event.target.value)
                      }
                    />
                  </label>

                  <label>
                    E-Way Bill Number
                    <input
                      value={form.eWayBillNumber}
                      onChange={(event) =>
                        updateForm('eWayBillNumber', event.target.value)
                      }
                    />
                  </label>

                  <label className="dispatch-form-full">
                    Document Remarks
                    <textarea
                      value={form.shippingDocumentRemarks}
                      onChange={(event) =>
                        updateForm('shippingDocumentRemarks', event.target.value)
                      }
                    />
                  </label>
                </div>
              </div>

              <div className="dispatch-form-section">
                <h3>Transport & Schedule</h3>

                <div className="dispatch-form-grid">
                  <label>
                    Transporter Name
                    <input
                      value={form.transporterName}
                      onChange={(event) =>
                        updateForm('transporterName', event.target.value)
                      }
                    />
                  </label>

                  <label>
                    Vehicle Number
                    <input
                      value={form.vehicleNumber}
                      onChange={(event) =>
                        updateForm('vehicleNumber', event.target.value)
                      }
                    />
                  </label>

                  <label>
                    Tracking / LR Number
                    <input
                      value={form.trackingNumber}
                      onChange={(event) =>
                        updateForm('trackingNumber', event.target.value)
                      }
                    />
                  </label>

                  <label>
                    Dispatch Date
                    <input
                      type="date"
                      value={form.dispatchDate}
                      onChange={(event) =>
                        updateForm('dispatchDate', event.target.value)
                      }
                    />
                  </label>

                  <label>
                    Expected Delivery Date
                    <input
                      type="date"
                      value={form.expectedDeliveryDate}
                      onChange={(event) =>
                        updateForm('expectedDeliveryDate', event.target.value)
                      }
                    />
                  </label>

                  <label className="dispatch-form-full">
                    Delivery Remarks
                    <textarea
                      value={form.deliveryRemarks}
                      onChange={(event) =>
                        updateForm('deliveryRemarks', event.target.value)
                      }
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="dispatch-modal-footer">
              <button
                className="dispatch-outline-btn"
                onClick={closeCreateForm}
              >
                Cancel
              </button>

              <button
                className="dispatch-primary-btn"
                onClick={createDispatch}
              >
                <Save size={16} /> Create Dispatch
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedDispatch && (
        <div
          className="dispatch-modal-backdrop"
          onClick={() => setSelectedDispatch(null)}
        >
          <div
            className="dispatch-modal dispatch-detail-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="dispatch-modal-header">
              <div>
                <h2>Dispatch Details</h2>
                <p>{selectedDispatch.id}</p>
              </div>

              <button onClick={() => setSelectedDispatch(null)}>
                <X size={19} />
              </button>
            </div>

            <div className="dispatch-detail-body">
              <div className="dispatch-detail-status">
                <span className={`dispatch-status ${statusClass(selectedDispatch.status)}`}>
                  {selectedDispatch.status}
                </span>
                <span>
                  {selectedDispatch.workOrderId} · {selectedDispatch.unit}
                </span>
              </div>

              <div className="dispatch-detail-grid">
                <div><span>Customer</span><strong>{selectedDispatch.customer}</strong></div>
                <div><span>Customer PO</span><strong>{selectedDispatch.customerPO || '—'}</strong></div>
                <div><span>Part Number</span><strong>{selectedDispatch.partNumber}</strong></div>
                <div><span>Component</span><strong>{selectedDispatch.componentName}</strong></div>
                <div><span>Drawing Revision</span><strong>{selectedDispatch.drawingRevision}</strong></div>
                <div><span>Dispatch Quantity</span><strong>{selectedDispatch.dispatchQuantity}</strong></div>
                <div><span>Customer Approval</span><strong>{selectedDispatch.customerApprovalStatus}</strong></div>
                <div><span>Approval Reference</span><strong>{selectedDispatch.customerApprovalReference || '—'}</strong></div>
                <div><span>Approval Date</span><strong>{formatDate(selectedDispatch.customerApprovalDate)}</strong></div>
                <div><span>Packages</span><strong>{selectedDispatch.packageCount}</strong></div>
                <div><span>Units Per Package</span><strong>{selectedDispatch.unitsPerPackage ?? 'Not recorded (historical record)'}</strong></div>
                <div><span>Packing Method</span><strong>{selectedDispatch.packingMethod}</strong></div>
                <div><span>Packing Remarks</span><strong>{selectedDispatch.packingRemarks || '—'}</strong></div>
                <div><span>Invoice</span><strong>{selectedDispatch.invoiceNumber || '—'}</strong></div>
                <div><span>Delivery Challan</span><strong>{selectedDispatch.deliveryChallanNumber || '—'}</strong></div>
                <div><span>E-Way Bill</span><strong>{selectedDispatch.eWayBillNumber || '—'}</strong></div>
                <div><span>Document Remarks</span><strong>{selectedDispatch.shippingDocumentRemarks || '—'}</strong></div>
                <div><span>Transporter</span><strong>{selectedDispatch.transporterName || '—'}</strong></div>
                <div><span>Vehicle Number</span><strong>{selectedDispatch.vehicleNumber || '—'}</strong></div>
                <div><span>Tracking Number</span><strong>{selectedDispatch.trackingNumber || '—'}</strong></div>
                <div><span>Dispatch Date</span><strong>{formatDate(selectedDispatch.dispatchDate)}</strong></div>
                <div><span>Expected Delivery</span><strong>{formatDate(selectedDispatch.expectedDeliveryDate)}</strong></div>
                <div><span>Actual Delivery</span><strong>{formatDate(selectedDispatch.actualDeliveryDate)}</strong></div>
                <div><span>Delivery Remarks</span><strong>{selectedDispatch.deliveryRemarks || '—'}</strong></div>
              </div>

              {selectedDispatch.status === 'Awaiting Customer Approval' && (
                <div className="dispatch-form-section">
                  <h3>Record Customer Approval</h3>

                  <div className="dispatch-form-grid">
                    <label>
                      Approval Reference *
                      <input
                        value={selectedDispatch.customerApprovalReference}
                        onChange={(event) =>
                          updateDispatch(selectedDispatch.id, {
                            customerApprovalReference: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label>
                      Approval Date *
                      <input
                        type="date"
                        value={selectedDispatch.customerApprovalDate}
                        onChange={(event) =>
                          updateDispatch(selectedDispatch.id, {
                            customerApprovalDate: event.target.value,
                          })
                        }
                      />
                    </label>
                  </div>

                  <button
                    className="dispatch-primary-btn"
                    onClick={() => approveCustomer(selectedDispatch)}
                  >
                    <CheckCircle2 size={16} /> Confirm Customer Approval
                  </button>
                </div>
              )}

              {selectedDispatch.status === 'Ready for Dispatch' && (
                <div className="dispatch-form-section">
                  <h3>Confirm Shipment Dispatch</h3>
                  <p>
                    Ensure transporter, dispatch date, and invoice or delivery
                    challan have been entered in the dispatch record.
                  </p>

                  <button
                    className="dispatch-primary-btn"
                    onClick={() => markDispatched(selectedDispatch)}
                  >
                    <Truck size={16} /> Mark as Dispatched
                  </button>
                </div>
              )}

              {selectedDispatch.status === 'Dispatched' && (
                <button
                  className="dispatch-primary-btn"
                  onClick={() => markInTransit(selectedDispatch)}
                >
                  <MapPin size={16} /> Mark In Transit
                </button>
              )}

              {selectedDispatch.status === 'In Transit' && (
                <div className="dispatch-form-section">
                  <h3>Delivery Confirmation</h3>

                  <label>
                    Actual Delivery Date *
                    <input
                      type="date"
                      value={selectedDispatch.actualDeliveryDate}
                      onChange={(event) =>
                        updateDispatch(selectedDispatch.id, {
                          actualDeliveryDate: event.target.value,
                        })
                      }
                    />
                  </label>

                  <label>
                    Delivery Remarks
                    <textarea
                      value={selectedDispatch.deliveryRemarks}
                      onChange={(event) =>
                        updateDispatch(selectedDispatch.id, {
                          deliveryRemarks: event.target.value,
                        })
                      }
                    />
                  </label>

                  <button
                    className="dispatch-primary-btn"
                    onClick={() => markDelivered(selectedDispatch)}
                  >
                    <CheckCircle2 size={16} /> Confirm Delivered
                  </button>
                </div>
              )}

              {selectedDispatch.status === 'On Hold' && (
                <div className="dispatch-form-section">
                  <h3>Dispatch On Hold</h3>
                  <p>
                    Previous status: {selectedDispatch.previousStatus || 'Not available'}
                  </p>

                  <button
                    className="dispatch-primary-btn"
                    onClick={() => resumeDispatch(selectedDispatch)}
                  >
                    <PlayCircle size={16} /> Resume Dispatch
                  </button>
                </div>
              )}

              {!['Delivered', 'Cancelled', 'On Hold'].includes(selectedDispatch.status) && (
                <div className="dispatch-form-section">
                  <h3>Dispatch Actions</h3>

                  <div className="dispatch-header-actions">
                    <button
                      className="dispatch-outline-btn"
                      onClick={() => putOnHold(selectedDispatch)}
                    >
                      <PauseCircle size={16} /> Put On Hold
                    </button>

                    <button
                      className="dispatch-outline-btn"
                      onClick={() => cancelDispatch(selectedDispatch)}
                    >
                      <Ban size={16} /> Cancel Dispatch
                    </button>
                  </div>
                </div>
              )}

              {selectedDispatch.status === 'On Hold' && (
                <div className="dispatch-form-section">
                  <button
                    className="dispatch-outline-btn"
                    onClick={() => cancelDispatch(selectedDispatch)}
                  >
                    <Ban size={16} /> Cancel Dispatch
                  </button>
                </div>
              )}
            </div>

            <div className="dispatch-modal-footer">
              <button
                className="dispatch-outline-btn"
                onClick={() => setSelectedDispatch(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="dispatch-toast">{toast}</div>}
    </div>
  )
}
