
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ClipboardCheck,
  Search,
  ShieldCheck,
  FileText,
  Package,
  CalendarDays,
  Save,
  AlertCircle,
} from 'lucide-react'
import './TechnicalReviewPage.css'

type ReviewStatus =
  | 'Pending Review'
  | 'Under Review'
  | 'Feasible'
  | 'Not Feasible'
  | 'Need Clarification'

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
  reviewStatus: ReviewStatus
  reviewRemarks?: string
}

const STORAGE_KEY = 'aerocore_customer_enquiries'

function loadEnquiries(): EnquiryRecord[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) as EnquiryRecord[] : []
  } catch {
    return []
  }
}

const statuses: ReviewStatus[] = [
  'Pending Review',
  'Under Review',
  'Feasible',
  'Not Feasible',
  'Need Clarification',
]

export function TechnicalReviewPage() {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>(loadEnquiries)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [remarks, setRemarks] = useState('')
  const [feedback, setFeedback] = useState('')

  const selectedEnquiry = enquiries.find((item) => item.id === selectedId)

  const filteredEnquiries = useMemo(() => {
    return enquiries.filter((item) => {
      const matchesSearch = [
        item.id,
        item.customer,
        item.partNumber,
        item.componentName,
      ].join(' ').toLowerCase().includes(search.toLowerCase())

      const matchesFilter = filter === 'All' || item.reviewStatus === filter

      return matchesSearch && matchesFilter
    })
  }, [enquiries, search, filter])

  const counts = {
    total: enquiries.length,
    pending: enquiries.filter((item) => item.reviewStatus === 'Pending Review').length,
    inProgress: enquiries.filter((item) => item.reviewStatus === 'Under Review').length,
    feasible: enquiries.filter((item) => item.reviewStatus === 'Feasible').length,
  }

  function openReview(item: EnquiryRecord) {
    setSelectedId(item.id)
    setRemarks(item.reviewRemarks ?? '')
    setFeedback('')
  }

  function saveReview(status: ReviewStatus) {
    if (!selectedEnquiry) return

    const updated = enquiries.map((item) =>
      item.id === selectedEnquiry.id
        ? { ...item, reviewStatus: status, reviewRemarks: remarks.trim() }
        : item,
    )

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      setEnquiries(updated)
      setSelectedId(null)
      setFeedback(`Technical review saved. ${selectedEnquiry.id} status: ${status}.`)
    } catch {
      setFeedback('Unable to save the review in browser storage.')
    }
  }

  return (
    <div className="technical-review-page">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">ENGINEERING OPERATIONS</span>
          <h2>Customer Technical Review</h2>
          <p>Assess customer requirements, engineering feasibility and manufacturing capability.</p>
        </div>
        <Link to="/engineering" className="secondary-button">
          <ArrowLeft size={17} /> Engineering Workspace
        </Link>
      </div>

      <div className="tr-summary-grid">
        <div className="tr-summary-card">
          <span><ClipboardCheck size={20} /></span>
          <div><small>Total Enquiries</small><strong>{counts.total}</strong></div>
        </div>
        <div className="tr-summary-card">
          <span><AlertCircle size={20} /></span>
          <div><small>Pending Review</small><strong>{counts.pending}</strong></div>
        </div>
        <div className="tr-summary-card">
          <span><Search size={20} /></span>
          <div><small>Under Review</small><strong>{counts.inProgress}</strong></div>
        </div>
        <div className="tr-summary-card">
          <span><ShieldCheck size={20} /></span>
          <div><small>Feasible</small><strong>{counts.feasible}</strong></div>
        </div>
      </div>

      <section className="tr-workflow">
        <div className="tr-workflow-step completed">
          <span>01</span><strong>Customer Enquiry</strong>
        </div>
        <div className="tr-workflow-connector" />
        <div className="tr-workflow-step active">
          <span>02</span><strong>Technical Review</strong>
        </div>
        <div className="tr-workflow-connector" />
        <div className="tr-workflow-step">
          <span>03</span><strong>Quotation</strong>
        </div>
        <div className="tr-workflow-connector" />
        <div className="tr-workflow-step">
          <span>04</span><strong>Customer PO</strong>
        </div>
      </section>

      {feedback && <div className="tr-feedback"><ShieldCheck size={17} />{feedback}</div>}

      <section className="tr-list-panel">
        <div className="tr-list-heading">
          <div>
            <h3>Enquiry Review Queue</h3>
            <p>Select an enquiry to perform its engineering assessment.</p>
          </div>
          <span className="tr-record-count">{filteredEnquiries.length} RECORDS</span>
        </div>

        <div className="tr-toolbar">
          <div className="tr-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search enquiry, customer or part number"
            />
          </div>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="All">All Review Statuses</option>
            {statuses.map((status) => <option key={status}>{status}</option>)}
          </select>
        </div>

        {filteredEnquiries.length === 0 ? (
          <div className="tr-empty-state">
            <ClipboardCheck size={34} />
            <strong>No enquiries available for review</strong>
            <p>Register a customer enquiry first, or change the search and status filters.</p>
            <Link to="/customer-enquiries" className="primary-button">Register Customer Enquiry</Link>
          </div>
        ) : (
          <div className="tr-table-wrap">
            <table className="tr-table">
              <thead>
                <tr>
                  <th>Enquiry Reference</th>
                  <th>Customer</th>
                  <th>Component</th>
                  <th>Quantity</th>
                  <th>Priority</th>
                  <th>Review Status</th>
                  <th>Assessment</th>
                </tr>
              </thead>
              <tbody>
                {filteredEnquiries.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.id}</strong><small>{item.enquiryDate}</small></td>
                    <td>{item.customer}<small>{item.contactPerson}</small></td>
                    <td>{item.partNumber}<small>{item.componentName}</small></td>
                    <td>{item.quantity}</td>
                    <td><span className={`tr-priority ${item.priority.toLowerCase()}`}>{item.priority}</span></td>
                    <td><span className={`tr-status ${item.reviewStatus.toLowerCase().replaceAll(' ', '-')}`}>{item.reviewStatus}</span></td>
                    <td><button className="tr-review-button" onClick={() => openReview(item)}>Review</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedEnquiry && (
        <section className="tr-assessment-panel">
          <div className="tr-list-heading">
            <div>
              <span className="eyebrow">ENGINEERING ASSESSMENT</span>
              <h3>{selectedEnquiry.id}</h3>
              <p>Review the submitted component requirements and record your decision.</p>
            </div>
            <button className="secondary-button" onClick={() => setSelectedId(null)}>Close Review</button>
          </div>

          <div className="tr-detail-grid">
            <div className="tr-detail-card">
              <h4><Package size={17} /> Component Details</h4>
              <dl>
                <div><dt>Customer</dt><dd>{selectedEnquiry.customer}</dd></div>
                <div><dt>Part Number</dt><dd>{selectedEnquiry.partNumber}</dd></div>
                <div><dt>Component</dt><dd>{selectedEnquiry.componentName}</dd></div>
                <div><dt>Material</dt><dd>{selectedEnquiry.material}</dd></div>
                <div><dt>Required Quantity</dt><dd>{selectedEnquiry.quantity}</dd></div>
                <div><dt>Annual Demand</dt><dd>{selectedEnquiry.annualDemand || 'Not specified'}</dd></div>
              </dl>
            </div>

            <div className="tr-detail-card">
              <h4><FileText size={17} /> Drawing & Delivery</h4>
              <dl>
                <div><dt>Drawing Number</dt><dd>{selectedEnquiry.drawingNumber || 'Not provided'}</dd></div>
                <div><dt>Drawing Revision</dt><dd>{selectedEnquiry.drawingRevision || 'Not provided'}</dd></div>
                <div><dt>Required Delivery</dt><dd>{selectedEnquiry.deliveryDate || 'Not specified'}</dd></div>
                <div><dt>Customer RFQ</dt><dd>{selectedEnquiry.customerReference || 'Not provided'}</dd></div>
                <div><dt>Documents</dt><dd>{selectedEnquiry.documentNames.length} file(s) listed</dd></div>
              </dl>
            </div>
          </div>

          <div className="tr-description">
            <h4>Customer Technical Requirements</h4>
            <p>{selectedEnquiry.description}</p>
            {selectedEnquiry.documentNames.length > 0 && (
              <ul>{selectedEnquiry.documentNames.map((name) => <li key={name}>{name}</li>)}</ul>
            )}
          </div>

          <div className="tr-assessment-checklist">
            <h4>Engineering Assessment Considerations</h4>
            <div>
              <span>01</span><p>Material specification and availability</p>
              <span>02</span><p>Dimensional tolerances and drawing clarity</p>
              <span>03</span><p>Machine and process capability</p>
              <span>04</span><p>Tooling, fixtures and programming requirements</p>
              <span>05</span><p>Inspection, testing and special process requirements</p>
              <span>06</span><p>Delivery schedule and production capacity</p>
            </div>
          </div>

          <div className="tr-review-form">
            <label htmlFor="engineering-remarks">Engineering Remarks / Findings</label>
            <textarea
              id="engineering-remarks"
              rows={4}
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
              placeholder="Record technical observations, feasibility findings, required clarifications or reasons for rejection..."
            />

            <div className="tr-review-actions">
              <button className="tr-decision-button pending" onClick={() => saveReview('Under Review')}>Mark Under Review</button>
              <button className="tr-decision-button clarification" onClick={() => saveReview('Need Clarification')}>Need Clarification</button>
              <button className="tr-decision-button reject" onClick={() => saveReview('Not Feasible')}>Not Feasible</button>
              <button className="tr-decision-button approve" onClick={() => saveReview('Feasible')}><Save size={16} /> Approve as Feasible</button>
            </div>
          </div>
        </section>
      )}

      <div className="tr-policy-note">
        <CalendarDays size={18} />
        <p><strong>Engineering control:</strong> A feasible decision records the engineering assessment outcome and makes the enquiry eligible for the next quotation workflow. It does not itself create or approve a quotation.</p>
      </div>
    </div>
  )
}
