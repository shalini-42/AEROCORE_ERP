
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  PencilRuler,
  GitBranch,
  ClipboardCheck,
  History,
  ShieldCheck,
  Settings2,
} from 'lucide-react'
import './EngineeringPage.css'

const engineeringModules = [
  {
    title: 'Part Master',
    description: 'Register aerospace components, part numbers and specifications.',
    icon: FileText,
    path: 'part-master',
    status: 'Master Data',
  },
  {
    title: 'Drawing Management',
    description: 'Upload, review and control technical drawings and CAD documents.',
    icon: PencilRuler,
    path: 'drawings',
    status: 'Document Control',
  },
  {
  title: 'Customer Technical Review',
  description: 'Assess customer RFQs, engineering feasibility and manufacturing capability.',
  icon: ClipboardCheck,
  path: 'technical-review',
  status: 'Feasibility Assessment',
},
{
  title: 'Configuration Management',
  description:
    'Control component specifications, configuration revisions and engineering approvals.',
  icon: Settings2,
  path: 'configurations',
  status: 'Product Configuration',
},
  {
    title: 'Design Review',
    description: 'Manage technical reviews, comments and engineering approvals.',
    icon: ClipboardCheck,
    path: 'design-reviews',
    status: 'Approval Workflow',
  },
  {
    title: 'Revision Control',
    description: 'Track drawing revisions and engineering change history.',
    icon: History,
    path: 'revisions',
    status: 'Change Management',
  },
  {
    title: 'Engineering BOM',
    description: 'Define component structures, materials and specifications.',
    icon: GitBranch,
    path: 'engineering-bom',
    status: 'Product Structure',
  },
  {
    title: 'Technical Approvals',
    description: 'Review and approve engineering documents before production.',
    icon: ShieldCheck,
    path: 'approvals',
    status: 'Controlled Release',
  },
]

export function EngineeringPage() {
  return (
    <div className="engineering-page">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">ENGINEERING OPERATIONS</span>
          <h2>Engineering Management</h2>
          <p>Control aerospace component designs, drawings, revisions and technical approvals.</p>
        </div>

        <Link to="/dashboard" className="secondary-button">
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>
      </div>

      <section className="engineering-overview">
        <div>
          <span className="eyebrow">ENGINEERING WORKSPACE</span>
          <h3>Technical Document Control</h3>
          <p>
            Manage engineering information with controlled revisions,
            review history and production-release approvals.
          </p>
        </div>
        <div className="engineering-overview-icon">
          <PencilRuler size={42} />
        </div>
      </section>

      <div className="section-heading">
        <div>
          <h3>Engineering Workflows</h3>
          <p>Select a function to open its dedicated workspace.</p>
        </div>
        <span className="module-count">08 WORKFLOWS</span>
      </div>

      <section className="engineering-grid">
        {engineeringModules.map((module) => {
          const Icon = module.icon

          return (
            <Link
              key={module.path}
              to={`/engineering/${module.path}`}
              className="engineering-card"
            >
              <div className="engineering-card-top">
                <div className="engineering-card-icon">
                  <Icon size={23} />
                </div>
                <ArrowUpRightIcon />
              </div>

              <span className="engineering-status">{module.status}</span>
              <h4>{module.title}</h4>
              <p>{module.description}</p>

              <div className="engineering-card-footer">
                <span>Open workspace</span>
                <ArrowRight size={16} />
              </div>
            </Link>
          )
        })}
      </section>

      <div className="engineering-note">
        <ShieldCheck size={19} />
        <p>
          Engineering records should retain revision history and approval
          evidence. Production should use only the currently released documents.
        </p>
      </div>
    </div>
  )
}

function ArrowUpRightIcon() {
  return <ArrowRight size={18} className="engineering-arrow" />
}
