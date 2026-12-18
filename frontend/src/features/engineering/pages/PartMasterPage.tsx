
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Plus,
  Search,
  Package,
  Save,
  X,
  Eye,
} from 'lucide-react'
import './PartMasterPage.css'

type PartRecord = {
  partNumber: string
  partName: string
  category: string
  material: string
  customer: string
  drawingReference: string
  revision: string
  status: string
}

const emptyForm: PartRecord = {
  partNumber: '',
  partName: '',
  category: 'Machined Component',
  material: '',
  customer: '',
  drawingReference: '',
  revision: 'A',
  status: 'Under Engineering Review',
}

export function PartMasterPage() {
  const [parts, setParts] = useState<PartRecord[]>([])
  const [form, setForm] = useState<PartRecord>(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')

  const filteredParts = parts.filter((part) =>
    [
      part.partNumber,
      part.partName,
      part.customer,
      part.material,
    ].some((value) => value.toLowerCase().includes(search.toLowerCase())),
  )

  function updateField(field: keyof PartRecord, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const duplicate = parts.some(
      (part) => part.partNumber.toLowerCase() === form.partNumber.trim().toLowerCase(),
    )

    if (duplicate) {
      setMessage('This part number already exists. Please use a unique part number.')
      return
    }

    setParts((current) => [
      ...current,
      { ...form, partNumber: form.partNumber.trim() },
    ])

    setForm(emptyForm)
    setShowForm(false)
    setMessage('Part record added to this session. Backend storage is not connected yet.')
  }

  return (
    <div className="part-master-page">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">ENGINEERING / MASTER DATA</span>
          <h2>Part Master</h2>
          <p>Register and maintain aerospace component technical master records.</p>
        </div>

        <Link to="/engineering" className="secondary-button">
          <ArrowLeft size={17} />
          Engineering
        </Link>
      </div>

      <section className="part-master-summary">
        <div className="part-summary-icon">
          <Package size={25} />
        </div>
        <div>
          <span>Total registered parts</span>
          <strong>{parts.length.toString().padStart(2, '0')}</strong>
          <small>Records created in this browser session</small>
        </div>
      </section>

      <section className="part-master-panel">
        <div className="part-toolbar">
          <div>
            <h3>Component Register</h3>
            <p>Search and manage engineering part master records.</p>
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
            Add New Part
          </button>
        </div>

        <div className="part-search">
          <Search size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search part number, component, customer or material..."
          />
        </div>

        {message && (
          <div className="part-feedback" role="status">
            {message}
          </div>
        )}

        <div className="part-table-wrapper">
          <table className="part-table">
            <thead>
              <tr>
                <th>Part Number</th>
                <th>Component Name</th>
                <th>Material</th>
                <th>Customer</th>
                <th>Revision</th>
                <th>Engineering Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredParts.map((part) => (
                <tr key={part.partNumber}>
                  <td><strong>{part.partNumber}</strong></td>
                  <td>{part.partName}</td>
                  <td>{part.material}</td>
                  <td>{part.customer}</td>
                  <td>{part.revision}</td>
                  <td>
                    <span className="part-status">{part.status}</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="part-view-button"
                      title={`Drawing reference: ${part.drawingReference}`}
                      aria-label={`View drawing reference for ${part.partNumber}`}
                    >
                      <Eye size={17} />
                    </button>
                  </td>
                </tr>
              ))}

              {filteredParts.length === 0 && (
                <tr>
                  <td colSpan={7} className="part-empty">
                    <Package size={30} />
                    <strong>No part records found</strong>
                    <span>
                      {search
                        ? 'Try a different search term.'
                        : 'Add your first aerospace component to get started.'}
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div className="part-modal-backdrop">
          <section
            className="part-form-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="part-form-title"
          >
            <div className="part-modal-header">
              <div>
                <span className="eyebrow">ENGINEERING MASTER DATA</span>
                <h3 id="part-form-title">Register New Component</h3>
                <p>Enter the component identity and technical references.</p>
              </div>

              <button
                type="button"
                className="part-close-button"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="part-form-grid">
                <div className="form-field">
                  <label>Part Number <span>*</span></label>
                  <input
                    value={form.partNumber}
                    onChange={(event) => updateField('partNumber', event.target.value)}
                    placeholder="e.g. AC-1001"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Component Name <span>*</span></label>
                  <input
                    value={form.partName}
                    onChange={(event) => updateField('partName', event.target.value)}
                    placeholder="Enter component name"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Component Category <span>*</span></label>
                  <select
                    value={form.category}
                    onChange={(event) => updateField('category', event.target.value)}
                  >
                    <option>Machined Component</option>
                    <option>Structural Component</option>
                    <option>Sheet Metal Component</option>
                    <option>Assembly</option>
                    <option>Precision Hardware</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="form-field">
                  <label>Material Specification <span>*</span></label>
                  <input
                    value={form.material}
                    onChange={(event) => updateField('material', event.target.value)}
                    placeholder="e.g. Aluminium 7075-T6"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Customer / Organisation <span>*</span></label>
                  <input
                    value={form.customer}
                    onChange={(event) => updateField('customer', event.target.value)}
                    placeholder="Enter customer name"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Drawing Reference <span>*</span></label>
                  <input
                    value={form.drawingReference}
                    onChange={(event) => updateField('drawingReference', event.target.value)}
                    placeholder="e.g. DWG-AC-1001"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Drawing Revision <span>*</span></label>
                  <select
                    value={form.revision}
                    onChange={(event) => updateField('revision', event.target.value)}
                  >
                    {['A', 'B', 'C', 'D', 'E', 'F'].map((revision) => (
                      <option key={revision} value={revision}>{revision}</option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Engineering Status</label>
                  <select
                    value={form.status}
                    onChange={(event) => updateField('status', event.target.value)}
                  >
                    <option>Under Engineering Review</option>
                    <option>Pending Approval</option>
                    <option>Approved for Production</option>
                    <option>On Hold</option>
                    <option>Obsolete</option>
                  </select>
                </div>
              </div>

              <div className="part-form-notice">
                Engineering status is a manually selected field in this frontend prototype.
                Approval controls and audit history will be implemented later.
              </div>

              <div className="part-form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  <Save size={17} />
                  Save Part Record
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
