
import { useState, type FormEvent, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Plus,
  Search,
  FileText,
  Upload,
  X,
  Save,
  Eye,
  FileCheck2,
} from 'lucide-react'
import './DrawingManagementPage.css'

type DrawingRecord = {
  drawingNumber: string
  drawingTitle: string
  partNumber: string
  revision: string
  documentType: string
  fileName: string
  uploadedBy: string
  status: string
}

const initialForm: DrawingRecord = {
  drawingNumber: '',
  drawingTitle: '',
  partNumber: '',
  revision: 'A',
  documentType: '2D Engineering Drawing',
  fileName: '',
  uploadedBy: '',
  status: 'Pending Review',
}

export function DrawingManagementPage() {
  const [drawings, setDrawings] = useState<DrawingRecord[]>([])
  const [form, setForm] = useState<DrawingRecord>(initialForm)
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')

  const filteredDrawings = drawings.filter((drawing) =>
    [
      drawing.drawingNumber,
      drawing.drawingTitle,
      drawing.partNumber,
      drawing.fileName,
    ].some((value) => value.toLowerCase().includes(search.toLowerCase())),
  )

  function updateField(field: keyof DrawingRecord, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) {
      updateField('fileName', file.name)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const duplicate = drawings.some(
      (drawing) =>
        drawing.drawingNumber.toLowerCase() ===
        form.drawingNumber.trim().toLowerCase(),
    )

    if (duplicate) {
      setMessage('This drawing number already exists. Enter a unique drawing number.')
      return
    }

    setDrawings((current) => [
      ...current,
      { ...form, drawingNumber: form.drawingNumber.trim() },
    ])
    setForm(initialForm)
    setShowForm(false)
    setMessage('Drawing record added to this browser session. File storage is not connected.')
  }

  return (
    <div className="drawing-page">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">ENGINEERING / DOCUMENT CONTROL</span>
          <h2>Drawing Management</h2>
          <p>Register and track controlled engineering drawings and technical documents.</p>
        </div>

        <Link to="/engineering" className="secondary-button">
          <ArrowLeft size={17} />
          Engineering
        </Link>
      </div>

      <section className="drawing-summary-grid">
        <div className="drawing-summary-card">
          <div className="drawing-summary-icon"><FileText size={22} /></div>
          <div><span>Total Drawings</span><strong>{drawings.length}</strong></div>
        </div>
        <div className="drawing-summary-card">
          <div className="drawing-summary-icon pending"><Upload size={22} /></div>
          <div><span>Pending Review</span><strong>{drawings.filter((item) => item.status === 'Pending Review').length}</strong></div>
        </div>
        <div className="drawing-summary-card">
          <div className="drawing-summary-icon approved"><FileCheck2 size={22} /></div>
          <div><span>Approved</span><strong>{drawings.filter((item) => item.status === 'Approved').length}</strong></div>
        </div>
      </section>

      <section className="drawing-panel">
        <div className="drawing-toolbar">
          <div>
            <h3>Engineering Drawing Register</h3>
            <p>Search and maintain drawing records and revision references.</p>
          </div>
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              setMessage('')
              setShowForm(true)
            }}
          >
            <Plus size={17} />
            Register Drawing
          </button>
        </div>

        <div className="drawing-search">
          <Search size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search drawing number, title or part number..."
          />
        </div>

        {message && <div className="drawing-feedback" role="status">{message}</div>}

        <div className="drawing-table-wrap">
          <table className="drawing-table">
            <thead>
              <tr>
                <th>Drawing Number</th>
                <th>Drawing Title</th>
                <th>Part Number</th>
                <th>Revision</th>
                <th>Document Type</th>
                <th>File</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredDrawings.map((drawing) => (
                <tr key={drawing.drawingNumber}>
                  <td><strong>{drawing.drawingNumber}</strong></td>
                  <td>{drawing.drawingTitle}</td>
                  <td>{drawing.partNumber}</td>
                  <td><span className="drawing-revision">{drawing.revision}</span></td>
                  <td>{drawing.documentType}</td>
                  <td className="drawing-file-name">{drawing.fileName || 'Not attached'}</td>
                  <td>
                    <span className={`drawing-status ${drawing.status === 'Approved' ? 'approved' : drawing.status === 'Rejected' ? 'rejected' : ''}`}>
                      {drawing.status}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="drawing-view-button"
                      title={`Uploaded by ${drawing.uploadedBy || 'Not specified'}`}
                      aria-label={`View details for ${drawing.drawingNumber}`}
                    >
                      <Eye size={17} />
                    </button>
                  </td>
                </tr>
              ))}

              {filteredDrawings.length === 0 && (
                <tr>
                  <td colSpan={8} className="drawing-empty">
                    <FileText size={30} />
                    <strong>No drawing records found</strong>
                    <span>{search ? 'Try another search term.' : 'Register your first engineering drawing to get started.'}</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div className="drawing-modal-backdrop">
          <section className="drawing-modal" role="dialog" aria-modal="true" aria-labelledby="drawing-modal-title">
            <div className="drawing-modal-heading">
              <div>
                <span className="eyebrow">CONTROLLED DOCUMENT REGISTER</span>
                <h3 id="drawing-modal-title">Register Engineering Drawing</h3>
                <p>Enter drawing identity, revision and document information.</p>
              </div>
              <button type="button" className="drawing-close-button" onClick={() => setShowForm(false)} aria-label="Close form">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="drawing-form-grid">
                <div className="form-field">
                  <label>Drawing Number <span>*</span></label>
                  <input value={form.drawingNumber} onChange={(event) => updateField('drawingNumber', event.target.value)} placeholder="e.g. DWG-AC-1001" required />
                </div>

                <div className="form-field">
                  <label>Drawing Title <span>*</span></label>
                  <input value={form.drawingTitle} onChange={(event) => updateField('drawingTitle', event.target.value)} placeholder="Enter drawing title" required />
                </div>

                <div className="form-field">
                  <label>Related Part Number <span>*</span></label>
                  <input value={form.partNumber} onChange={(event) => updateField('partNumber', event.target.value)} placeholder="e.g. AC-1001" required />
                </div>

                <div className="form-field">
                  <label>Revision <span>*</span></label>
                  <select value={form.revision} onChange={(event) => updateField('revision', event.target.value)}>
                    {['A', 'B', 'C', 'D', 'E', 'F'].map((revision) => <option key={revision}>{revision}</option>)}
                  </select>
                </div>

                <div className="form-field">
                  <label>Document Type</label>
                  <select value={form.documentType} onChange={(event) => updateField('documentType', event.target.value)}>
                    <option>2D Engineering Drawing</option>
                    <option>3D CAD Model</option>
                    <option>Technical Specification</option>
                    <option>Inspection Drawing</option>
                    <option>Process Drawing</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="form-field">
                  <label>Uploaded By</label>
                  <input value={form.uploadedBy} onChange={(event) => updateField('uploadedBy', event.target.value)} placeholder="Enter employee name" />
                </div>

                <div className="form-field">
                  <label>Document Status</label>
                  <select value={form.status} onChange={(event) => updateField('status', event.target.value)}>
                    <option>Pending Review</option>
                    <option>Approved</option>
                    <option>Rejected</option>
                  </select>
                </div>

                <div className="form-field">
                  <label>Drawing File</label>
                  <label className="drawing-file-picker">
                    <Upload size={18} />
                    <span>{form.fileName || 'Choose drawing file'}</span>
                    <input type="file" accept=".pdf,.step,.stp,.iges,.igs,.dwg,.dxf,.stl" onChange={handleFileChange} />
                  </label>
                  <small className="drawing-file-hint">PDF, STEP, IGES, DWG, DXF or STL. File is not uploaded to a server yet.</small>
                </div>
              </div>

              <div className="drawing-form-notice">
                Only approved and released revisions should be used for production. This prototype does not enforce document approval permissions.
              </div>

              <div className="drawing-form-actions">
                <button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="primary-button"><Save size={17} /> Save Drawing Record</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
