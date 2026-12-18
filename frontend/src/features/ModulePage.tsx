
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Construction } from 'lucide-react'
import './ModulePage.css'

const moduleDetails: Record<string, { title: string; description: string; features: string[] }> = {
  engineering: {
    title: 'Engineering Management',
    description: 'Manage aerospace component engineering and technical documentation.',
    features: ['Part Master', 'CAD Drawing Management', 'Design Reviews', 'Revision Control', 'Engineering Change Requests'],
  },
  bom: {
    title: 'BOM & Process Routing',
    description: 'Define materials, assemblies and manufacturing operation sequences.',
    features: ['Bill of Materials', 'Material Specifications', 'Process Routing', 'Work Instructions', 'Route Card Management'],
  },
  procurement: {
    title: 'Procurement Management',
    description: 'Manage suppliers, purchase requisitions and material purchasing.',
    features: ['Supplier Management', 'Purchase Requisitions', 'Purchase Orders', 'Supplier Evaluation'],
  },
  inventory: {
    title: 'Inventory Management',
    description: 'Control raw materials, stock movements and batch traceability.',
    features: ['Raw Material Register', 'Batch & Lot Tracking', 'Stock Movements', 'Material Certificates'],
  },
  production: {
    title: 'Production Management',
    description: 'Plan and monitor aerospace component manufacturing operations.',
    features: ['Production Planning', 'Work Orders', 'CNC Operations', 'Machine Scheduling', 'Operator Tracking'],
  },
  quality: {
    title: 'Quality Management',
    description: 'Manage inspection, quality assurance and non-conformance processes.',
    features: ['Incoming Inspection', 'In-process Inspection', 'First Article Inspection', 'NCR Management', 'Corrective Actions'],
  },
  dispatch: {
    title: 'Dispatch Management',
    description: 'Control final release, packaging and aerospace customer delivery.',
    features: ['Final Inspection Release', 'Packing List', 'Certificate of Conformance', 'Delivery Tracking'],
  },
}

export function ModulePage() {
  const { moduleId } = useParams()
  const module = moduleId ? moduleDetails[moduleId] : undefined

  if (!module) {
    return (
      <div className="empty-module">
        <h2>Module not found</h2>
        <Link to="/dashboard" className="primary-button">Back to Dashboard</Link>
      </div>
    )
  }

  return (
    <div className="module-workspace">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">MANUFACTURING WORKSPACE</span>
          <h2>{module.title}</h2>
          <p>{module.description}</p>
        </div>
        <Link to="/dashboard" className="secondary-button">
          <ArrowLeft size={17} /> Dashboard
        </Link>
      </div>

      <div className="module-intro">
        <div className="intro-icon"><Construction size={30} /></div>
        <div>
          <h3>Workspace foundation</h3>
          <p>
            This module is prepared for detailed screens, operational records,
            approvals and backend integration.
          </p>
        </div>
      </div>

      <h3 className="workspace-heading">Module Features</h3>

      <div className="feature-grid">
        {module.features.map((feature, index) => (
          <div className="feature-card" key={feature}>
            <span className="feature-number">{String(index + 1).padStart(2, '0')}</span>
            <strong>{feature}</strong>
            <span className="feature-status">Planned workspace</span>
          </div>
        ))}
      </div>
    </div>
  )
}
