
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  FileText,
  Pencil,
  Trash2,
  X,
} from 'lucide-react'
import './ConfigurationManagementPage.css'
import { useDialog } from '../../../components/dialogs/DialogProvider'

type ConfigurationStatus =
  | 'Draft'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'

interface Enquiry {
  id: string
  customer?: string
  partNumber?: string
  componentName?: string
  reviewStatus?: string
}

interface Quotation {
  id: string
  enquiryId?: string
  customer?: string
  partNumber?: string
  status?: string
}

interface Configuration {
  id: string
  enquiryId: string
  quotationId: string
  customer: string
  partNumber: string
  componentName: string
  material: string
  dimensions: string
  tolerance: string
  surfaceFinish: string
  drawingNumber: string
  drawingRevision: string
  manufacturingProcess: string
  specialProcess: string
  inspectionRequirements: string
  configurationRevision: string
  status: ConfigurationStatus
  remarks: string
  createdAt: string
}

const STORAGE_KEY = 'aerocore_configurations'

const emptyForm = {
  enquiryId: '',
  quotationId: '',
  customer: '',
  partNumber: '',
  componentName: '',
  material: '',
  dimensions: '',
  tolerance: '',
  surfaceFinish: '',
  drawingNumber: '',
  drawingRevision: '',
  manufacturingProcess: '',
  specialProcess: '',
  inspectionRequirements: '',
  configurationRevision: 'A',
  remarks: '',
}

type FormData = typeof emptyForm

function readStorage<T,>(key: string): T[] {
  try {
    const value = localStorage.getItem(key)
    return value ? (JSON.parse(value) as T[]) : []
  } catch {
    return []
  }
}

function createConfigurationId() {
  return `AERO-CFG-${new Date().getFullYear()}-${Date.now()
    .toString()
    .slice(-6)}`
}

export function ConfigurationManagementPage() {
  const [configurations, setConfigurations] = useState<Configuration[]>(
    () => readStorage<Configuration>(STORAGE_KEY),
  )
  const { confirm } = useDialog()
  const [enquiries] = useState<Enquiry[]>(() =>
    readStorage<Enquiry>('aerocore_customer_enquiries'),
  )
  const [quotations] = useState<Quotation[]>(() =>
    readStorage<Quotation>('aerocore_quotations'),
  )

  const [form, setForm] = useState<FormData>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [message, setMessage] = useState('')

  const eligibleEnquiries = enquiries.filter(
    (enquiry) => enquiry.reviewStatus?.toLowerCase() === 'feasible',
  )

  const eligibleQuotations = useMemo(
    () =>
      quotations.filter(
        (quotation) =>
          quotation.status?.toLowerCase() !== 'rejected' &&
          quotation.status?.toLowerCase() !== 'expired',
      ),
    [quotations],
  )

  const filteredConfigurations = configurations.filter((item) => {
    const query = search.toLowerCase()

    const matchesSearch =
      item.id.toLowerCase().includes(query) ||
      item.customer.toLowerCase().includes(query) ||
      item.partNumber.toLowerCase().includes(query) ||
      item.componentName.toLowerCase().includes(query)

    const matchesStatus =
      statusFilter === 'All' || item.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const counts = {
    total: configurations.length,
    draft: configurations.filter((item) => item.status === 'Draft').length,
    review: configurations.filter(
      (item) => item.status === 'Under Review',
    ).length,
    approved: configurations.filter(
      (item) => item.status === 'Approved',
    ).length,
  }

  function persistRecords(records: Configuration[]) {
    setConfigurations(records)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  }

  function openNewForm() {
    setForm(emptyForm)
    setEditingId(null)
    setMessage('')
    setShowForm(true)
  }

  function openEditForm(item: Configuration) {
    setForm({
      enquiryId: item.enquiryId,
      quotationId: item.quotationId,
      customer: item.customer,
      partNumber: item.partNumber,
      componentName: item.componentName,
      material: item.material,
      dimensions: item.dimensions,
      tolerance: item.tolerance,
      surfaceFinish: item.surfaceFinish,
      drawingNumber: item.drawingNumber,
      drawingRevision: item.drawingRevision,
      manufacturingProcess: item.manufacturingProcess,
      specialProcess: item.specialProcess,
      inspectionRequirements: item.inspectionRequirements,
      configurationRevision: item.configurationRevision,
      remarks: item.remarks,
    })
    setEditingId(item.id)
    setMessage('')
    setShowForm(true)
  }

  function updateField(field: keyof FormData, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function handleEnquiryChange(enquiryId: string) {
    const enquiry = eligibleEnquiries.find(
      (item) => item.id === enquiryId,
    )

    setForm((current) => ({
      ...current,
      enquiryId,
      quotationId: '',
      customer: enquiry?.customer ?? '',
      partNumber: enquiry?.partNumber ?? '',
      componentName: enquiry?.componentName ?? '',
    }))
  }

  function handleQuotationChange(quotationId: string) {
    const quotation = eligibleQuotations.find(
      (item) => item.id === quotationId,
    )

    setForm((current) => ({
      ...current,
      quotationId,
      customer: quotation?.customer || current.customer,
      partNumber: quotation?.partNumber || current.partNumber,
    }))
  }

  function saveConfiguration(status: ConfigurationStatus) {
    if (!form.enquiryId || !form.partNumber.trim()) {
      setMessage('Select a feasible enquiry and enter a part number.')
      return
    }

    if (!form.material.trim() || !form.drawingNumber.trim()) {
      setMessage('Material specification and drawing number are required.')
      return
    }

    if (!form.manufacturingProcess.trim()) {
      setMessage('Enter the proposed manufacturing process.')
      return
    }

    const record: Configuration = {
      ...form,
      id: editingId ?? createConfigurationId(),
      customer: form.customer.trim(),
      partNumber: form.partNumber.trim(),
      componentName: form.componentName.trim(),
      material: form.material.trim(),
      dimensions: form.dimensions.trim(),
      tolerance: form.tolerance.trim(),
      surfaceFinish: form.surfaceFinish.trim(),
      drawingNumber: form.drawingNumber.trim(),
      drawingRevision: form.drawingRevision.trim(),
      manufacturingProcess: form.manufacturingProcess.trim(),
      specialProcess: form.specialProcess.trim(),
      inspectionRequirements: form.inspectionRequirements.trim(),
      configurationRevision: form.configurationRevision.trim() || 'A',
      status,
      remarks: form.remarks.trim(),
      createdAt:
        configurations.find((item) => item.id === editingId)?.createdAt ??
        new Date().toISOString(),
    }

    const updatedRecords = editingId
      ? configurations.map((item) =>
          item.id === editingId ? record : item,
        )
      : [record, ...configurations]

    persistRecords(updatedRecords)
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
    setMessage(
      status === 'Under Review'
        ? 'Configuration submitted for engineering review.'
        : 'Configuration saved successfully.',
    )
  }

  function updateStatus(id: string, status: ConfigurationStatus) {
    const updated = configurations.map((item) =>
      item.id === id ? { ...item, status } : item,
    )
    persistRecords(updated)
  }

  async function deleteConfiguration(id: string) {
  const confirmed = await confirm({
    title: 'Delete Configuration?',
    message: 'Are you sure you want to delete this configuration record? This action cannot be undone.',
    confirmText: 'Delete Configuration',
    cancelText: 'Keep Configuration',
    danger: true,
  })

  if (!confirmed) return

  persistRecords(configurations.filter((item) => item.id !== id))
}

  return (
    <div className="configuration-page">
      <div className="configuration-title-row">
        <div>
          <span className="configuration-eyebrow">
            ENGINEERING OPERATIONS / PRODUCT DEFINITION
          </span>
          <h2>Configuration Management</h2>
          <p>
            Control component specifications, approved configurations and
            engineering revisions before customer PO processing.
          </p>
        </div>

        <Link to="/engineering" className="configuration-back-button">
          <ArrowLeft size={16} />
          Engineering
        </Link>
      </div>

      <section className="configuration-banner">
        <div className="configuration-banner-icon">
          <Settings2 size={28} />
        </div>
        <div>
          <span>CONFIGURATION CONTROL WORKSPACE</span>
          <h3>Define. Review. Approve. Release.</h3>
          <p>
            Maintain a controlled technical definition for every customer
            component and quotation.
          </p>
        </div>
      </section>

      <section className="configuration-stats">
        <div className="configuration-stat-card">
          <span>Total Configurations</span>
          <strong>{counts.total}</strong>
        </div>
        <div className="configuration-stat-card">
          <span>Draft</span>
          <strong>{counts.draft}</strong>
        </div>
        <div className="configuration-stat-card">
          <span>Under Review</span>
          <strong>{counts.review}</strong>
        </div>
        <div className="configuration-stat-card">
          <span>Approved</span>
          <strong>{counts.approved}</strong>
        </div>
      </section>

      <section className="configuration-workspace">
        <div className="configuration-section-heading">
          <div>
            <h3>Configuration Register</h3>
            <p>Search and manage component configuration records.</p>
          </div>

          <button
            type="button"
            className="configuration-primary-button"
            onClick={openNewForm}
          >
            <Plus size={17} />
            New Configuration
          </button>
        </div>

        {message && (
          <div className="configuration-message">
            {message}
          </div>
        )}

        <div className="configuration-toolbar">
          <div className="configuration-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search configuration, customer or part number..."
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="Draft">Draft</option>
            <option value="Under Review">Under Review</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <div className="configuration-table-wrapper">
          <table className="configuration-table">
            <thead>
              <tr>
                <th>Configuration ID</th>
                <th>Customer / Part</th>
                <th>Drawing Revision</th>
                <th>Configuration Rev.</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredConfigurations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="configuration-empty">
                    <FileText size={28} />
                    <strong>No configuration records found</strong>
                    <span>
                      Create a configuration from a technically feasible
                      customer enquiry.
                    </span>
                  </td>
                </tr>
              ) : (
                filteredConfigurations.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.id}</strong>
                      <small>{item.enquiryId}</small>
                    </td>
                    <td>
                      <strong>{item.customer || '—'}</strong>
                      <small>{item.partNumber}</small>
                    </td>
                    <td>
                      {item.drawingNumber}
                      <small>Revision {item.drawingRevision || '—'}</small>
                    </td>
                    <td>{item.configurationRevision}</td>
                    <td>
                      <span
                        className={`configuration-status status-${item.status
                          .toLowerCase()
                          .replaceAll(' ', '-')}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div className="configuration-row-actions">
                        <button
                          type="button"
                          title="Edit configuration"
                          onClick={() => openEditForm(item)}
                        >
                          <Pencil size={16} />
                        </button>
                        {item.status === 'Under Review' && (
                          <button
                            type="button"
                            title="Approve configuration"
                            onClick={() =>
                              updateStatus(item.id, 'Approved')
                            }
                          >
                            <ShieldCheck size={16} />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Delete configuration"
                          onClick={() => deleteConfiguration(item.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div className="configuration-modal-backdrop">
          <section
            className="configuration-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="configuration-form-title"
          >
            <div className="configuration-modal-header">
              <div>
                <span>ENGINEERING RECORD</span>
                <h3 id="configuration-form-title">
                  {editingId ? 'Edit Configuration' : 'Create Configuration'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            <div className="configuration-form-body">
              <div className="configuration-form-section">
                <h4>01 — Commercial Reference</h4>

                <div className="configuration-form-grid">
                  <label>
                    Customer Enquiry *
                    <select
                      value={form.enquiryId}
                      onChange={(event) =>
                        handleEnquiryChange(event.target.value)
                      }
                      disabled={Boolean(editingId)}
                    >
                      <option value="">Select feasible enquiry</option>
                      {eligibleEnquiries.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.id} — {item.customer || item.partNumber}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Related Quotation
                    <select
                      value={form.quotationId}
                      onChange={(event) =>
                        handleQuotationChange(event.target.value)
                      }
                    >
                      <option value="">Select quotation (optional)</option>
                      {eligibleQuotations
                        .filter(
                          (item) =>
                            item.enquiryId === form.enquiryId,
                        )
                        .map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.id}
                          </option>
                        ))}
                    </select>
                  </label>

                  <label>
                    Customer
                    <input
                      value={form.customer}
                      onChange={(event) =>
                        updateField('customer', event.target.value)
                      }
                      placeholder="Customer name"
                    />
                  </label>

                  <label>
                    Part Number *
                    <input
                      value={form.partNumber}
                      onChange={(event) =>
                        updateField('partNumber', event.target.value)
                      }
                      placeholder="Enter part number"
                    />
                  </label>

                  <label className="configuration-full-width">
                    Component Name
                    <input
                      value={form.componentName}
                      onChange={(event) =>
                        updateField('componentName', event.target.value)
                      }
                      placeholder="Component description"
                    />
                  </label>
                </div>
              </div>

              <div className="configuration-form-section">
                <h4>02 — Material & Component Specifications</h4>

                <div className="configuration-form-grid">
                  <label>
                    Material / Grade *
                    <input
                      value={form.material}
                      onChange={(event) =>
                        updateField('material', event.target.value)
                      }
                      placeholder="e.g. Aluminium 7075-T6"
                    />
                  </label>

                  <label>
                    Dimensions
                    <input
                      value={form.dimensions}
                      onChange={(event) =>
                        updateField('dimensions', event.target.value)
                      }
                      placeholder="Length × Width × Height"
                    />
                  </label>

                  <label>
                    Tolerance Requirements
                    <input
                      value={form.tolerance}
                      onChange={(event) =>
                        updateField('tolerance', event.target.value)
                      }
                      placeholder="e.g. ±0.02 mm"
                    />
                  </label>

                  <label>
                    Surface Finish
                    <input
                      value={form.surfaceFinish}
                      onChange={(event) =>
                        updateField('surfaceFinish', event.target.value)
                      }
                      placeholder="e.g. Ra 1.6 µm"
                    />
                  </label>
                </div>
              </div>

              <div className="configuration-form-section">
                <h4>03 — Drawing & Revision Control</h4>

                <div className="configuration-form-grid">
                  <label>
                    Drawing Number *
                    <input
                      value={form.drawingNumber}
                      onChange={(event) =>
                        updateField('drawingNumber', event.target.value)
                      }
                      placeholder="Enter drawing number"
                    />
                  </label>

                  <label>
                    Drawing Revision
                    <input
                      value={form.drawingRevision}
                      onChange={(event) =>
                        updateField('drawingRevision', event.target.value)
                      }
                      placeholder="e.g. Rev C"
                    />
                  </label>

                  <label>
                    Configuration Revision
                    <input
                      value={form.configurationRevision}
                      onChange={(event) =>
                        updateField(
                          'configurationRevision',
                          event.target.value,
                        )
                      }
                      placeholder="e.g. A"
                    />
                  </label>
                </div>
              </div>

              <div className="configuration-form-section">
                <h4>04 — Manufacturing & Quality Requirements</h4>

                <div className="configuration-form-grid">
                  <label className="configuration-full-width">
                    Manufacturing Process *
                    <textarea
                      value={form.manufacturingProcess}
                      onChange={(event) =>
                        updateField(
                          'manufacturingProcess',
                          event.target.value,
                        )
                      }
                      placeholder="e.g. CNC turning, 5-axis milling, grinding..."
                      rows={2}
                    />
                  </label>

                  <label className="configuration-full-width">
                    Special Processes
                    <textarea
                      value={form.specialProcess}
                      onChange={(event) =>
                        updateField('specialProcess', event.target.value)
                      }
                      placeholder="e.g. Heat treatment, anodizing, passivation..."
                      rows={2}
                    />
                  </label>

                  <label className="configuration-full-width">
                    Inspection Requirements
                    <textarea
                      value={form.inspectionRequirements}
                      onChange={(event) =>
                        updateField(
                          'inspectionRequirements',
                          event.target.value,
                        )
                      }
                      placeholder="Dimensional inspection, FAI, testing and certificates..."
                      rows={2}
                    />
                  </label>

                  <label className="configuration-full-width">
                    Engineering Remarks
                    <textarea
                      value={form.remarks}
                      onChange={(event) =>
                        updateField('remarks', event.target.value)
                      }
                      placeholder="Additional engineering notes..."
                      rows={2}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="configuration-modal-footer">
              <button
                type="button"
                className="configuration-cancel-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="configuration-draft-button"
                onClick={() => saveConfiguration('Draft')}
              >
                Save Draft
              </button>
              <button
                type="button"
                className="configuration-primary-button"
                onClick={() => saveConfiguration('Under Review')}
              >
                Submit for Review
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
