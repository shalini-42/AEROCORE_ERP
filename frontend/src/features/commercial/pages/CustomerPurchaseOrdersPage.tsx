
import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ClipboardList,
  FileText,
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Clock3,
  XCircle,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import './CustomerPurchaseOrdersPage.css'
import { useDialog } from '../../../components/dialogs/DialogProvider'

type POStatus = 'Draft' | 'Under Review' | 'Accepted' | 'Rejected'

type Quotation = {
  id: string
  enquiryId: string
  customer: string
  partNumber: string
  componentName: string
  quantity: number
  unitPrice: number
  grandTotal: number
  status: string
}

type Configuration = {
  id: string
  enquiryId: string
  quotationId: string
  customer: string
  partNumber: string
  componentName: string
  drawingNumber: string
  drawingRevision: string
  configurationRevision: string
  status: string
}

type PurchaseOrder = {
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
  paymentTerms: string
  deliveryTerms: string
  documentName: string
  internalRemarks: string
  status: POStatus
  createdAt: string
}

type POForm = {
  customerPONumber: string
  quotationId: string
  configurationId: string
  poDate: string
  deliveryDate: string
  quantity: string
  unitPrice: string
  drawingRevision: string
  paymentTerms: string
  deliveryTerms: string
  documentName: string
  internalRemarks: string
}

const PO_STORAGE_KEY = 'aerocore_customer_purchase_orders'
const QUOTATION_STORAGE_KEY = 'aerocore_quotations'
const CONFIGURATION_STORAGE_KEY = 'aerocore_configurations'

const emptyForm: POForm = {
  customerPONumber: '',
  quotationId: '',
  configurationId: '',
  poDate: new Date().toISOString().slice(0, 10),
  deliveryDate: '',
  quantity: '',
  unitPrice: '',
  drawingRevision: '',
  paymentTerms: '',
  deliveryTerms: '',
  documentName: '',
  internalRemarks: '',
}

function readStorage<T,>(key: string): T[] {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T[] : []
  } catch {
    return []
  }
}

function saveStorage<T,>(key: string, value: T[]) {
  localStorage.setItem(key, JSON.stringify(value))
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value || 0)
}

function statusClass(status: POStatus) {
  return status.toLowerCase().replaceAll(' ', '-')
}

export function CustomerPurchaseOrdersPage() {
  const [quotations] = useState<Quotation[]>(() =>
    readStorage<Quotation>(QUOTATION_STORAGE_KEY),
  )
  const [configurations] = useState<Configuration[]>(() =>
    readStorage<Configuration>(CONFIGURATION_STORAGE_KEY),
  )
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() =>
    readStorage<PurchaseOrder>(PO_STORAGE_KEY),
  )

  const { confirm } = useDialog()

  const [form, setForm] = useState<POForm>(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [error, setError] = useState('')

  const approvedQuotations = useMemo(
    () => quotations.filter(
      (quotation) => quotation.status.toLowerCase() === 'accepted',
    ),
    [quotations],
  )

  const approvedConfigurations = useMemo(
    () => configurations.filter(
      (configuration) => configuration.status.toLowerCase() === 'approved',
    ),
    [configurations],
  )

  const selectedQuotation = approvedQuotations.find(
    (quotation) => quotation.id === form.quotationId,
  )

  const eligibleConfigurations = approvedConfigurations.filter(
    (configuration) =>
      configuration.quotationId === form.quotationId ||
      (!configuration.quotationId &&
        configuration.enquiryId === selectedQuotation?.enquiryId),
  )

  const selectedConfiguration = eligibleConfigurations.find(
    (configuration) => configuration.id === form.configurationId,
  )

  const filteredOrders = purchaseOrders.filter((order) => {
    const matchesSearch = [
      order.id,
      order.customer,
      order.customerPONumber,
      order.partNumber,
    ].some((value) => value.toLowerCase().includes(search.toLowerCase()))

    const matchesStatus =
      statusFilter === 'All' || order.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const stats = {
    total: purchaseOrders.length,
    review: purchaseOrders.filter((order) => order.status === 'Under Review').length,
    accepted: purchaseOrders.filter((order) => order.status === 'Accepted').length,
    rejected: purchaseOrders.filter((order) => order.status === 'Rejected').length,
  }

  function updateOrders(updated: PurchaseOrder[]) {
    setPurchaseOrders(updated)
    saveStorage(PO_STORAGE_KEY, updated)
  }

  function updateForm<K extends keyof POForm>(key: K, value: POForm[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function openNewForm() {
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setShowForm(true)
  }

  function openEditForm(order: PurchaseOrder) {
    if (order.status === 'Accepted') {
      setError('Accepted purchase orders cannot be edited. Create a revision workflow instead.')
      return
    }

    setEditingId(order.id)
    setForm({
      customerPONumber: order.customerPONumber,
      quotationId: order.quotationId,
      configurationId: order.configurationId,
      poDate: order.poDate,
      deliveryDate: order.deliveryDate,
      quantity: String(order.quantity),
      unitPrice: String(order.unitPrice),
      drawingRevision: order.drawingRevision,
      paymentTerms: order.paymentTerms,
      deliveryTerms: order.deliveryTerms,
      documentName: order.documentName,
      internalRemarks: order.internalRemarks,
    })
    setError('')
    setShowForm(true)
  }

  function handleQuotationChange(quotationId: string) {
    const quotation = approvedQuotations.find((item) => item.id === quotationId)

    setForm((current) => ({
      ...current,
      quotationId,
      configurationId: '',
      quantity: quotation ? String(quotation.quantity) : '',
      unitPrice: quotation ? String(quotation.unitPrice) : '',
      drawingRevision: '',
    }))
  }

  function handleConfigurationChange(configurationId: string) {
    const configuration = approvedConfigurations.find(
      (item) => item.id === configurationId,
    )

    setForm((current) => ({
      ...current,
      configurationId,
      drawingRevision: configuration?.drawingRevision ?? '',
    }))
  }

  function handleSave(submitForReview: boolean) {
    setError('')

    const quantity = Number(form.quantity)
    const unitPrice = Number(form.unitPrice)

    if (!form.customerPONumber.trim()) {
      setError('Enter the customer PO number.')
      return
    }

    if (!selectedQuotation) {
      setError('Select an accepted quotation.')
      return
    }

    if (!selectedConfiguration) {
      setError('Select an approved configuration linked to this quotation.')
      return
    }

    if (!form.poDate || !form.deliveryDate) {
      setError('Enter the PO date and required delivery date.')
      return
    }

    if (quantity <= 0 || !Number.isFinite(quantity)) {
      setError('Enter a valid PO quantity.')
      return
    }

    if (quantity > selectedQuotation.quantity) {
      setError(
        `PO quantity cannot exceed the accepted quotation quantity (${selectedQuotation.quantity}).`,
      )
      return
    }

    if (unitPrice <= 0 || !Number.isFinite(unitPrice)) {
      setError('Enter a valid unit price.')
      return
    }

    if (unitPrice !== selectedQuotation.unitPrice) {
      setError(
        'The PO unit price must match the accepted quotation. Any commercial change requires a revised quotation.',
      )
      return
    }

    if (
      selectedConfiguration.drawingRevision &&
      form.drawingRevision.trim() !== selectedConfiguration.drawingRevision
    ) {
      setError('The drawing revision must match the approved configuration.')
      return
    }

    if (!form.documentName.trim()) {
      setError('Enter the customer PO document filename.')
      return
    }

    const duplicate = purchaseOrders.some(
      (order) =>
        order.customerPONumber.toLowerCase() ===
          form.customerPONumber.trim().toLowerCase() &&
        order.id !== editingId,
    )

    if (duplicate) {
      setError('This customer PO number is already registered.')
      return
    }

    const now = new Date().toISOString()
    const existing = purchaseOrders.find((order) => order.id === editingId)

    const order: PurchaseOrder = {
      id: editingId ?? `AERO-PO-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
      customer: selectedQuotation.customer,
      customerPONumber: form.customerPONumber.trim(),
      quotationId: selectedQuotation.id,
      configurationId: selectedConfiguration.id,
      partNumber: selectedQuotation.partNumber,
      componentName: selectedQuotation.componentName,
      drawingRevision: form.drawingRevision.trim(),
      quantity,
      unitPrice,
      totalValue: quantity * unitPrice,
      poDate: form.poDate,
      deliveryDate: form.deliveryDate,
      paymentTerms: form.paymentTerms.trim(),
      deliveryTerms: form.deliveryTerms.trim(),
      documentName: form.documentName.trim(),
      internalRemarks: form.internalRemarks.trim(),
      status: submitForReview ? 'Under Review' : 'Draft',
      createdAt: existing?.createdAt ?? now,
    }

    const updated = editingId
      ? purchaseOrders.map((item) => item.id === editingId ? order : item)
      : [order, ...purchaseOrders]

    updateOrders(updated)
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  function updateStatus(id: string, status: POStatus) {
    const updated = purchaseOrders.map((order) =>
      order.id === id ? { ...order, status } : order,
    )
    updateOrders(updated)
    setSelectedPO(null)
  }

  async function deleteOrder(id: string) {
  const order = purchaseOrders.find((item) => item.id === id)
  if (!order || order.status === 'Accepted') return

  const confirmed = await confirm({
    title: 'Delete Purchase Order?',
    message: 'Are you sure you want to delete this purchase order record? This action cannot be undone.',
    confirmText: 'Delete Record',
    cancelText: 'Keep Record',
    danger: true,
  })

  if (!confirmed) return

  updateOrders(purchaseOrders.filter((item) => item.id !== id))
}

  return (
    <div className="customer-pos-page">
      <div className="customer-pos-heading">
        <div>
          <Link to="/quotations" className="customer-pos-back">
            <ArrowLeft size={16} />
            Back to Quotations
          </Link>
          <div className="customer-pos-title-row">
            <div className="customer-pos-title-icon">
              <ClipboardList size={23} />
            </div>
            <div>
              <h1>Customer Purchase Orders</h1>
              <p>Register, validate and review customer purchase orders.</p>
            </div>
          </div>
        </div>
        <button className="customer-pos-primary-btn" onClick={openNewForm}>
          <Plus size={17} />
          Register Customer PO
        </button>
      </div>

      <div className="customer-pos-info-banner">
        <ShieldCheck size={21} />
        <div>
          <strong>Commercial verification control</strong>
          <p>
            A purchase order can proceed to Work Order creation only after
            internal acceptance and verification against its accepted quotation
            and approved configuration.
          </p>
        </div>
      </div>

      <div className="customer-pos-stats">
        <div className="customer-pos-stat">
          <span>Total POs</span>
          <strong>{stats.total}</strong>
          <ClipboardList size={20} />
        </div>
        <div className="customer-pos-stat">
          <span>Under Review</span>
          <strong>{stats.review}</strong>
          <Clock3 size={20} />
        </div>
        <div className="customer-pos-stat">
          <span>Accepted</span>
          <strong>{stats.accepted}</strong>
          <CheckCircle2 size={20} />
        </div>
        <div className="customer-pos-stat">
          <span>Rejected</span>
          <strong>{stats.rejected}</strong>
          <XCircle size={20} />
        </div>
      </div>

      <section className="customer-pos-workspace">
        <div className="customer-pos-section-heading">
          <div>
            <h2>Registered Purchase Orders</h2>
            <p>Track customer PO registration and internal verification.</p>
          </div>
          <span>{filteredOrders.length} RECORDS</span>
        </div>

        <div className="customer-pos-toolbar">
          <div className="customer-pos-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search PO number, customer or part..."
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Under Review">Under Review</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <div className="customer-pos-table-wrap">
          <table className="customer-pos-table">
            <thead>
              <tr>
                <th>INTERNAL PO ID</th>
                <th>CUSTOMER / PO NUMBER</th>
                <th>PART NUMBER</th>
                <th>QUANTITY</th>
                <th>PO VALUE</th>
                <th>DELIVERY DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <strong>{order.id}</strong>
                    <small>{order.poDate}</small>
                  </td>
                  <td>
                    <strong>{order.customer}</strong>
                    <small>{order.customerPONumber}</small>
                  </td>
                  <td>
                    <strong>{order.partNumber}</strong>
                    <small>{order.componentName}</small>
                  </td>
                  <td>{order.quantity.toLocaleString('en-IN')}</td>
                  <td className="customer-pos-value">{formatCurrency(order.totalValue)}</td>
                  <td>{order.deliveryDate}</td>
                  <td>
                    <span className={`customer-pos-status ${statusClass(order.status)}`}>
                      {order.status}
                    </span>
                  </td>
                  <td>
                    <div className="customer-pos-actions">
                      <button title="View PO" onClick={() => setSelectedPO(order)}>
                        <Eye size={16} />
                      </button>
                      {order.status !== 'Accepted' && (
                        <>
                          <button title="Edit PO" onClick={() => openEditForm(order)}>
                            <Pencil size={16} />
                          </button>
                          <button title="Delete PO" onClick={() => deleteOrder(order.id)}>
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
                    <div className="customer-pos-empty">
                      <FileText size={34} />
                      <strong>No purchase orders found</strong>
                      <p>
                        Register a PO after accepting a quotation and approving
                        its configuration.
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
        <div className="customer-pos-modal-backdrop">
          <div className="customer-pos-modal">
            <div className="customer-pos-modal-header">
              <div>
                <span>COMMERCIAL MANAGEMENT</span>
                <h2>{editingId ? 'Edit Customer PO' : 'Register Customer PO'}</h2>
                <p>Link the customer PO to approved commercial records.</p>
              </div>
              <button onClick={() => setShowForm(false)} aria-label="Close form">
                <X size={21} />
              </button>
            </div>

            <div className="customer-pos-form-body">
              {error && <div className="customer-pos-error">{error}</div>}

              <div className="customer-pos-form-section">
                <h3>01 · Commercial References</h3>
                <div className="customer-pos-form-grid">
                  <label>
                    Accepted Quotation *
                    <select
                      value={form.quotationId}
                      onChange={(event) => handleQuotationChange(event.target.value)}
                    >
                      <option value="">Select accepted quotation</option>
                      {approvedQuotations.map((quotation) => (
                        <option key={quotation.id} value={quotation.id}>
                          {quotation.id} — {quotation.customer} — {quotation.partNumber}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Approved Configuration *
                    <select
                      value={form.configurationId}
                      onChange={(event) => handleConfigurationChange(event.target.value)}
                      disabled={!form.quotationId}
                    >
                      <option value="">Select approved configuration</option>
                      {eligibleConfigurations.map((configuration) => (
                        <option key={configuration.id} value={configuration.id}>
                          {configuration.id} — Rev {configuration.configurationRevision}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Customer PO Number *
                    <input
                      value={form.customerPONumber}
                      onChange={(event) => updateForm('customerPONumber', event.target.value)}
                      placeholder="Enter customer's PO reference"
                    />
                  </label>

                  <label>
                    PO Date *
                    <input
                      type="date"
                      value={form.poDate}
                      onChange={(event) => updateForm('poDate', event.target.value)}
                    />
                  </label>
                </div>

                {selectedQuotation && (
                  <div className="customer-pos-reference-card">
                    <strong>{selectedQuotation.customer}</strong>
                    <span>{selectedQuotation.partNumber} · {selectedQuotation.componentName}</span>
                    <span>
                      Quoted quantity: {selectedQuotation.quantity} · Unit price: {formatCurrency(selectedQuotation.unitPrice)}
                    </span>
                  </div>
                )}
              </div>

              <div className="customer-pos-form-section">
                <h3>02 · PO Line Item Verification</h3>
                <div className="customer-pos-form-grid">
                  <label>
                    PO Quantity *
                    <input
                      type="number"
                      min="1"
                      value={form.quantity}
                      onChange={(event) => updateForm('quantity', event.target.value)}
                    />
                  </label>
                  <label>
                    Unit Price (INR) *
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.unitPrice}
                      onChange={(event) => updateForm('unitPrice', event.target.value)}
                    />
                  </label>
                  <label>
                    Drawing Revision *
                    <input
                      value={form.drawingRevision}
                      onChange={(event) => updateForm('drawingRevision', event.target.value)}
                      placeholder="Approved drawing revision"
                    />
                  </label>
                  <label>
                    Required Delivery Date *
                    <input
                      type="date"
                      value={form.deliveryDate}
                      onChange={(event) => updateForm('deliveryDate', event.target.value)}
                    />
                  </label>
                </div>
              </div>

              <div className="customer-pos-form-section">
                <h3>03 · Commercial Terms & Documents</h3>
                <div className="customer-pos-form-grid">
                  <label>
                    Payment Terms
                    <input
                      value={form.paymentTerms}
                      onChange={(event) => updateForm('paymentTerms', event.target.value)}
                      placeholder="e.g. Net 30 days"
                    />
                  </label>
                  <label>
                    Delivery Terms
                    <input
                      value={form.deliveryTerms}
                      onChange={(event) => updateForm('deliveryTerms', event.target.value)}
                      placeholder="Enter delivery terms"
                    />
                  </label>
                  <label className="customer-pos-full-field">
                    Customer PO Document Filename *
                    <input
                      value={form.documentName}
                      onChange={(event) => updateForm('documentName', event.target.value)}
                      placeholder="e.g. Customer_PO_2026.pdf"
                    />
                    <small>Demo only: records the filename, not the actual document.</small>
                  </label>
                  <label className="customer-pos-full-field">
                    Internal Verification Remarks
                    <textarea
                      rows={3}
                      value={form.internalRemarks}
                      onChange={(event) => updateForm('internalRemarks', event.target.value)}
                      placeholder="Record commercial verification observations..."
                    />
                  </label>
                </div>
              </div>

              <div className="customer-pos-total-preview">
                <span>Calculated PO Line Value</span>
                <strong>{formatCurrency(Number(form.quantity || 0) * Number(form.unitPrice || 0))}</strong>
                <small>Quantity × unit price. Taxes and additional charges are not included.</small>
              </div>
            </div>

            <div className="customer-pos-modal-footer">
              <button className="customer-pos-secondary-btn" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button className="customer-pos-secondary-btn" onClick={() => handleSave(false)}>
                Save Draft
              </button>
              <button className="customer-pos-primary-btn" onClick={() => handleSave(true)}>
                Submit for Review
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedPO && (
        <div className="customer-pos-modal-backdrop">
          <div className="customer-pos-modal customer-pos-detail-modal">
            <div className="customer-pos-modal-header">
              <div>
                <span>PURCHASE ORDER DETAILS</span>
                <h2>{selectedPO.id}</h2>
                <p>{selectedPO.customer} · {selectedPO.customerPONumber}</p>
              </div>
              <button onClick={() => setSelectedPO(null)} aria-label="Close details">
                <X size={21} />
              </button>
            </div>

            <div className="customer-pos-detail-grid">
              <div><span>Part Number</span><strong>{selectedPO.partNumber}</strong></div>
              <div><span>Component</span><strong>{selectedPO.componentName}</strong></div>
              <div><span>Quotation</span><strong>{selectedPO.quotationId}</strong></div>
              <div><span>Configuration</span><strong>{selectedPO.configurationId}</strong></div>
              <div><span>Quantity</span><strong>{selectedPO.quantity}</strong></div>
              <div><span>Unit Price</span><strong>{formatCurrency(selectedPO.unitPrice)}</strong></div>
              <div><span>Total Value</span><strong>{formatCurrency(selectedPO.totalValue)}</strong></div>
              <div><span>Drawing Revision</span><strong>{selectedPO.drawingRevision}</strong></div>
              <div><span>PO Date</span><strong>{selectedPO.poDate}</strong></div>
              <div><span>Delivery Date</span><strong>{selectedPO.deliveryDate}</strong></div>
              <div><span>Payment Terms</span><strong>{selectedPO.paymentTerms || '—'}</strong></div>
              <div><span>Delivery Terms</span><strong>{selectedPO.deliveryTerms || '—'}</strong></div>
              <div className="customer-pos-detail-wide"><span>PO Document</span><strong>{selectedPO.documentName}</strong></div>
              <div className="customer-pos-detail-wide"><span>Internal Remarks</span><strong>{selectedPO.internalRemarks || '—'}</strong></div>
            </div>

            <div className="customer-pos-detail-footer">
              <span className={`customer-pos-status ${statusClass(selectedPO.status)}`}>
                {selectedPO.status}
              </span>
              {selectedPO.status === 'Under Review' && (
                <div>
                  <button
                    className="customer-pos-reject-btn"
                    onClick={() => updateStatus(selectedPO.id, 'Rejected')}
                  >
                    Reject PO
                  </button>
                  <button
                    className="customer-pos-accept-btn"
                    onClick={() => updateStatus(selectedPO.id, 'Accepted')}
                  >
                    <CheckCircle2 size={16} />
                    Accept PO
                  </button>
                </div>
              )}
              {selectedPO.status === 'Accepted' && (
                <span className="customer-pos-workorder-note">
                  <ShieldCheck size={16} />
                  Eligible for Work Order creation
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
