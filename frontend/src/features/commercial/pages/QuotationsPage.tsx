
import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  FileText,
  Plus,
  Search,
  X,
  Eye,
  Trash2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import './QuotationsPage.css'
import { useDialog } from '../../../components/dialogs/DialogProvider'

type Enquiry = {
  id: string
  customer?: string
  partNumber?: string
  componentName?: string
  quantity?: number
  material?: string
  description?: string
  deliveryDate?: string
  reviewStatus?: string
}

type QuotationStatus =
  | 'Draft'
  | 'Submitted'
  | 'Accepted'
  | 'Rejected'
  | 'Expired'

type Quotation = {
  id: string
  enquiryId: string
  customer: string
  partNumber: string
  componentName: string
  quantity: number
  unitPrice: number
  toolingCharges: number
  otherCharges: number
  gstRate: number
  subtotal: number
  gstAmount: number
  grandTotal: number
  validityDate: string
  deliveryLeadTime: string
  paymentTerms: string
  remarks: string
  status: QuotationStatus
  createdAt: string
}

const ENQUIRY_KEY = 'aerocore_customer_enquiries'
const QUOTATION_KEY = 'aerocore_quotations'

function readStorage<T,>(key: string): T[] {
  try {
    const value = localStorage.getItem(key)
    return value ? (JSON.parse(value) as T[]) : []
  } catch {
    return []
  }
}

function currency(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value)
}

export function QuotationsPage() {
  const [enquiries] = useState<Enquiry[]>(() =>
    readStorage<Enquiry>(ENQUIRY_KEY),
  )
  const [quotations, setQuotations] = useState<Quotation[]>(() =>
    readStorage<Quotation>(QUOTATION_KEY),
  )
  const { confirm } = useDialog()
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null)
  const [message, setMessage] = useState('')
  const [viewQuotation, setViewQuotation] = useState<Quotation | null>(null)

  const [unitPrice, setUnitPrice] = useState('0')
  const [toolingCharges, setToolingCharges] = useState('0')
  const [otherCharges, setOtherCharges] = useState('0')
  const [gstRate, setGstRate] = useState('18')
  const [validityDate, setValidityDate] = useState('')
  const [deliveryLeadTime, setDeliveryLeadTime] = useState('')
  const [paymentTerms, setPaymentTerms] = useState('30 days from invoice')
  const [remarks, setRemarks] = useState('')

  const feasibleEnquiries = useMemo(
    () =>
      enquiries.filter(
        (item) => item.reviewStatus?.toLowerCase() === 'feasible',
      ),
    [enquiries],
  )

  const filteredQuotations = useMemo(() => {
    const term = search.toLowerCase()
    return quotations.filter(
      (item) =>
        item.id.toLowerCase().includes(term) ||
        item.customer.toLowerCase().includes(term) ||
        item.partNumber.toLowerCase().includes(term),
    )
  }, [quotations, search])

  const quantity = Number(selectedEnquiry?.quantity || 0)
  const price = Math.max(0, Number(unitPrice) || 0)
  const tooling = Math.max(0, Number(toolingCharges) || 0)
  const other = Math.max(0, Number(otherCharges) || 0)
  const gst = Math.max(0, Number(gstRate) || 0)
  const subtotal = quantity * price + tooling + other
  const gstAmount = subtotal * (gst / 100)
  const grandTotal = subtotal + gstAmount

  function openQuotationForm(enquiry: Enquiry) {
    setSelectedEnquiry(enquiry)
    setUnitPrice('0')
    setToolingCharges('0')
    setOtherCharges('0')
    setGstRate('18')
    setValidityDate('')
    setDeliveryLeadTime('')
    setPaymentTerms('30 days from invoice')
    setRemarks('')
    setShowForm(true)
    setMessage('')
  }

  function saveQuotation(status: QuotationStatus) {
    if (!selectedEnquiry) return

    if (price <= 0 || quantity <= 0) {
      setMessage('Enter a valid unit price and enquiry quantity.')
      return
    }

    if (!validityDate || !deliveryLeadTime.trim()) {
      setMessage('Enter quotation validity and delivery lead time.')
      return
    }

    const quotation: Quotation = {
      id: `AERO-QUO-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
      enquiryId: selectedEnquiry.id,
      customer: selectedEnquiry.customer || 'Customer not specified',
      partNumber: selectedEnquiry.partNumber || 'Not specified',
      componentName: selectedEnquiry.componentName || 'Not specified',
      quantity,
      unitPrice: price,
      toolingCharges: tooling,
      otherCharges: other,
      gstRate: gst,
      subtotal,
      gstAmount,
      grandTotal,
      validityDate,
      deliveryLeadTime,
      paymentTerms,
      remarks,
      status,
      createdAt: new Date().toISOString(),
    }

    const updated = [quotation, ...quotations]
    localStorage.setItem(QUOTATION_KEY, JSON.stringify(updated))
    setQuotations(updated)
    setShowForm(false)
    setSelectedEnquiry(null)
    setMessage(`Quotation ${quotation.id} saved successfully.`)
  }

  function updateStatus(id: string, status: QuotationStatus) {
    const updated = quotations.map((item) =>
      item.id === id ? { ...item, status } : item,
    )
    localStorage.setItem(QUOTATION_KEY, JSON.stringify(updated))
    setQuotations(updated)
    setViewQuotation(null)
  }

  async function deleteQuotation(id: string) {
  const confirmed = await confirm({
    title: 'Delete Quotation?',
    message: 'Are you sure you want to delete this quotation? This action cannot be undone.',
    confirmText: 'Delete Quotation',
    cancelText: 'Keep Quotation',
    danger: true,
  })

  if (!confirmed) return

  const updated = quotations.filter((item) => item.id !== id)
  localStorage.setItem(QUOTATION_KEY, JSON.stringify(updated))
  setQuotations(updated)
  setViewQuotation(null)
}

  const totalValue = quotations.reduce(
    (sum, item) => sum + item.grandTotal,
    0,
  )

  return (
    <main className="quotations-page">
      <header className="quotation-page-header">
        <div>
          <Link to="/engineering" className="quotation-back-link">
            <ArrowLeft size={16} /> Engineering
          </Link>
          <span className="quotation-eyebrow">COMMERCIAL MANAGEMENT</span>
          <h1>Quotation &amp; Proposal</h1>
          <p>
            Prepare customer quotations from engineering-approved enquiries
            and monitor commercial decisions.
          </p>
        </div>
        <button
          className="quotation-primary-button"
          onClick={() => setShowForm(true)}
          type="button"
        >
          <Plus size={17} /> New Quotation
        </button>
      </header>

      {message && (
        <div className="quotation-feedback">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      <section className="quotation-summary-grid">
        <article className="quotation-summary-card">
          <span>Feasible Enquiries</span>
          <strong>{feasibleEnquiries.length}</strong>
          <small>Available for quotation</small>
        </article>
        <article className="quotation-summary-card">
          <span>Total Quotations</span>
          <strong>{quotations.length}</strong>
          <small>Registered proposals</small>
        </article>
        <article className="quotation-summary-card">
          <span>Accepted</span>
          <strong>
            {quotations.filter((item) => item.status === 'Accepted').length}
          </strong>
          <small>Customer-approved quotations</small>
        </article>
        <article className="quotation-summary-card">
          <span>Quotation Value</span>
          <strong>{currency(totalValue)}</strong>
          <small>Total registered value including GST</small>
        </article>
      </section>

      <section className="quotation-enquiry-panel">
        <div className="quotation-section-heading">
          <div>
            <h2>Enquiries Ready for Quotation</h2>
            <p>Only engineering-feasible enquiries are listed here.</p>
          </div>
          <span className="quotation-count">{feasibleEnquiries.length} READY</span>
        </div>

        {feasibleEnquiries.length === 0 ? (
          <div className="quotation-empty-state">
            <FileText size={30} />
            <strong>No feasible enquiries available</strong>
            <p>
              Complete the engineering technical review and mark an enquiry
              as Feasible before preparing its quotation.
            </p>
            <Link to="/engineering/technical-review">
              Go to Technical Review
            </Link>
          </div>
        ) : (
          <div className="quotation-enquiry-list">
            {feasibleEnquiries.map((enquiry) => (
              <article className="quotation-enquiry-card" key={enquiry.id}>
                <div className="quotation-enquiry-main">
                  <span className="quotation-reference">{enquiry.id}</span>
                  <h3>{enquiry.componentName || 'Unnamed component'}</h3>
                  <p>
                    {enquiry.customer || 'Customer not specified'} ·{' '}
                    {enquiry.partNumber || 'No part number'}
                  </p>
                  <small>
                    Quantity: {enquiry.quantity || 0} · Material:{' '}
                    {enquiry.material || 'Not specified'}
                  </small>
                </div>
                <button
                  className="quotation-secondary-button"
                  type="button"
                  onClick={() => openQuotationForm(enquiry)}
                >
                  <Plus size={15} /> Prepare Quotation
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="quotation-records-panel">
        <div className="quotation-section-heading">
          <div>
            <h2>Quotation Register</h2>
            <p>Track submitted proposals and customer decisions.</p>
          </div>
          <label className="quotation-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search quotation, customer or part..."
            />
          </label>
        </div>

        <div className="quotation-table-wrap">
          <table className="quotation-table">
            <thead>
              <tr>
                <th>Quotation ID</th>
                <th>Customer</th>
                <th>Part Number</th>
                <th>Grand Total</th>
                <th>Validity</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredQuotations.map((item) => (
                <tr key={item.id}>
                  <td className="quotation-id-cell">{item.id}</td>
                  <td>{item.customer}</td>
                  <td>{item.partNumber}</td>
                  <td>{currency(item.grandTotal)}</td>
                  <td>{item.validityDate}</td>
                  <td>
                    <span className={`quotation-status status-${item.status.toLowerCase()}`}>
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="quotation-icon-button"
                      type="button"
                      onClick={() => setViewQuotation(item)}
                      aria-label="View quotation"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      className="quotation-icon-button danger"
                      type="button"
                      onClick={() => deleteQuotation(item.id)}
                      aria-label="Delete quotation"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredQuotations.length === 0 && (
                <tr>
                  <td colSpan={7} className="quotation-no-records">
                    No quotations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && selectedEnquiry && (
        <div className="quotation-modal-backdrop">
          <section className="quotation-modal" role="dialog" aria-modal="true">
            <div className="quotation-modal-header">
              <div>
                <span className="quotation-eyebrow">NEW COMMERCIAL PROPOSAL</span>
                <h2>Prepare Quotation</h2>
                <p>{selectedEnquiry.customer} · {selectedEnquiry.id}</p>
              </div>
              <button type="button" onClick={() => setShowForm(false)} aria-label="Close">
                <X />
              </button>
            </div>

            <div className="quotation-form-grid">
              <label>
                Customer
                <input value={selectedEnquiry.customer || ''} readOnly />
              </label>
              <label>
                Part Number
                <input value={selectedEnquiry.partNumber || ''} readOnly />
              </label>
              <label>
                Component
                <input value={selectedEnquiry.componentName || ''} readOnly />
              </label>
              <label>
                Quantity
                <input value={quantity} readOnly />
              </label>
              <label>
                Unit Price (₹) *
                <input type="number" min="0" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} />
              </label>
              <label>
                Tooling Charges (₹)
                <input type="number" min="0" value={toolingCharges} onChange={(e) => setToolingCharges(e.target.value)} />
              </label>
              <label>
                Other Charges (₹)
                <input type="number" min="0" value={otherCharges} onChange={(e) => setOtherCharges(e.target.value)} />
              </label>
              <label>
                GST Rate (%)
                <select value={gstRate} onChange={(e) => setGstRate(e.target.value)}>
                  <option value="0">0%</option>
                  <option value="5">5%</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                  <option value="28">28%</option>
                </select>
              </label>
              <label>
                Quotation Valid Until *
                <input type="date" value={validityDate} onChange={(e) => setValidityDate(e.target.value)} min={new Date().toISOString().slice(0, 10)} />
              </label>
              <label>
                Delivery Lead Time *
                <input value={deliveryLeadTime} onChange={(e) => setDeliveryLeadTime(e.target.value)} placeholder="e.g. 8–10 weeks from PO" />
              </label>
              <label className="quotation-full-width">
                Payment Terms
                <input value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} />
              </label>
              <label className="quotation-full-width">
                Commercial Remarks
                <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} placeholder="Add exclusions, assumptions or special terms..." />
              </label>
            </div>

            <div className="quotation-calculation">
              <div><span>Quantity × Unit Price</span><strong>{currency(quantity * price)}</strong></div>
              <div><span>Tooling &amp; Other Charges</span><strong>{currency(tooling + other)}</strong></div>
              <div><span>Subtotal</span><strong>{currency(subtotal)}</strong></div>
              <div><span>GST ({gst}%)</span><strong>{currency(gstAmount)}</strong></div>
              <div className="quotation-grand-total"><span>Grand Total</span><strong>{currency(grandTotal)}</strong></div>
            </div>

            {message && <p className="quotation-form-error">{message}</p>}

            <div className="quotation-modal-actions">
              <button type="button" className="quotation-cancel-button" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="button" className="quotation-secondary-button" onClick={() => saveQuotation('Draft')}>
                Save Draft
              </button>
              <button type="button" className="quotation-primary-button" onClick={() => saveQuotation('Submitted')}>
                Submit Quotation
              </button>
            </div>
          </section>
        </div>
      )}

      {viewQuotation && (
        <div className="quotation-modal-backdrop">
          <section className="quotation-modal quotation-view-modal" role="dialog" aria-modal="true">
            <div className="quotation-modal-header">
              <div>
                <span className="quotation-eyebrow">QUOTATION DETAILS</span>
                <h2>{viewQuotation.id}</h2>
                <p>{viewQuotation.customer} · {viewQuotation.partNumber}</p>
              </div>
              <button type="button" onClick={() => setViewQuotation(null)} aria-label="Close">
                <X />
              </button>
            </div>
            <div className="quotation-detail-list">
              <p><span>Component</span><strong>{viewQuotation.componentName}</strong></p>
              <p><span>Quantity</span><strong>{viewQuotation.quantity}</strong></p>
              <p><span>Unit Price</span><strong>{currency(viewQuotation.unitPrice)}</strong></p>
              <p><span>Subtotal</span><strong>{currency(viewQuotation.subtotal)}</strong></p>
              <p><span>GST</span><strong>{currency(viewQuotation.gstAmount)}</strong></p>
              <p><span>Grand Total</span><strong>{currency(viewQuotation.grandTotal)}</strong></p>
              <p><span>Valid Until</span><strong>{viewQuotation.validityDate}</strong></p>
              <p><span>Delivery Lead Time</span><strong>{viewQuotation.deliveryLeadTime}</strong></p>
              <p><span>Payment Terms</span><strong>{viewQuotation.paymentTerms}</strong></p>
              <p><span>Remarks</span><strong>{viewQuotation.remarks || '—'}</strong></p>
            </div>
            <label className="quotation-status-control">
              Update Customer Decision
              <select
                value={viewQuotation.status}
                onChange={(event) => updateStatus(viewQuotation.id, event.target.value as QuotationStatus)}
              >
                <option>Draft</option>
                <option>Submitted</option>
                <option>Accepted</option>
                <option>Rejected</option>
                <option>Expired</option>
              </select>
            </label>
            <div className="quotation-modal-actions">
              <button type="button" className="quotation-cancel-button" onClick={() => setViewQuotation(null)}>
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
