
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import './CustomerEnquiriesPage.css'
import {
  ArrowLeft,
  ArrowRight,
  FileUp,
  FileText,
  CheckCircle2,
  Save,
  ClipboardList,
  Building2,
  Package,
  Search,
  Trash2,
} from 'lucide-react'
import { useDialog } from '../../components/dialogs/DialogProvider'

type EnquiryRecord = {
  id: string
  enquiryDate: string
  customer: string
  contactPerson: string
  email: string
  phone: string
  customerReference: string
  partNumber: string
  componentName: string
  material: string
  quantity: number
  annualDemand: number
  description: string
  drawingNumber: string
  drawingRevision: string
  deliveryDate: string
  priority: string
  source: string
  documentNames: string[]
  reviewStatus: string
}

const STORAGE_KEY = 'aerocore_customer_enquiries'

function getSavedEnquiries(): EnquiryRecord[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) as EnquiryRecord[] : []
  } catch {
    return []
  }
}

function getToday() {
  const date = new Date()
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

export function CustomerEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>(getSavedEnquiries)
  const { confirm } = useDialog()
  const [enquiryDate, setEnquiryDate] = useState(getToday())
  const [customer, setCustomer] = useState('')
  const [contactPerson, setContactPerson] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [customerReference, setCustomerReference] = useState('')
  const [source, setSource] = useState('Email')

  const [partNumber, setPartNumber] = useState('')
  const [componentName, setComponentName] = useState('')
  const [material, setMaterial] = useState('')
  const [quantity, setQuantity] = useState('')
  const [annualDemand, setAnnualDemand] = useState('')
  const [description, setDescription] = useState('')
  const [drawingNumber, setDrawingNumber] = useState('')
  const [drawingRevision, setDrawingRevision] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [priority, setPriority] = useState('Normal')
  const [documents, setDocuments] = useState<File[]>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function resetForm() {
    setEnquiryDate(getToday())
    setCustomer('')
    setContactPerson('')
    setEmail('')
    setPhone('')
    setCustomerReference('')
    setSource('Email')
    setPartNumber('')
    setComponentName('')
    setMaterial('')
    setQuantity('')
    setAnnualDemand('')
    setDescription('')
    setDrawingNumber('')
    setDrawingRevision('')
    setDeliveryDate('')
    setPriority('Normal')
    setDocuments([])
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setError('')

    if (deliveryDate && deliveryDate < enquiryDate) {
      setError('Required delivery date cannot be earlier than the enquiry date.')
      return
    }

    const newEnquiry: EnquiryRecord = {
      id: `AERO-RFQ-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
      enquiryDate,
      customer: customer.trim(),
      contactPerson: contactPerson.trim(),
      email: email.trim(),
      phone: phone.trim(),
      customerReference: customerReference.trim(),
      partNumber: partNumber.trim(),
      componentName: componentName.trim(),
      material: material.trim(),
      quantity: Number(quantity),
      annualDemand: Number(annualDemand || 0),
      description: description.trim(),
      drawingNumber: drawingNumber.trim(),
      drawingRevision: drawingRevision.trim(),
      deliveryDate,
      priority,
      source,
      documentNames: documents.map((file) => file.name),
      reviewStatus: 'Pending Review',
    }

    const updated = [newEnquiry, ...enquiries]

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      setEnquiries(updated)
      setMessage(`Enquiry ${newEnquiry.id} registered successfully. Status: Pending Review.`)
      resetForm()
    } catch {
      setError('Unable to save this enquiry in browser storage. Please check available storage.')
    }
  }

  async function deleteEnquiry(id: string) {
  const confirmed = await confirm({
    title: 'Delete Customer Enquiry?',
    message: 'Are you sure you want to delete this customer enquiry? This action cannot be undone.',
    confirmText: 'Delete Enquiry',
    cancelText: 'Keep Enquiry',
    danger: true,
  })

  if (!confirmed) return

  const updated = enquiries.filter((item) => item.id !== id)

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    setEnquiries(updated)
  } catch {
    setError('Unable to update browser storage.')
  }
}

  return (
    <div className="enquiry-page">
      <div className="page-title-row enquiry-title-row">
        <div>
          <span className="eyebrow">CUSTOMER RELATIONSHIP MANAGEMENT</span>
          <h2>Customer Enquiry & RFQ</h2>
          <p>Register customer requirements and initiate the aerospace quotation workflow.</p>
        </div>

        <Link to="/" className="secondary-button">
          <ArrowLeft size={17} /> Back to Dashboard
        </Link>
      </div>

      <div className="enquiry-summary">
        <div className="enquiry-summary-card">
          <span className="summary-icon"><ClipboardList size={19} /></span>
          <div>
            <small>Total Enquiries</small>
            <strong>{enquiries.length}</strong>
          </div>
        </div>
        <div className="enquiry-summary-card">
          <span className="summary-icon"><Search size={19} /></span>
          <div>
            <small>Pending Technical Review</small>
            <strong>{enquiries.filter((item) => item.reviewStatus === 'Pending Review').length}</strong>
          </div>
        </div>
        <div className="enquiry-summary-card">
          <span className="summary-icon"><Building2 size={19} /></span>
          <div>
            <small>Customers Registered</small>
            <strong>{new Set(enquiries.map((item) => item.customer.toLowerCase())).size}</strong>
          </div>
        </div>
      </div>

      <div className="workflow-panel">
        <div className="workflow-step active">
          <span>01</span>
          <div><strong>Enquiry Registration</strong><small>Current step</small></div>
        </div>
        <div className="workflow-line" />
        <div className="workflow-step">
          <span>02</span>
          <div><strong>Technical Review</strong><small>Engineering</small></div>
        </div>
        <div className="workflow-line" />
        <div className="workflow-step">
          <span>03</span>
          <div><strong>Quotation</strong><small>Commercial</small></div>
        </div>
        <div className="workflow-line" />
        <div className="workflow-step">
          <span>04</span>
          <div><strong>Order Confirmation</strong><small>Customer PO</small></div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-panel">
          <div className="form-section-heading">
            <div className="form-heading-icon"><FileText size={20} /></div>
            <div>
              <h3>Enquiry Information</h3>
              <p>Capture the RFQ reference and customer enquiry details.</p>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label>Enquiry Number</label>
              <input value="Generated on submission" disabled />
            </div>

            <div className="form-field">
              <label>Enquiry Date <span>*</span></label>
              <input type="date" value={enquiryDate} onChange={(e) => setEnquiryDate(e.target.value)} required />
            </div>

            <div className="form-field">
              <label>Customer RFQ Reference</label>
              <input value={customerReference} onChange={(e) => setCustomerReference(e.target.value)} placeholder="Enter customer's RFQ number" />
            </div>

            <div className="form-field">
              <label>Enquiry Source</label>
              <select value={source} onChange={(e) => setSource(e.target.value)}>
                <option>Email</option>
                <option>Customer Portal</option>
                <option>Phone</option>
                <option>Direct Meeting</option>
                <option>Other</option>
              </select>
            </div>
          </div>
        </div>

        <div className="form-panel">
          <div className="form-section-heading">
            <div className="form-heading-icon"><Building2 size={20} /></div>
            <div>
              <h3>Customer Information</h3>
              <p>Enter the customer organisation and authorised contact details.</p>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field full-width">
              <label>Customer / Organisation <span>*</span></label>
              <input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Enter customer or aerospace organisation name" required />
            </div>

            <div className="form-field">
              <label>Contact Person <span>*</span></label>
              <input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="Customer contact name" required />
            </div>

            <div className="form-field">
              <label>Email Address <span>*</span></label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" required />
            </div>

            <div className="form-field">
              <label>Contact Number <span>*</span></label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Enter contact number" required />
            </div>
          </div>
        </div>

        <div className="form-panel">
          <div className="form-section-heading">
            <div className="form-heading-icon"><Package size={20} /></div>
            <div>
              <h3>Component Requirements</h3>
              <p>Capture the part identity, material specification and required quantities.</p>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label>Part Number <span>*</span></label>
              <input value={partNumber} onChange={(e) => setPartNumber(e.target.value)} placeholder="e.g. AC-1001" required />
            </div>

            <div className="form-field">
              <label>Component Name <span>*</span></label>
              <input value={componentName} onChange={(e) => setComponentName(e.target.value)} placeholder="Enter component name" required />
            </div>

            <div className="form-field">
              <label>Material Specification <span>*</span></label>
              <input value={material} onChange={(e) => setMaterial(e.target.value)} placeholder="e.g. Aluminium 7075-T6" required />
            </div>

            <div className="form-field">
              <label>Required Quantity <span>*</span></label>
              <input type="number" min="1" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Enter quantity" required />
            </div>

            <div className="form-field">
              <label>Estimated Annual Demand</label>
              <input type="number" min="0" step="1" value={annualDemand} onChange={(e) => setAnnualDemand(e.target.value)} placeholder="Annual quantity" />
            </div>

            <div className="form-field">
              <label>Required Delivery Date</label>
              <input type="date" min={enquiryDate} value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
            </div>

            <div className="form-field">
              <label>Enquiry Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option>Normal</option>
                <option>High</option>
                <option>Urgent</option>
              </select>
            </div>

            <div className="form-field">
              <label>Drawing Number</label>
              <input value={drawingNumber} onChange={(e) => setDrawingNumber(e.target.value)} placeholder="Enter drawing number" />
            </div>

            <div className="form-field">
              <label>Drawing Revision</label>
              <input value={drawingRevision} onChange={(e) => setDrawingRevision(e.target.value)} placeholder="e.g. Rev A" />
            </div>

            <div className="form-field full-width">
              <label>Component Description & Technical Requirements <span>*</span></label>
              <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe component function, dimensional requirements, tolerances, finish and other customer requirements..." required />
            </div>
          </div>
        </div>

        <div className="form-panel">
          <div className="form-section-heading">
            <div className="form-heading-icon"><FileUp size={20} /></div>
            <div>
              <h3>Technical Documents</h3>
              <p>Attach customer drawings and supporting technical documents.</p>
            </div>
          </div>

          <label className="upload-area">
            <FileUp size={30} />
            <strong>Upload technical drawings and specifications</strong>
            <span>PDF, STEP, STP, IGES, IGS, DWG and DXF files</span>
            <input
              type="file"
              multiple
              accept=".pdf,.step,.stp,.iges,.igs,.dwg,.dxf"
              onChange={(e) => setDocuments(Array.from(e.target.files ?? []))}
            />
          </label>

          {documents.length > 0 && (
            <div className="selected-files">
              <strong>Selected documents ({documents.length})</strong>
              {documents.map((file, index) => (
                <div className="selected-file" key={`${file.name}-${index}`}>
                  <FileText size={15} />
                  <span>{file.name}</span>
                </div>
              ))}
            </div>
          )}

          <p className="upload-disclaimer">
            Demo mode: file names are recorded with the enquiry. Actual file storage and secure upload require backend integration.
          </p>
        </div>

        <div className="review-notice">
          <Search size={19} />
          <div>
            <strong>Technical Review Workflow</strong>
            <p>New enquiries are registered with Pending Review status. Engineering must assess technical feasibility and manufacturing capability before quotation preparation.</p>
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        {message && (
          <div className="success-message">
            <CheckCircle2 size={19} />
            {message}
          </div>
        )}

        <div className="form-actions">
          <button type="button" className="secondary-button" onClick={resetForm}>Clear Form</button>
          <button type="submit" className="primary-button">
            <Save size={17} /> Register Enquiry <ArrowRight size={17} />
          </button>
        </div>
      </form>

      <div className="form-panel enquiry-register-panel">
        <div className="form-section-heading">
          <div className="form-heading-icon"><ClipboardList size={20} /></div>
          <div>
            <h3>Registered Enquiries</h3>
            <p>Enquiries saved in this browser's demo storage.</p>
          </div>
        </div>

        {enquiries.length === 0 ? (
          <div className="empty-enquiries">
            <ClipboardList size={30} />
            <strong>No enquiries registered yet</strong>
            <span>Submit the enquiry form to see registered RFQs here.</span>
          </div>
        ) : (
          <div className="enquiry-table-wrap">
            <table className="enquiry-table">
              <thead>
                <tr>
                  <th>Enquiry Number</th>
                  <th>Customer</th>
                  <th>Part Number</th>
                  <th>Quantity</th>
                  <th>Priority</th>
                  <th>Review Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {enquiries.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.id}</strong><small>{item.enquiryDate}</small></td>
                    <td>{item.customer}<small>{item.contactPerson}</small></td>
                    <td>{item.partNumber}<small>{item.componentName}</small></td>
                    <td>{item.quantity}</td>
                    <td><span className={`priority-tag priority-${item.priority.toLowerCase()}`}>{item.priority}</span></td>
                    <td><span className="review-status">{item.reviewStatus}</span></td>
                    <td>
                      <button type="button" className="delete-enquiry-button" onClick={() => deleteEnquiry(item.id)} aria-label={`Delete ${item.id}`} title="Delete demo enquiry">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
