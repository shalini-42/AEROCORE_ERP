
import { useMemo, useState } from 'react'
import {
  Boxes,
  Plus,
  Search,
  Eye,
  Pencil,
  X,
  Save,
  Trash2,
  CheckCircle2,
  Clock3,
  FileCheck,
  Factory,
  Package,
  Settings,
  GitBranch,
  AlertCircle,
  ClipboardList,
  ArrowUp,
  ArrowDown,
  ShieldCheck,
} from 'lucide-react'
import './BOMRoutingPage.css'
import { useDialog } from '../../../components/dialogs/DialogProvider'

type BOMStatus = 'Draft' | 'Under Review' | 'Approved' | 'Obsolete'
type ItemType = 'Raw Material' | 'Bought-out Item'
type Unit = 'Peenya' | 'Hebbal' | 'Devanahalli'

interface EngineeringTask {
  id: string
  workOrderId: string
  customer: string
  customerPONumber: string
  partNumber: string
  componentName: string
  drawingRevision: string
  plannedQuantity: number
  unit: Unit
  priority: string
  status: string
  assignedEngineer: string
  department: string
}

interface BOMItem {
  id: string
  itemType: ItemType
  itemCode: string
  description: string
  materialGrade: string
  specification: string
  quantityPerUnit: number
  unitOfMeasure: string
  scrapPercentage: number
  remarks: string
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

interface BOMRecord {
  id: string
  engineeringTaskId: string
  workOrderId: string
  partNumber: string
  componentName: string
  customer: string
  drawingRevision: string
  revision: string
  effectiveDate: string
  unit: Unit
  status: BOMStatus
  items: BOMItem[]
  routing: RoutingOperation[]
  remarks: string
  createdAt: string
  updatedAt: string
  approvedAt?: string
}

type ModalMode = 'create' | 'edit' | 'view' | null

interface BOMForm {
  engineeringTaskId: string
  revision: string
  effectiveDate: string
  remarks: string
  items: BOMItem[]
  routing: RoutingOperation[]
}

const TASK_KEY = 'aerocore_engineering_tasks'
const BOM_KEY = 'aerocore_bom_records'

const emptyItem = (): BOMItem => ({
  id: crypto.randomUUID(),
  itemType: 'Raw Material',
  itemCode: '',
  description: '',
  materialGrade: '',
  specification: '',
  quantityPerUnit: 1,
  unitOfMeasure: 'Nos',
  scrapPercentage: 0,
  remarks: '',
})

const emptyOperation = (sequence: number): RoutingOperation => ({
  id: crypto.randomUUID(),
  sequence,
  operationName: '',
  workCentre: '',
  machine: '',
  department: 'Machining',
  setupTime: 0,
  cycleTime: 0,
  inspectionRequired: false,
  instructions: '',
})

const emptyForm: BOMForm = {
  engineeringTaskId: '',
  revision: 'A',
  effectiveDate: '',
  remarks: '',
  items: [emptyItem()],
  routing: [emptyOperation(10)],
}

const readStorage = <T,>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key)
    return value ? (JSON.parse(value) as T) : fallback
  } catch {
    return fallback
  }
}

const writeBOMs = (records: BOMRecord[]) => {
  localStorage.setItem(BOM_KEY, JSON.stringify(records))
}

const createBOMId = () => {
  const year = new Date().getFullYear()
  const random = Math.floor(1000 + Math.random() * 9000)
  return `AERO-BOM-${year}-${random}`
}

const formatDate = (value?: string) => {
  if (!value) return '—'

  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const statusClass = (status: BOMStatus) => {
  switch (status) {
    case 'Draft':
      return 'bom-status-draft'
    case 'Under Review':
      return 'bom-status-review'
    case 'Approved':
      return 'bom-status-approved'
    case 'Obsolete':
      return 'bom-status-obsolete'
    default:
      return ''
  }
}

const createInitialForm = (record?: BOMRecord): BOMForm => {
  if (!record) {
    return {
      ...emptyForm,
      items: [emptyItem()],
      routing: [emptyOperation(10)],
    }
  }

  return {
    engineeringTaskId: record.engineeringTaskId,
    revision: record.revision,
    effectiveDate: record.effectiveDate,
    remarks: record.remarks,
    items: record.items.map((item) => ({ ...item })),
    routing: record.routing.map((operation) => ({ ...operation })),
  }
}

export function BOMRoutingPage() {
  const { showMessage, confirm } = useDialog()

const showBOMMessage = (message: string) => {
  const isSuccess = /successfully|created successfully/i.test(message)

  showMessage({
    type: isSuccess ? 'success' : 'warning',
    title: isSuccess ? 'Success' : 'Engineering Notification',
    message,
  })
}
  const [engineeringTasks] = useState<EngineeringTask[]>(() =>
    readStorage<EngineeringTask[]>(TASK_KEY, []),
  )

  const [records, setRecords] = useState<BOMRecord[]>(() =>
    readStorage<BOMRecord[]>(BOM_KEY, []),
  )

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [unitFilter, setUnitFilter] = useState('All')
  const [modalMode, setModalMode] = useState<ModalMode>(null)
  const [selectedRecord, setSelectedRecord] = useState<BOMRecord | null>(null)
  const [form, setForm] = useState<BOMForm>(createInitialForm())

  const eligibleTasks = useMemo(
    () =>
      engineeringTasks.filter(
        (task) =>
          task.status === 'Released' &&
          !records.some(
            (record) => record.engineeringTaskId === task.id,
          ),
      ),
    [engineeringTasks, records],
  )

  const filteredRecords = useMemo(() => {
    const query = search.toLowerCase().trim()

    return records.filter((record) => {
      const matchesSearch =
        !query ||
        record.id.toLowerCase().includes(query) ||
        record.partNumber.toLowerCase().includes(query) ||
        record.componentName.toLowerCase().includes(query) ||
        record.engineeringTaskId.toLowerCase().includes(query) ||
        record.customer.toLowerCase().includes(query)

      const matchesStatus =
        statusFilter === 'All' || record.status === statusFilter

      const matchesUnit =
        unitFilter === 'All' || record.unit === unitFilter

      return matchesSearch && matchesStatus && matchesUnit
    })
  }, [records, search, statusFilter, unitFilter])

  const stats = useMemo(
    () => ({
      total: records.length,
      draft: records.filter((record) => record.status === 'Draft').length,
      review: records.filter((record) => record.status === 'Under Review').length,
      approved: records.filter((record) => record.status === 'Approved').length,
      obsolete: records.filter((record) => record.status === 'Obsolete').length,
    }),
    [records],
  )

  const selectedTask = engineeringTasks.find(
    (task) => task.id === form.engineeringTaskId,
  )

  const readOnly = modalMode === 'view'
  const locked = selectedRecord?.status === 'Approved' ||
    selectedRecord?.status === 'Obsolete'

  const closeModal = () => {
    setModalMode(null)
    setSelectedRecord(null)
    setForm(createInitialForm())
  }

  const openCreate = () => {
    if (eligibleTasks.length === 0) {
      showBOMMessage(
        'No released Engineering Tasks are available for new BOM creation.',
      )
      return
    }

    setSelectedRecord(null)
    setForm(createInitialForm())
    setModalMode('create')
  }

  const openEdit = (record: BOMRecord) => {
    if (record.status === 'Approved' || record.status === 'Obsolete') {
      showBOMMessage(
        'Approved or obsolete BOM records cannot be edited. Create a new revision instead.',
      )
      return
    }

    setSelectedRecord(record)
    setForm(createInitialForm(record))
    setModalMode('edit')
  }

  const openView = (record: BOMRecord) => {
    setSelectedRecord(record)
    setForm(createInitialForm(record))
    setModalMode('view')
  }

  const updateFormField = <K extends keyof BOMForm>(
    field: K,
    value: BOMForm[K],
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  const updateItem = <K extends keyof BOMItem>(
    itemId: string,
    field: K,
    value: BOMItem[K],
  ) => {
    setForm((previous) => ({
      ...previous,
      items: previous.items.map((item) =>
        item.id === itemId ? { ...item, [field]: value } : item,
      ),
    }))
  }

  const addItem = () => {
    setForm((previous) => ({
      ...previous,
      items: [...previous.items, emptyItem()],
    }))
  }

  const removeItem = (itemId: string) => {
    setForm((previous) => ({
      ...previous,
      items: previous.items.filter((item) => item.id !== itemId),
    }))
  }

  const updateOperation = <K extends keyof RoutingOperation>(
    operationId: string,
    field: K,
    value: RoutingOperation[K],
  ) => {
    setForm((previous) => ({
      ...previous,
      routing: previous.routing.map((operation) =>
        operation.id === operationId
          ? { ...operation, [field]: value }
          : operation,
      ),
    }))
  }

  const addOperation = () => {
    setForm((previous) => ({
      ...previous,
      routing: [
        ...previous.routing,
        emptyOperation((previous.routing.length + 1) * 10),
      ],
    }))
  }

  const removeOperation = (operationId: string) => {
    setForm((previous) => ({
      ...previous,
      routing: previous.routing
        .filter((operation) => operation.id !== operationId)
        .map((operation, index) => ({
          ...operation,
          sequence: (index + 1) * 10,
        })),
    }))
  }

  const moveOperation = (operationId: string, direction: -1 | 1) => {
    setForm((previous) => {
      const currentIndex = previous.routing.findIndex(
        (operation) => operation.id === operationId,
      )
      const targetIndex = currentIndex + direction

      if (
        currentIndex < 0 ||
        targetIndex < 0 ||
        targetIndex >= previous.routing.length
      ) {
        return previous
      }

      const routing = [...previous.routing]
      ;[routing[currentIndex], routing[targetIndex]] = [
        routing[targetIndex],
        routing[currentIndex],
      ]

      return {
        ...previous,
        routing: routing.map((operation, index) => ({
          ...operation,
          sequence: (index + 1) * 10,
        })),
      }
    })
  }

  const validateForm = () => {
    if (!form.engineeringTaskId) {
      showBOMMessage('Select a released Engineering Task.')
      return false
    }

    if (!form.revision.trim()) {
      showBOMMessage('Enter the BOM revision.')
      return false
    }

    if (!form.effectiveDate) {
      showBOMMessage('Select the effective date.')
      return false
    }

    if (form.items.length === 0) {
      showBOMMessage('Add at least one BOM item.')
      return false
    }

    for (const [index, item] of form.items.entries()) {
      if (
        !item.itemCode.trim() ||
        !item.description.trim() ||
        !item.materialGrade.trim() ||
        !item.specification.trim() ||
        item.quantityPerUnit <= 0
      ) {
        showBOMMessage(
          `Complete item ${index + 1}: code, description, grade, specification and a quantity greater than zero are required.`,
        )
        return false
      }

      if (item.scrapPercentage < 0 || item.scrapPercentage > 100) {
        showBOMMessage(`Enter a valid scrap percentage for item ${index + 1}.`)
        return false
      }
    }

    if (form.routing.length === 0) {
      showBOMMessage('Add at least one routing operation.')
      return false
    }

    for (const [index, operation] of form.routing.entries()) {
      if (
        !operation.operationName.trim() ||
        !operation.workCentre.trim() ||
        !operation.department.trim()
      ) {
        showBOMMessage(
          `Complete the operation name, work centre and department for operation ${index + 1}.`,
        )
        return false
      }

      if (operation.setupTime < 0 || operation.cycleTime < 0) {
        showBOMMessage(`Time values cannot be negative in operation ${index + 1}.`)
        return false
      }
    }

    return true
  }

  const saveRecord = (submitForReview: boolean) => {
    if (!validateForm()) return

    const task = engineeringTasks.find(
      (item) => item.id === form.engineeringTaskId,
    )

    if (!task) {
      showBOMMessage('The selected Engineering Task could not be found.')
      return
    }

    const now = new Date().toISOString()
    const status: BOMStatus = submitForReview ? 'Under Review' : 'Draft'

    if (modalMode === 'create') {
      const duplicate = records.some(
        (record) => record.engineeringTaskId === task.id,
      )

      if (duplicate) {
        showBOMMessage(
          'A BOM already exists for this Engineering Task. Use revision control to manage changes.',
        )
        return
      }

      const newRecord: BOMRecord = {
        id: createBOMId(),
        engineeringTaskId: task.id,
        workOrderId: task.workOrderId,
        partNumber: task.partNumber,
        componentName: task.componentName,
        customer: task.customer,
        drawingRevision: task.drawingRevision,
        revision: form.revision.trim().toUpperCase(),
        effectiveDate: form.effectiveDate,
        unit: task.unit,
        status,
        items: form.items.map((item) => ({ ...item })),
        routing: form.routing.map((operation, index) => ({
          ...operation,
          sequence: (index + 1) * 10,
        })),
        remarks: form.remarks,
        createdAt: now,
        updatedAt: now,
      }

      const updated = [newRecord, ...records]
      setRecords(updated)
      writeBOMs(updated)
      closeModal()
      return
    }

    if (modalMode !== 'edit' || !selectedRecord) return

    const updated: BOMRecord[] = records.map((record) =>
      record.id === selectedRecord.id
        ? {
            ...record,
            revision: form.revision.trim().toUpperCase(),
            effectiveDate: form.effectiveDate,
            remarks: form.remarks,
            items: form.items.map((item) => ({ ...item })),
            routing: form.routing.map((operation, index) => ({
              ...operation,
              sequence: (index + 1) * 10,
            })),
            status,
            updatedAt: now,
          }
        : record,
    )

    setRecords(updated)
    writeBOMs(updated)
    closeModal()
  }

  
  
  const approveRecord = async (record: BOMRecord) => {
    if (record.status !== 'Under Review') {
      showBOMMessage('Only BOMs under review can be approved.')
      return
    }

    const confirmed = await confirm({
      title: 'Approve BOM?',
      message: `Approve BOM ${record.id}, revision ${record.revision}?`,
      confirmText: 'Approve',
      cancelText: 'Cancel',
    })

    if (!confirmed) return

    const updated = records.map((item) =>
      item.id === record.id
        ? {
            ...item,
            status: 'Approved' as BOMStatus,
            approvedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
        : item,
    )

    setRecords(updated)
    writeBOMs(updated)
    closeModal()
  }

  const submitForReview = (record: BOMRecord) => {
    if (record.status !== 'Draft') return

    const updated = records.map((item) =>
      item.id === record.id
        ? {
            ...item,
            status: 'Under Review' as BOMStatus,
            updatedAt: new Date().toISOString(),
          }
        : item,
    )

    setRecords(updated)
    writeBOMs(updated)
    closeModal()
  }

  const createNewRevision = async (record: BOMRecord) => {
    if (record.status !== 'Approved') {
      showBOMMessage('A new revision can be created from an approved BOM.')
      return
    }

    const existingRevisions = records
      .filter((item) => item.engineeringTaskId === record.engineeringTaskId)
      .map((item) => item.revision)

    const nextRevision = String.fromCharCode(
      Math.max(
        ...existingRevisions.map((revision) =>
          revision.toUpperCase().charCodeAt(0),
        ),
        64,
      ) + 1,
    )

    const confirmed = await confirm({
      title: 'Create New Revision?',
      message: `Create a new draft revision ${nextRevision} based on ${record.id}?`,
      confirmText: 'Create Revision',
      cancelText: 'Cancel',
    })

    if (!confirmed) return

    const newRecord: BOMRecord = {
      ...record,
      id: createBOMId(),
      revision: nextRevision,
      status: 'Draft',
      items: record.items.map((item) => ({
        ...item,
        id: crypto.randomUUID(),
      })),
      routing: record.routing.map((operation) => ({
        ...operation,
        id: crypto.randomUUID(),
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      approvedAt: undefined,
    }

    const updated = [newRecord, ...records]
    setRecords(updated)
    writeBOMs(updated)
    openEdit(newRecord)
  }

  const markObsolete = async (record: BOMRecord) => {
    if (record.status !== 'Approved') {
      showBOMMessage('Only approved BOMs can be marked obsolete.')
      return
    }

    const confirmed = await confirm({
      title: 'Mark BOM Obsolete?',
      message: `Mark BOM ${record.id} revision ${record.revision} as obsolete?`,
      confirmText: 'Mark Obsolete',
      cancelText: 'Cancel',
      danger: true,
    })

    if (!confirmed) return

    const updated = records.map((item) =>
      item.id === record.id
        ? {
            ...item,
            status: 'Obsolete' as BOMStatus,
            updatedAt: new Date().toISOString(),
          }
        : item,
    )

    setRecords(updated)
    writeBOMs(updated)
    closeModal()
  }

  const deleteRecord = async (record: BOMRecord) => {
    if (record.status === 'Approved' || record.status === 'Obsolete') {
      showBOMMessage('Approved or obsolete BOM records cannot be deleted.')
      return
    }

    const confirmed = await confirm({
      title: 'Delete BOM?',
      message: `Delete BOM ${record.id}?`,
      confirmText: 'Delete',
      cancelText: 'Keep BOM',
      danger: true,
    })

    if (!confirmed) return

    const updated = records.filter((item) => item.id !== record.id)
    setRecords(updated)
    writeBOMs(updated)
    closeModal()
  }


  const totalMaterialLines = form.items.length
  const totalOperations = form.routing.length

  const totalCycleTime = form.routing.reduce(
    (total, operation) => total + operation.cycleTime,
    0,
  )

  return (
    <div className="bom-routing-page">
      <div className="bom-page-header">
        <div className="bom-page-heading">
          <div className="bom-heading-icon">
            <Boxes size={25} />
          </div>
          <div>
            <h1>BOM & Routing Management</h1>
            <p>
              Define component materials, manufacturing structure and
              operation-wise production routing.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="bom-primary-btn"
          onClick={openCreate}
        >
          <Plus size={17} />
          Create New BOM
        </button>
      </div>

      <div className="bom-stats-grid">
        <div className="bom-stat-card">
          <div className="bom-stat-icon bom-stat-blue">
            <Boxes size={21} />
          </div>
          <div>
            <span>Total BOM Records</span>
            <strong>{stats.total}</strong>
          </div>
        </div>

        <div className="bom-stat-card">
          <div className="bom-stat-icon bom-stat-orange">
            <Clock3 size={21} />
          </div>
          <div>
            <span>Draft</span>
            <strong>{stats.draft}</strong>
          </div>
        </div>

        <div className="bom-stat-card">
          <div className="bom-stat-icon bom-stat-purple">
            <FileCheck size={21} />
          </div>
          <div>
            <span>Under Review</span>
            <strong>{stats.review}</strong>
          </div>
        </div>

        <div className="bom-stat-card">
          <div className="bom-stat-icon bom-stat-green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Approved</span>
            <strong>{stats.approved}</strong>
          </div>
        </div>

        <div className="bom-stat-card">
          <div className="bom-stat-icon bom-stat-red">
            <AlertCircle size={21} />
          </div>
          <div>
            <span>Obsolete</span>
            <strong>{stats.obsolete}</strong>
          </div>
        </div>
      </div>

      <div className="bom-information-banner">
        <ShieldCheck size={21} />
        <div>
          <strong>Engineering-controlled manufacturing definition</strong>
          <p>
            BOM and routing records are created from released engineering
            tasks. Approved BOMs are locked; changes must be managed through
            a new revision.
          </p>
        </div>
      </div>

      <div className="bom-toolbar">
        <div className="bom-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search BOM, part number, component or customer..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter BOM status"
        >
          <option value="All">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Under Review">Under Review</option>
          <option value="Approved">Approved</option>
          <option value="Obsolete">Obsolete</option>
        </select>

        <select
          value={unitFilter}
          onChange={(event) => setUnitFilter(event.target.value)}
          aria-label="Filter manufacturing unit"
        >
          <option value="All">All Units</option>
          <option value="Peenya">Peenya</option>
          <option value="Hebbal">Hebbal</option>
          <option value="Devanahalli">Devanahalli</option>
        </select>
      </div>

      <div className="bom-table-card">
        <div className="bom-table-heading">
          <div>
            <h2>Bill of Materials Register</h2>
            <p>{filteredRecords.length} records found</p>
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="bom-empty-state">
            <div className="bom-empty-icon">
              <Boxes size={31} />
            </div>
            <h3>No BOM Records Found</h3>
            <p>
              Create a BOM using a released Engineering Task to define the
              component materials and manufacturing route.
            </p>
            {records.length === 0 && (
              <button
                type="button"
                className="bom-primary-btn"
                onClick={openCreate}
              >
                <Plus size={16} />
                Create First BOM
              </button>
            )}
          </div>
        ) : (
          <div className="bom-table-scroll">
            <table className="bom-table">
              <thead>
                <tr>
                  <th>BOM Number</th>
                  <th>Part Number / Component</th>
                  <th>Engineering Task</th>
                  <th>Revision</th>
                  <th>Material Lines</th>
                  <th>Operations</th>
                  <th>Unit</th>
                  <th>Effective Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong className="bom-record-id">{record.id}</strong>
                    </td>
                    <td>
                      <span className="bom-table-primary">
                        {record.partNumber}
                      </span>
                      <small>{record.componentName}</small>
                    </td>
                    <td>{record.engineeringTaskId}</td>
                    <td>
                      <span className="bom-revision-badge">
                        Rev. {record.revision}
                      </span>
                    </td>
                    <td>{record.items.length}</td>
                    <td>{record.routing.length}</td>
                    <td>{record.unit}</td>
                    <td>{formatDate(record.effectiveDate)}</td>
                    <td>
                      <span
                        className={`bom-status-badge ${statusClass(record.status)}`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>
                      <div className="bom-actions">
                        <button
                          type="button"
                          title="View BOM"
                          aria-label={`View ${record.id}`}
                          onClick={() => openView(record)}
                        >
                          <Eye size={17} />
                        </button>
                        {record.status !== 'Approved' &&
                          record.status !== 'Obsolete' && (
                            <button
                              type="button"
                              title="Edit BOM"
                              aria-label={`Edit ${record.id}`}
                              onClick={() => openEdit(record)}
                            >
                              <Pencil size={17} />
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalMode && (
        <div
          className="bom-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal()
          }}
        >
          <div
            className="bom-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bom-modal-title"
          >
            <div className="bom-modal-header">
              <div>
                <h2 id="bom-modal-title">
                  {modalMode === 'create'
                    ? 'Create Bill of Materials'
                    : modalMode === 'edit'
                      ? 'Edit Bill of Materials'
                      : 'BOM & Routing Details'}
                </h2>
                <p>
                  {selectedRecord
                    ? `${selectedRecord.id} · Revision ${selectedRecord.revision}`
                    : 'Define material requirements and manufacturing operations.'}
                </p>
              </div>
              <button
                type="button"
                className="bom-modal-close"
                onClick={closeModal}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <div className="bom-modal-body">
              <section className="bom-form-section">
                <div className="bom-section-heading">
                  <Package size={19} />
                  <h3>Part & Engineering Reference</h3>
                </div>

                {modalMode === 'create' ? (
                  <label className="bom-field">
                    <span>Released Engineering Task *</span>
                    <select
                      value={form.engineeringTaskId}
                      onChange={(event) =>
                        updateFormField(
                          'engineeringTaskId',
                          event.target.value,
                        )
                      }
                    >
                      <option value="">Select Engineering Task</option>
                      {eligibleTasks.map((task) => (
                        <option key={task.id} value={task.id}>
                          {task.id} — {task.partNumber} — {task.customer}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <div className="bom-reference-grid">
                    <div>
                      <span>Engineering Task</span>
                      <strong>{selectedRecord?.engineeringTaskId}</strong>
                    </div>
                    <div>
                      <span>Part Number</span>
                      <strong>{selectedRecord?.partNumber}</strong>
                    </div>
                    <div>
                      <span>Component</span>
                      <strong>{selectedRecord?.componentName}</strong>
                    </div>
                    <div>
                      <span>Customer</span>
                      <strong>{selectedRecord?.customer}</strong>
                    </div>
                    <div>
                      <span>Drawing Revision</span>
                      <strong>{selectedRecord?.drawingRevision}</strong>
                    </div>
                    <div>
                      <span>Manufacturing Unit</span>
                      <strong>{selectedRecord?.unit}</strong>
                    </div>
                  </div>
                )}

                {modalMode === 'create' && selectedTask && (
                  <div className="bom-reference-grid">
                    <div>
                      <span>Part Number</span>
                      <strong>{selectedTask.partNumber}</strong>
                    </div>
                    <div>
                      <span>Component</span>
                      <strong>{selectedTask.componentName}</strong>
                    </div>
                    <div>
                      <span>Customer</span>
                      <strong>{selectedTask.customer}</strong>
                    </div>
                    <div>
                      <span>Drawing Revision</span>
                      <strong>{selectedTask.drawingRevision}</strong>
                    </div>
                    <div>
                      <span>Work Order</span>
                      <strong>{selectedTask.workOrderId}</strong>
                    </div>
                    <div>
                      <span>Unit</span>
                      <strong>{selectedTask.unit}</strong>
                    </div>
                  </div>
                )}

                <div className="bom-form-grid">
                  <label className="bom-field">
                    <span>BOM Revision *</span>
                    <input
                      type="text"
                      value={form.revision}
                      disabled={readOnly || locked}
                      placeholder="Example: A"
                      onChange={(event) =>
                        updateFormField('revision', event.target.value)
                      }
                    />
                  </label>

                  <label className="bom-field">
                    <span>Effective Date *</span>
                    <input
                      type="date"
                      value={form.effectiveDate}
                      disabled={readOnly || locked}
                      onChange={(event) =>
                        updateFormField('effectiveDate', event.target.value)
                      }
                    />
                  </label>
                </div>
              </section>

              <section className="bom-form-section">
                <div className="bom-section-heading bom-section-heading-between">
                  <div>
                    <Boxes size={19} />
                    <h3>Bill of Materials Items</h3>
                  </div>
                  {!readOnly && !locked && (
                    <button
                      type="button"
                      className="bom-add-btn"
                      onClick={addItem}
                    >
                      <Plus size={15} />
                      Add Material
                    </button>
                  )}
                </div>

                <p className="bom-section-description">
                  Define the raw materials and bought-out items required to
                  manufacture one finished component.
                </p>

                {form.items.map((item, index) => (
                  <div className="bom-item-card" key={item.id}>
                    <div className="bom-item-card-header">
                      <strong>Material Item {index + 1}</strong>
                      {!readOnly && !locked && (
                        <button
                          type="button"
                          className="bom-remove-btn"
                          onClick={() => removeItem(item.id)}
                          disabled={form.items.length === 1}
                          title="Remove item"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>

                    <div className="bom-form-grid">
                      <label className="bom-field">
                        <span>Item Type *</span>
                        <select
                          value={item.itemType}
                          disabled={readOnly || locked}
                          onChange={(event) =>
                            updateItem(
                              item.id,
                              'itemType',
                              event.target.value as ItemType,
                            )
                          }
                        >
                          <option value="Raw Material">Raw Material</option>
                          <option value="Bought-out Item">
                            Bought-out Item
                          </option>
                        </select>
                      </label>

                      <label className="bom-field">
                        <span>Item / Material Code *</span>
                        <input
                          value={item.itemCode}
                          disabled={readOnly || locked}
                          placeholder="Enter item code"
                          onChange={(event) =>
                            updateItem(item.id, 'itemCode', event.target.value)
                          }
                        />
                      </label>

                      <label className="bom-field">
                        <span>Description *</span>
                        <input
                          value={item.description}
                          disabled={readOnly || locked}
                          placeholder="Material or component description"
                          onChange={(event) =>
                            updateItem(
                              item.id,
                              'description',
                              event.target.value,
                            )
                          }
                        />
                      </label>

                      <label className="bom-field">
                        <span>Material Grade *</span>
                        <input
                          value={item.materialGrade}
                          disabled={readOnly || locked}
                          placeholder="Example: Aluminium alloy grade"
                          onChange={(event) =>
                            updateItem(
                              item.id,
                              'materialGrade',
                              event.target.value,
                            )
                          }
                        />
                      </label>

                      <label className="bom-field bom-field-wide">
                        <span>Specification / Standard *</span>
                        <input
                          value={item.specification}
                          disabled={readOnly || locked}
                          placeholder="Enter material specification, standard or drawing reference"
                          onChange={(event) =>
                            updateItem(
                              item.id,
                              'specification',
                              event.target.value,
                            )
                          }
                        />
                      </label>

                      <label className="bom-field">
                        <span>Quantity Per Component *</span>
                        <input
                          type="number"
                          min="0.001"
                          step="0.001"
                          value={item.quantityPerUnit}
                          disabled={readOnly || locked}
                          onChange={(event) =>
                            updateItem(
                              item.id,
                              'quantityPerUnit',
                              Number(event.target.value),
                            )
                          }
                        />
                      </label>

                      <label className="bom-field">
                        <span>Unit of Measure</span>
                        <select
                          value={item.unitOfMeasure}
                          disabled={readOnly || locked}
                          onChange={(event) =>
                            updateItem(
                              item.id,
                              'unitOfMeasure',
                              event.target.value,
                            )
                          }
                        >
                          <option value="Nos">Nos</option>
                          <option value="Kg">Kg</option>
                          <option value="Gram">Gram</option>
                          <option value="Meter">Meter</option>
                          <option value="MM">MM</option>
                          <option value="Set">Set</option>
                          <option value="Litre">Litre</option>
                        </select>
                      </label>

                      <label className="bom-field">
                        <span>Scrap Allowance (%)</span>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={item.scrapPercentage}
                          disabled={readOnly || locked}
                          onChange={(event) =>
                            updateItem(
                              item.id,
                              'scrapPercentage',
                              Number(event.target.value),
                            )
                          }
                        />
                      </label>

                      <label className="bom-field">
                        <span>Remarks</span>
                        <input
                          value={item.remarks}
                          disabled={readOnly || locked}
                          placeholder="Optional remarks"
                          onChange={(event) =>
                            updateItem(item.id, 'remarks', event.target.value)
                          }
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </section>

              <section className="bom-form-section">
                <div className="bom-section-heading bom-section-heading-between">
                  <div>
                    <GitBranch size={19} />
                    <h3>Manufacturing Routing</h3>
                  </div>
                  {!readOnly && !locked && (
                    <button
                      type="button"
                      className="bom-add-btn"
                      onClick={addOperation}
                    >
                      <Plus size={15} />
                      Add Operation
                    </button>
                  )}
                </div>

                <p className="bom-section-description">
                  Define the operation sequence from initial preparation
                  through machining, inspection and final processing.
                </p>

                {form.routing.map((operation, index) => (
                  <div className="bom-operation-card" key={operation.id}>
                    <div className="bom-operation-header">
                      <div className="bom-operation-number">
                        <span>{operation.sequence}</span>
                      </div>
                      <div>
                        <strong>Operation {index + 1}</strong>
                        <small>Sequence {operation.sequence}</small>
                      </div>

                      {!readOnly && !locked && (
                        <div className="bom-operation-controls">
                          <button
                            type="button"
                            title="Move up"
                            aria-label="Move operation up"
                            disabled={index === 0}
                            onClick={() =>
                              moveOperation(operation.id, -1)
                            }
                          >
                            <ArrowUp size={16} />
                          </button>
                          <button
                            type="button"
                            title="Move down"
                            aria-label="Move operation down"
                            disabled={index === form.routing.length - 1}
                            onClick={() =>
                              moveOperation(operation.id, 1)
                            }
                          >
                            <ArrowDown size={16} />
                          </button>
                          <button
                            type="button"
                            title="Remove operation"
                            aria-label="Remove operation"
                            disabled={form.routing.length === 1}
                            onClick={() => removeOperation(operation.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="bom-form-grid">
                      <label className="bom-field">
                        <span>Operation Name *</span>
                        <input
                          value={operation.operationName}
                          disabled={readOnly || locked}
                          placeholder="Example: CNC Turning"
                          onChange={(event) =>
                            updateOperation(
                              operation.id,
                              'operationName',
                              event.target.value,
                            )
                          }
                        />
                      </label>

                      <label className="bom-field">
                        <span>Work Centre *</span>
                        <input
                          value={operation.workCentre}
                          disabled={readOnly || locked}
                          placeholder="Example: CNC Cell 01"
                          onChange={(event) =>
                            updateOperation(
                              operation.id,
                              'workCentre',
                              event.target.value,
                            )
                          }
                        />
                      </label>

                      <label className="bom-field">
                        <span>Machine</span>
                        <input
                          value={operation.machine}
                          disabled={readOnly || locked}
                          placeholder="Machine identification"
                          onChange={(event) =>
                            updateOperation(
                              operation.id,
                              'machine',
                              event.target.value,
                            )
                          }
                        />
                      </label>

                      <label className="bom-field">
                        <span>Department *</span>
                        <select
                          value={operation.department}
                          disabled={readOnly || locked}
                          onChange={(event) =>
                            updateOperation(
                              operation.id,
                              'department',
                              event.target.value,
                            )
                          }
                        >
                          <option>Machining</option>
                          <option>Turning</option>
                          <option>Milling</option>
                          <option>Grinding</option>
                          <option>Assembly</option>
                          <option>Heat Treatment</option>
                          <option>Surface Treatment</option>
                          <option>Quality Inspection</option>
                          <option>Final Inspection</option>
                        </select>
                      </label>

                      <label className="bom-field">
                        <span>Setup Time (Minutes)</span>
                        <input
                          type="number"
                          min="0"
                          value={operation.setupTime}
                          disabled={readOnly || locked}
                          onChange={(event) =>
                            updateOperation(
                              operation.id,
                              'setupTime',
                              Number(event.target.value),
                            )
                          }
                        />
                      </label>

                      <label className="bom-field">
                        <span>Cycle Time (Minutes / Unit)</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={operation.cycleTime}
                          disabled={readOnly || locked}
                          onChange={(event) =>
                            updateOperation(
                              operation.id,
                              'cycleTime',
                              Number(event.target.value),
                            )
                          }
                        />
                      </label>

                      <label className="bom-field bom-field-wide">
                        <span>Work Instructions</span>
                        <textarea
                          rows={2}
                          value={operation.instructions}
                          disabled={readOnly || locked}
                          placeholder="Enter operation instructions, parameters and special requirements..."
                          onChange={(event) =>
                            updateOperation(
                              operation.id,
                              'instructions',
                              event.target.value,
                            )
                          }
                        />
                      </label>
                    </div>

                    <label className="bom-check-row">
                      <input
                        type="checkbox"
                        checked={operation.inspectionRequired}
                        disabled={readOnly || locked}
                        onChange={(event) =>
                          updateOperation(
                            operation.id,
                            'inspectionRequired',
                            event.target.checked,
                          )
                        }
                      />
                      <span>Inspection required after this operation</span>
                    </label>
                  </div>
                ))}
              </section>

              <section className="bom-summary-section">
                <div className="bom-section-heading">
                  <ClipboardList size={19} />
                  <h3>Routing Summary</h3>
                </div>
                <div className="bom-summary-grid">
                  <div>
                    <span>Material Lines</span>
                    <strong>{totalMaterialLines}</strong>
                  </div>
                  <div>
                    <span>Routing Operations</span>
                    <strong>{totalOperations}</strong>
                  </div>
                  <div>
                    <span>Total Cycle Time / Unit</span>
                    <strong>{totalCycleTime.toFixed(2)} min</strong>
                  </div>
                </div>
              </section>

              <section className="bom-form-section">
                <div className="bom-section-heading">
                  <FileCheck size={19} />
                  <h3>Additional Remarks</h3>
                </div>
                <label className="bom-field">
                  <span>BOM Remarks</span>
                  <textarea
                    rows={3}
                    value={form.remarks}
                    disabled={readOnly || locked}
                    placeholder="Enter manufacturing notes, revision details or special instructions..."
                    onChange={(event) =>
                      updateFormField('remarks', event.target.value)
                    }
                  />
                </label>
              </section>

              {selectedRecord?.approvedAt && (
                <div className="bom-approved-information">
                  <CheckCircle2 size={18} />
                  <div>
                    <strong>Approved BOM</strong>
                    <span>
                      Approved on{' '}
                      {new Date(selectedRecord.approvedAt).toLocaleString(
                        'en-IN',
                      )}
                    </span>
                  </div>
                </div>
              )}

              {locked && (
                <div className="bom-information-banner">
                  <AlertCircle size={20} />
                  <div>
                    <strong>This revision is locked.</strong>
                    <p>
                      Create a new revision to make changes to an approved
                      BOM. Obsolete records are retained for traceability.
                    </p>
                  </div>
                </div>
              )}
            </div>

            
<div className="bom-modal-footer">
  {modalMode === 'view' ? (
    <>
      {selectedRecord?.status === 'Draft' && (
        <button
          type="button"
          className="bom-primary-btn"
          onClick={() =>
            selectedRecord && submitForReview(selectedRecord)
          }
        >
          <FileCheck size={16} />
          Submit for Review
        </button>
      )}

      {selectedRecord?.status === 'Under Review' && (
        <button
          type="button"
          className="bom-primary-btn"
          onClick={() =>
            selectedRecord && approveRecord(selectedRecord)
          }
        >
          <CheckCircle2 size={16} />
          Approve BOM
        </button>
      )}

      {selectedRecord?.status === 'Approved' && (
        <>
          <button
            type="button"
            className="bom-secondary-btn"
            onClick={() =>
              selectedRecord && createNewRevision(selectedRecord)
            }
          >
            <GitBranch size={16} />
            Create New Revision
          </button>

          <button
            type="button"
            className="bom-danger-btn"
            onClick={() =>
              selectedRecord && markObsolete(selectedRecord)
            }
          >
            Mark Obsolete
          </button>
        </>
      )}

      <button
        type="button"
        className="bom-secondary-btn"
        onClick={closeModal}
      >
        Close
      </button>
    </>
  ) : (
    <>
      <button
        type="button"
        className="bom-secondary-btn"
        onClick={closeModal}
      >
        Cancel
      </button>

      {modalMode === 'edit' && selectedRecord && (
        <button
          type="button"
          className="bom-danger-btn"
          onClick={() => deleteRecord(selectedRecord)}
        >
          <Trash2 size={15} />
          Delete
        </button>
      )}

      <button
        type="button"
        className="bom-secondary-btn"
        onClick={() => saveRecord(false)}
      >
        <Save size={16} />
        Save Draft
      </button>

      <button
        type="button"
        className="bom-primary-btn"
        onClick={() => saveRecord(true)}
      >
        <FileCheck size={16} />
        Submit for Review
      </button>
    </>
  )}
</div>

          </div>
        </div>
      )}

      <div className="bom-footer-note">
        <Factory size={16} />
        <span>
          AEROCORE ERP · BOM & Routing Management · Frontend demonstration
        </span>
        <Settings size={15} />
      </div>
    </div>
  )
}
