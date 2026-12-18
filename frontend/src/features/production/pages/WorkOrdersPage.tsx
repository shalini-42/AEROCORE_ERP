
import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ClipboardList,
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Clock3,
  Factory,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import './WorkOrdersPage.css'
import { useDialog } from '../../../components/dialogs/DialogProvider'

type POStatus = 'Draft' | 'Under Review' | 'Accepted' | 'Rejected'

type CustomerPO = {
  id: string
  customer: string
  customerPONumber: string
  quotationId: string
  configurationId: string
  partNumber: string
  componentName: string
  drawingRevision: string
  quantity: number
  unitPrice: number
  totalValue: number
  poDate: string
  deliveryDate: string
  status: POStatus
}

type WorkOrderStatus =
  | 'Draft'
  | 'Engineering Review'
  | 'Material Verification'
  | 'Ready for Release'
  | 'Released'
  | 'On Hold'
  | 'Completed'
  | 'Cancelled'

type WorkOrder = {
  id: string
  customerPOId: string
  customer: string
  customerPONumber: string
  quotationId: string
  configurationId: string
  partNumber: string
  componentName: string
  drawingRevision: string
  orderQuantity: number
  plannedQuantity: number
  priority: 'Low' | 'Normal' | 'High' | 'Critical'
  unit: 'Peenya' | 'Hebbal' | 'Devanahalli'
  plannedStartDate: string
  targetCompletionDate: string
  engineeringVerified: boolean
  bomVerified: boolean
  materialVerified: boolean
  remarks: string
  status: WorkOrderStatus
  createdAt: string
  releasedAt?: string
}

type WOForm = {
  customerPOId: string
  plannedQuantity: string
  priority: WorkOrder['priority']
  unit: WorkOrder['unit']
  plannedStartDate: string
  targetCompletionDate: string
  engineeringVerified: boolean
  bomVerified: boolean
  materialVerified: boolean
  remarks: string
}

const PO_STORAGE_KEY = 'aerocore_customer_purchase_orders'
const WO_STORAGE_KEY = 'aerocore_work_orders'

const emptyForm: WOForm = {
  customerPOId: '',
  plannedQuantity: '',
  priority: 'Normal',
  unit: 'Peenya',
  plannedStartDate: '',
  targetCompletionDate: '',
  engineeringVerified: false,
  bomVerified: false,
  materialVerified: false,
  remarks: '',
}

function readStorage<T,>(key: string): T[] {
  try {
    const stored = localStorage.getItem(key)
    return stored ? JSON.parse(stored) as T[] : []
  } catch {
    return []
  }
}

function saveStorage<T,>(key: string, value: T[]) {
  localStorage.setItem(key, JSON.stringify(value))
}

function formatDate(date: string) {
  if (!date) return '—'
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function statusClass(status: WorkOrderStatus) {
  return status.toLowerCase().replaceAll(' ', '-')
}

export function WorkOrdersPage() {
  const { confirm } = useDialog()
  const [customerPOs] = useState<CustomerPO[]>(() =>
    readStorage<CustomerPO>(PO_STORAGE_KEY),
  )

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(() =>
    readStorage<WorkOrder>(WO_STORAGE_KEY),
  )

  const [form, setForm] = useState<WOForm>(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [error, setError] = useState('')

  const acceptedPOs = useMemo(
    () => customerPOs.filter((po) => po.status === 'Accepted'),
    [customerPOs],
  )

  const selectedPO = acceptedPOs.find(
    (po) => po.id === form.customerPOId,
  )

  const existingPOIds = workOrders
    .filter((wo) => wo.id !== editingId)
    .map((wo) => wo.customerPOId)

  const availablePOs = acceptedPOs.filter(
    (po) =>
      !existingPOIds.includes(po.id) ||
      po.id === form.customerPOId,
  )

  const filteredOrders = workOrders.filter((wo) => {
    const matchesSearch = [
      wo.id,
      wo.customer,
      wo.customerPONumber,
      wo.partNumber,
      wo.unit,
    ].some((value) => value.toLowerCase().includes(search.toLowerCase()))

    const matchesStatus =
      statusFilter === 'All' || wo.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const stats = {
    total: workOrders.length,
    released: workOrders.filter((wo) => wo.status === 'Released').length,
    pending: workOrders.filter(
      (wo) =>
        wo.status === 'Draft' ||
        wo.status === 'Engineering Review' ||
        wo.status === 'Material Verification',
    ).length,
    completed: workOrders.filter((wo) => wo.status === 'Completed').length,
  }

  function updateOrders(updated: WorkOrder[]) {
    setWorkOrders(updated)
    saveStorage(WO_STORAGE_KEY, updated)
  }

  function updateForm<K extends keyof WOForm>(key: K, value: WOForm[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function openNewForm() {
    setEditingId(null)
    setForm({
      ...emptyForm,
      plannedStartDate: new Date().toISOString().slice(0, 10),
    })
    setError('')
    setShowForm(true)
  }

  function openEditForm(wo: WorkOrder) {
    if (wo.status === 'Released' || wo.status === 'Completed') {
      setError('Released or completed work orders cannot be edited.')
      return
    }

    const po = acceptedPOs.find((item) => item.id === wo.customerPOId)
    if (!po) {
      setError('The linked accepted customer PO could not be found.')
      return
    }

    setEditingId(wo.id)
    setForm({
      customerPOId: wo.customerPOId,
      plannedQuantity: String(wo.plannedQuantity),
      priority: wo.priority,
      unit: wo.unit,
      plannedStartDate: wo.plannedStartDate,
      targetCompletionDate: wo.targetCompletionDate,
      engineeringVerified: wo.engineeringVerified,
      bomVerified: wo.bomVerified,
      materialVerified: wo.materialVerified,
      remarks: wo.remarks,
    })
    setError('')
    setShowForm(true)
  }

  function handlePOSourceChange(poId: string) {
    const po = acceptedPOs.find((item) => item.id === poId)

    setForm((current) => ({
      ...current,
      customerPOId: poId,
      plannedQuantity: po ? String(po.quantity) : '',
      engineeringVerified: false,
      bomVerified: false,
      materialVerified: false,
    }))
  }

  function handleSave() {
    setError('')

    if (!selectedPO) {
      setError('Select an accepted customer purchase order.')
      return
    }

    const plannedQuantity = Number(form.plannedQuantity)

    if (
      !Number.isFinite(plannedQuantity) ||
      plannedQuantity <= 0 ||
      plannedQuantity > selectedPO.quantity
    ) {
      setError(
        `Planned quantity must be between 1 and ${selectedPO.quantity}.`,
      )
      return
    }

    if (!form.plannedStartDate || !form.targetCompletionDate) {
      setError('Enter both planned start and target completion dates.')
      return
    }

    if (form.targetCompletionDate < form.plannedStartDate) {
      setError('Target completion date cannot be before the planned start date.')
      return
    }

    const duplicate = workOrders.some(
      (wo) =>
        wo.customerPOId === selectedPO.id &&
        wo.id !== editingId,
    )

    if (duplicate) {
      setError('A work order is already registered for this customer PO.')
      return
    }

    const existing = workOrders.find((wo) => wo.id === editingId)
    const allChecksPassed =
      form.engineeringVerified &&
      form.bomVerified &&
      form.materialVerified

    const status: WorkOrderStatus = allChecksPassed
      ? 'Ready for Release'
      : !form.engineeringVerified
        ? 'Engineering Review'
        : !form.bomVerified
          ? 'Engineering Review'
          : 'Material Verification'

    const order: WorkOrder = {
      id: editingId ??
        `AERO-WO-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
      customerPOId: selectedPO.id,
      customer: selectedPO.customer,
      customerPONumber: selectedPO.customerPONumber,
      quotationId: selectedPO.quotationId,
      configurationId: selectedPO.configurationId,
      partNumber: selectedPO.partNumber,
      componentName: selectedPO.componentName,
      drawingRevision: selectedPO.drawingRevision,
      orderQuantity: selectedPO.quantity,
      plannedQuantity,
      priority: form.priority,
      unit: form.unit,
      plannedStartDate: form.plannedStartDate,
      targetCompletionDate: form.targetCompletionDate,
      engineeringVerified: form.engineeringVerified,
      bomVerified: form.bomVerified,
      materialVerified: form.materialVerified,
      remarks: form.remarks.trim(),
      status,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    }

    const updated = editingId
      ? workOrders.map((wo) => wo.id === editingId ? order : wo)
      : [order, ...workOrders]

    updateOrders(updated)
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  
  async function releaseWorkOrder(wo: WorkOrder) {
    if (
      !wo.engineeringVerified ||
      !wo.bomVerified ||
      !wo.materialVerified
    ) {
      setError('All engineering, BOM and material checks must pass before release.')
      return
    }

    const confirmed = await confirm({
      title: 'Release Work Order?',
      message: `Are you sure you want to release work order ${wo.id}?`,
      confirmText: 'Release Work Order',
      cancelText: 'Cancel',
    })

    if (!confirmed) return

    const updated = workOrders.map((item) =>
      item.id === wo.id
        ? {
            ...item,
            status: 'Released' as WorkOrderStatus,
            releasedAt: new Date().toISOString(),
          }
        : item,
    )

    updateOrders(updated)
    setSelectedWO(null)
    setError('')
  }

  async function deleteWorkOrder(id: string) {
    const wo = workOrders.find((item) => item.id === id)

    if (!wo || wo.status === 'Released' || wo.status === 'Completed') {
      return
    }

    const confirmed = await confirm({
      title: 'Delete Draft Work Order?',
      message: 'Are you sure you want to delete this draft work order?',
      confirmText: 'Delete Work Order',
      cancelText: 'Keep Work Order',
      danger: true,
    })

    if (!confirmed) return

    updateOrders(workOrders.filter((item) => item.id !== id))
  }


  return (
    <div className="work-orders-page">
      <div className="work-orders-heading">
        <div>
          <Link to="/customer-pos" className="work-orders-back">
            <ArrowLeft size={16} />
            Back to Customer Purchase Orders
          </Link>

          <div className="work-orders-title-row">
            <div className="work-orders-title-icon">
              <Factory size={23} />
            </div>
            <div>
              <h1>Work Order Management</h1>
              <p>Create and control manufacturing work orders from accepted customer POs.</p>
            </div>
          </div>
        </div>

        <button className="work-orders-primary-btn" onClick={openNewForm}>
          <Plus size={17} />
          Create Work Order
        </button>
      </div>

      <div className="work-orders-control-banner">
        <ShieldCheck size={21} />
        <div>
          <strong>Work Order Release Control</strong>
          <p>
            Only internally accepted customer POs can be selected. Engineering,
            BOM and material verification must all be completed before release.
          </p>
        </div>
      </div>

      <div className="work-orders-stats">
        <div className="work-orders-stat">
          <span>Total Work Orders</span>
          <strong>{stats.total}</strong>
          <ClipboardList size={20} />
        </div>
        <div className="work-orders-stat">
          <span>Released</span>
          <strong>{stats.released}</strong>
          <CheckCircle2 size={20} />
        </div>
        <div className="work-orders-stat">
          <span>Pending Checks</span>
          <strong>{stats.pending}</strong>
          <Clock3 size={20} />
        </div>
        <div className="work-orders-stat">
          <span>Completed</span>
          <strong>{stats.completed}</strong>
          <Factory size={20} />
        </div>
      </div>

      <section className="work-orders-workspace">
        <div className="work-orders-section-heading">
          <div>
            <h2>Manufacturing Work Orders</h2>
            <p>Monitor work order readiness, assignments and release status.</p>
          </div>
          <span>{filteredOrders.length} RECORDS</span>
        </div>

        <div className="work-orders-toolbar">
          <div className="work-orders-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search work order, customer, part or unit..."
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Engineering Review">Engineering Review</option>
            <option value="Material Verification">Material Verification</option>
            <option value="Ready for Release">Ready for Release</option>
            <option value="Released">Released</option>
            <option value="On Hold">On Hold</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <div className="work-orders-table-wrap">
          <table className="work-orders-table">
            <thead>
              <tr>
                <th>WORK ORDER</th>
                <th>CUSTOMER / PO</th>
                <th>PART NUMBER</th>
                <th>QUANTITY</th>
                <th>UNIT</th>
                <th>TARGET DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((wo) => (
                <tr key={wo.id}>
                  <td>
                    <strong>{wo.id}</strong>
                    <small>{formatDate(wo.plannedStartDate)}</small>
                  </td>
                  <td>
                    <strong>{wo.customer}</strong>
                    <small>{wo.customerPONumber}</small>
                  </td>
                  <td>
                    <strong>{wo.partNumber}</strong>
                    <small>{wo.componentName}</small>
                  </td>
                  <td>
                    <strong>{wo.plannedQuantity.toLocaleString('en-IN')}</strong>
                    <small>PO: {wo.orderQuantity.toLocaleString('en-IN')}</small>
                  </td>
                  <td>{wo.unit}</td>
                  <td>{formatDate(wo.targetCompletionDate)}</td>
                  <td>
                    <span className={`work-orders-status ${statusClass(wo.status)}`}>
                      {wo.status}
                    </span>
                  </td>
                  <td>
                    <div className="work-orders-actions">
                      <button title="View work order" onClick={() => setSelectedWO(wo)}>
                        <Eye size={16} />
                      </button>
                      {wo.status !== 'Released' && wo.status !== 'Completed' && (
                        <>
                          <button title="Edit work order" onClick={() => openEditForm(wo)}>
                            <Pencil size={16} />
                          </button>
                          <button title="Delete work order" onClick={() => deleteWorkOrder(wo.id)}>
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={8}>
                    <div className="work-orders-empty">
                      <Factory size={35} />
                      <strong>No work orders registered</strong>
                      <p>
                        Accept a customer PO first, then create a manufacturing work order.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div className="work-orders-modal-backdrop">
          <div className="work-orders-modal">
            <div className="work-orders-modal-header">
              <div>
                <span>MANUFACTURING PLANNING</span>
                <h2>{editingId ? 'Edit Work Order' : 'Create Work Order'}</h2>
                <p>Start from an internally accepted customer purchase order.</p>
              </div>
              <button onClick={() => setShowForm(false)} aria-label="Close">
                <X size={21} />
              </button>
            </div>

            <div className="work-orders-form-body">
              {error && <div className="work-orders-error">{error}</div>}

              {acceptedPOs.length === 0 && (
                <div className="work-orders-warning">
                  <AlertTriangle size={19} />
                  <span>
                    No accepted customer POs are available. Accept a customer PO
                    before creating a work order.
                  </span>
                </div>
              )}

              <div className="work-orders-form-section">
                <h3>01 · Customer PO Reference</h3>
                <div className="work-orders-form-grid">
                  <label className="work-orders-full-field">
                    Accepted Customer Purchase Order *
                    <select
                      value={form.customerPOId}
                      onChange={(event) => handlePOSourceChange(event.target.value)}
                    >
                      <option value="">Select accepted customer PO</option>
                      {availablePOs.map((po) => (
                        <option key={po.id} value={po.id}>
                          {po.id} — {po.customer} — {po.customerPONumber}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {selectedPO && (
                  <div className="work-orders-reference-card">
                    <strong>{selectedPO.customer}</strong>
                    <span>
                      {selectedPO.partNumber} · {selectedPO.componentName}
                    </span>
                    <span>
                      Customer PO: {selectedPO.customerPONumber} · Drawing Rev: {selectedPO.drawingRevision}
                    </span>
                    <span>
                      Accepted PO quantity: {selectedPO.quantity}
                    </span>
                    <span>
                      Quotation: {selectedPO.quotationId} · Configuration: {selectedPO.configurationId}
                    </span>
                  </div>
                )}
              </div>

              <div className="work-orders-form-section">
                <h3>02 · Production Planning</h3>
                <div className="work-orders-form-grid">
                  <label>
                    Planned Production Quantity *
                    <input
                      type="number"
                      min="1"
                      max={selectedPO?.quantity}
                      value={form.plannedQuantity}
                      onChange={(event) => updateForm('plannedQuantity', event.target.value)}
                    />
                  </label>

                  <label>
                    Production Unit *
                    <select
                      value={form.unit}
                      onChange={(event) => updateForm('unit', event.target.value as WOForm['unit'])}
                    >
                      <option value="Peenya">Peenya</option>
                      <option value="Hebbal">Hebbal</option>
                      <option value="Devanahalli">Devanahalli</option>
                    </select>
                  </label>

                  <label>
                    Priority *
                    <select
                      value={form.priority}
                      onChange={(event) => updateForm('priority', event.target.value as WOForm['priority'])}
                    >
                      <option value="Low">Low</option>
                      <option value="Normal">Normal</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </label>

                  <label>
                    Planned Start Date *
                    <input
                      type="date"
                      value={form.plannedStartDate}
                      onChange={(event) => updateForm('plannedStartDate', event.target.value)}
                    />
                  </label>

                  <label>
                    Target Completion Date *
                    <input
                      type="date"
                      value={form.targetCompletionDate}
                      onChange={(event) => updateForm('targetCompletionDate', event.target.value)}
                    />
                  </label>

                  <label className="work-orders-full-field">
                    Planning Remarks
                    <textarea
                      rows={3}
                      value={form.remarks}
                      onChange={(event) => updateForm('remarks', event.target.value)}
                      placeholder="Enter production planning instructions..."
                    />
                  </label>
                </div>
              </div>

              <div className="work-orders-form-section">
                <h3>03 · Pre-release Verification</h3>
                <p className="work-orders-check-description">
                  Mark a check only after the responsible team has verified the requirement.
                </p>

                <div className="work-orders-check-list">
                  <label>
                    <input
                      type="checkbox"
                      checked={form.engineeringVerified}
                      onChange={(event) => updateForm('engineeringVerified', event.target.checked)}
                    />
                    <span>
                      <strong>Engineering Verification</strong>
                      <small>Approved configuration and current drawing revision verified.</small>
                    </span>
                  </label>

                  <label>
                    <input
                      type="checkbox"
                      checked={form.bomVerified}
                      onChange={(event) => updateForm('bomVerified', event.target.checked)}
                    />
                    <span>
                      <strong>BOM & Routing Verification</strong>
                      <small>Required BOM, manufacturing operations and routing reviewed.</small>
                    </span>
                  </label>

                  <label>
                    <input
                      type="checkbox"
                      checked={form.materialVerified}
                      onChange={(event) => updateForm('materialVerified', event.target.checked)}
                    />
                    <span>
                      <strong>Material Availability Verification</strong>
                      <small>
                        Usable stock and existing reservations checked; shortages identified.
                      </small>
                    </span>
                  </label>
                </div>

                <div className="work-orders-release-note">
                  <ShieldCheck size={17} />
                  <span>
                    All three checks are required before a work order can be released.
                    Material verification here is a recorded sign-off; the actual
                    stock allocation and shortage PR workflow will be handled in the
                    inventory and procurement stages.
                  </span>
                </div>
              </div>
            </div>

            <div className="work-orders-modal-footer">
              <button className="work-orders-secondary-btn" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button className="work-orders-primary-btn" onClick={handleSave}>
                Save Work Order
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedWO && (
        <div className="work-orders-modal-backdrop">
          <div className="work-orders-modal work-orders-detail-modal">
            <div className="work-orders-modal-header">
              <div>
                <span>WORK ORDER DETAILS</span>
                <h2>{selectedWO.id}</h2>
                <p>{selectedWO.customer} · {selectedWO.partNumber}</p>
              </div>
              <button onClick={() => setSelectedWO(null)} aria-label="Close details">
                <X size={21} />
              </button>
            </div>

            <div className="work-orders-detail-grid">
              <div><span>Customer PO</span><strong>{selectedWO.customerPONumber}</strong></div>
              <div><span>Quotation</span><strong>{selectedWO.quotationId}</strong></div>
              <div><span>Configuration</span><strong>{selectedWO.configurationId}</strong></div>
              <div><span>Drawing Revision</span><strong>{selectedWO.drawingRevision}</strong></div>
              <div><span>Order Quantity</span><strong>{selectedWO.orderQuantity}</strong></div>
              <div><span>Planned Quantity</span><strong>{selectedWO.plannedQuantity}</strong></div>
              <div><span>Priority</span><strong>{selectedWO.priority}</strong></div>
              <div><span>Production Unit</span><strong>{selectedWO.unit}</strong></div>
              <div><span>Start Date</span><strong>{formatDate(selectedWO.plannedStartDate)}</strong></div>
              <div><span>Target Date</span><strong>{formatDate(selectedWO.targetCompletionDate)}</strong></div>
              <div><span>Engineering Check</span><strong>{selectedWO.engineeringVerified ? 'Verified' : 'Pending'}</strong></div>
              <div><span>BOM Check</span><strong>{selectedWO.bomVerified ? 'Verified' : 'Pending'}</strong></div>
              <div><span>Material Check</span><strong>{selectedWO.materialVerified ? 'Verified' : 'Pending'}</strong></div>
              <div><span>Remarks</span><strong>{selectedWO.remarks || '—'}</strong></div>
            </div>

            <div className="work-orders-detail-footer">
              <span className={`work-orders-status ${statusClass(selectedWO.status)}`}>
                {selectedWO.status}
              </span>

              {selectedWO.status === 'Ready for Release' && (
                <button
                  className="work-orders-release-btn"
                  onClick={() => releaseWorkOrder(selectedWO)}
                >
                  <CheckCircle2 size={16} />
                  Release Work Order
                </button>
              )}

              {selectedWO.status === 'Released' && (
                <span className="work-orders-released-note">
                  <ShieldCheck size={16} />
                  Released {selectedWO.releasedAt ? formatDate(selectedWO.releasedAt.slice(0, 10)) : ''}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {error && !showForm && !selectedWO && (
        <div className="work-orders-toast-error">
          {error}
          <button onClick={() => setError('')} aria-label="Dismiss error">
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  )
}
