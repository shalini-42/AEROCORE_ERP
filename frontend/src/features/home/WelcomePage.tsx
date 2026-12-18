
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Cog,
  Factory,
  Gauge,
  Layers,
  Menu,
  PackageCheck,
  ShieldCheck,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import './WelcomePage.css'

const capabilities = [
  {
    icon: ClipboardCheck,
    number: '01',
    title: 'Commercial Management',
    description:
      'Manage customer enquiries, quotations, purchase orders and configuration control through a connected workflow.',
    tag: 'ORDER MANAGEMENT',
  },
  {
    icon: Layers,
    number: '02',
    title: 'Engineering & Planning',
    description:
      'Coordinate engineering tasks, part masters, technical reviews, BOM structures and manufacturing routing.',
    tag: 'ENGINEERING',
  },
  {
    icon: Boxes,
    number: '03',
    title: 'Procurement & Inventory',
    description:
      'Connect material requirements, procurement activities, goods receipts, stock availability and material issues.',
    tag: 'SUPPLY CHAIN',
  },
  {
    icon: Cog,
    number: '04',
    title: 'Production Management',
    description:
      'Organize work orders, production activities, machining operations and manufacturing progress.',
    tag: 'OPERATIONS',
  },
  {
    icon: ShieldCheck,
    number: '05',
    title: 'Quality Assurance',
    description:
      'Support inspection workflows, non-conformance reporting, corrective actions and quality control.',
    tag: 'QUALITY',
  },
  {
    icon: PackageCheck,
    number: '06',
    title: 'Dispatch & Delivery',
    description:
      'Coordinate finished goods, dispatch preparation, packing and shipment tracking.',
    tag: 'DELIVERY',
  },
]

const workflow = [
  { number: '01', title: 'Customer Enquiry', subtitle: 'RFQ & Proposal' },
  { number: '02', title: 'Engineering', subtitle: 'Review & Configuration' },
  { number: '03', title: 'Procurement', subtitle: 'Materials & Suppliers' },
  { number: '04', title: 'Manufacturing', subtitle: 'Production & Assembly' },
  { number: '05', title: 'Quality', subtitle: 'Inspection & Approval' },
  { number: '06', title: 'Delivery', subtitle: 'Packing & Dispatch' },
]

const highlights = [
  {
    icon: Gauge,
    title: 'Operational visibility',
    text: 'Bring manufacturing activities into a structured operational workspace.',
  },
  {
    icon: ShieldCheck,
    title: 'Quality-focused workflows',
    text: 'Keep inspection, non-conformance and corrective action processes organized.',
  },
  {
    icon: Activity,
    title: 'Connected processes',
    text: 'Follow the relationship between orders, engineering, materials and production.',
  },
]

function WelcomePage() {
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  return (
    <main className="welcome-page">
      <header className="welcome-header">
        <div className="welcome-header__inner">
          <Link
            to="/welcome"
            className="welcome-brand"
            aria-label="AEROCORE ERP home"
            onClick={closeMenu}
          >
            <span className="welcome-brand__mark">
              <Factory size={24} strokeWidth={1.8} />
            </span>
            <span className="welcome-brand__text">
              <strong>AEROCORE</strong>
              <small>MANUFACTURING ERP</small>
            </span>
          </Link>

          <button
            className="welcome-menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>

          <nav
            className={`welcome-nav ${menuOpen ? 'welcome-nav--open' : ''}`}
            aria-label="Main navigation"
          >
            <a href="#platform" onClick={closeMenu}>Platform</a>
            <a href="#capabilities" onClick={closeMenu}>Capabilities</a>
            <a href="#workflow" onClick={closeMenu}>Workflow</a>
            <a href="#about" onClick={closeMenu}>About</a>
            <Link
              to="/login"
              className="welcome-nav__login"
              onClick={closeMenu}
            >
              Sign in <ArrowUpRight size={15} />
            </Link>
          </nav>
        </div>
      </header>

      <section className="welcome-hero" id="platform">
        <div className="welcome-hero__grid" />

        <div className="welcome-container welcome-hero__inner">
          <div className="welcome-hero__content">
            <div className="welcome-eyebrow">
              <span className="welcome-eyebrow__dot" />
              AEROSPACE MANUFACTURING MANAGEMENT
            </div>

            <h1>
              Precision in
              <span> Every Process.</span>
              Excellence in
              <span> Every Part.</span>
            </h1>

            <p className="welcome-hero__description">
              A connected manufacturing management platform designed to
              organize engineering, procurement, production and quality
              workflows in one professional workspace.
            </p>

            <div className="welcome-hero__actions">
              <Link to="/login" className="welcome-button welcome-button--primary">
                Access ERP Workspace
                <ArrowRight size={18} />
              </Link>

              <a href="#capabilities" className="welcome-button welcome-button--outline">
                Explore Platform
                <ChevronRight size={17} />
              </a>
            </div>

            <div className="welcome-hero__trust">
              <span><CheckCircle2 size={16} /> Engineering-focused</span>
              <span><CheckCircle2 size={16} /> Quality-oriented</span>
              <span><CheckCircle2 size={16} /> Connected workflows</span>
            </div>
          </div>

          <div className="welcome-hero__visual">
            <div className="welcome-visual__topline">
              <span>MANUFACTURING OVERVIEW</span>
              <span className="welcome-live">
                <i /> WORKSPACE CONCEPT
              </span>
            </div>

            <div className="welcome-visual__main">
              <div className="welcome-blueprint">
                <div className="welcome-blueprint__crosshair">
                  <span />
                  <span />
                </div>
                <div className="welcome-blueprint__rings">
                  <div className="welcome-blueprint__ring welcome-blueprint__ring--outer" />
                  <div className="welcome-blueprint__ring welcome-blueprint__ring--middle" />
                  <div className="welcome-blueprint__ring welcome-blueprint__ring--inner" />
                  <div className="welcome-blueprint__center">
                    <Cog size={53} strokeWidth={1.1} />
                  </div>
                </div>
                <span className="welcome-blueprint__label">ENGINEERING PRECISION</span>
                <span className="welcome-blueprint__coordinate">AC / 01</span>
              </div>

              <div className="welcome-visual__side">
                <div className="welcome-mini-card">
                  <span className="welcome-mini-card__icon"><Factory size={18} /></span>
                  <div>
                    <small>MANUFACTURING</small>
                    <strong>Production Control</strong>
                  </div>
                  <ArrowUpRight size={16} />
                </div>

                <div className="welcome-mini-card">
                  <span className="welcome-mini-card__icon"><ShieldCheck size={18} /></span>
                  <div>
                    <small>QUALITY SYSTEM</small>
                    <strong>Inspection Control</strong>
                  </div>
                  <ArrowUpRight size={16} />
                </div>

                <div className="welcome-mini-card">
                  <span className="welcome-mini-card__icon"><Boxes size={18} /></span>
                  <div>
                    <small>MATERIAL CONTROL</small>
                    <strong>Inventory Operations</strong>
                  </div>
                  <ArrowUpRight size={16} />
                </div>
              </div>
            </div>

            <div className="welcome-visual__footer">
              <span>ENGINEERING</span>
              <span>PRECISION</span>
              <span>TRACEABILITY</span>
              <span>QUALITY</span>
            </div>
          </div>
        </div>

        <div className="welcome-hero__bottom">
          <span>BUILT FOR CONNECTED MANUFACTURING</span>
          <span>SCROLL TO EXPLORE ↓</span>
        </div>
      </section>

      <section className="welcome-intro" id="about">
        <div className="welcome-container welcome-intro__inner">
          <div className="welcome-section-label">
            <span>01 / THE PLATFORM</span>
            <span className="welcome-section-line" />
          </div>

          <div className="welcome-intro__content">
            <h2>
              One connected platform.
              <span> A clearer manufacturing workflow.</span>
            </h2>
            <p>
              AEROCORE ERP brings key manufacturing functions into a unified
              workspace. From customer requirements and engineering planning
              to production, inspection and dispatch, each stage has a
              structured place in the operational process.
            </p>
          </div>
        </div>

        <div className="welcome-container welcome-highlights">
          {highlights.map((item) => {
            const Icon = item.icon
            return (
              <article className="welcome-highlight" key={item.title}>
                <div className="welcome-highlight__icon"><Icon size={23} /></div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            )
          })}
        </div>
      </section>

      <section className="welcome-capabilities" id="capabilities">
        <div className="welcome-container">
          <div className="welcome-section-label">
            <span>02 / PLATFORM CAPABILITIES</span>
            <span className="welcome-section-line" />
          </div>

          <div className="welcome-section-heading">
            <div>
              <span className="welcome-overline">INTEGRATED OPERATIONS</span>
              <h2>Everything connected.<br /><span>Every process accounted for.</span></h2>
            </div>
            <p>
              A structured environment for the teams and processes involved
              in aerospace manufacturing.
            </p>
          </div>

          <div className="welcome-capability-grid">
            {capabilities.map((item) => {
              const Icon = item.icon
              return (
                <article className="welcome-capability" key={item.number}>
                  <div className="welcome-capability__top">
                    <span className="welcome-capability__icon"><Icon size={23} /></span>
                    <span className="welcome-capability__number">{item.number}</span>
                  </div>
                  <span className="welcome-capability__tag">{item.tag}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <div className="welcome-capability__bottom">
                    <span>PLATFORM MODULE</span>
                    <ArrowUpRight size={17} />
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="welcome-workflow" id="workflow">
        <div className="welcome-container">
          <div className="welcome-section-label welcome-section-label--light">
            <span>03 / MANUFACTURING WORKFLOW</span>
            <span className="welcome-section-line" />
          </div>

          <div className="welcome-workflow__heading">
            <span className="welcome-overline">FROM REQUIREMENT TO DELIVERY</span>
            <h2>
              A structured journey
              <span> through manufacturing.</span>
            </h2>
            <p>
              Follow the key stages of the manufacturing process through a
              connected operational sequence.
            </p>
          </div>

          <div className="welcome-workflow__steps">
            {workflow.map((step, index) => (
              <div className="welcome-workflow__step" key={step.number}>
                <div className="welcome-workflow__node">
                  <span>{step.number}</span>
                  {index !== workflow.length - 1 && (
                    <i className="welcome-workflow__connector" />
                  )}
                </div>
                <h3>{step.title}</h3>
                <p>{step.subtitle}</p>
              </div>
            ))}
          </div>

          <div className="welcome-workflow__note">
            <Zap size={18} />
            <span>
              A connected view of commercial, engineering, supply chain,
              manufacturing and quality activities.
            </span>
          </div>
        </div>
      </section>

      <section className="welcome-quality">
        <div className="welcome-container welcome-quality__inner">
          <div className="welcome-quality__visual">
            <div className="welcome-quality__frame">
              <div className="welcome-quality__corner welcome-quality__corner--tl" />
              <div className="welcome-quality__corner welcome-quality__corner--tr" />
              <div className="welcome-quality__corner welcome-quality__corner--bl" />
              <div className="welcome-quality__corner welcome-quality__corner--br" />
              <div className="welcome-quality__icon"><ShieldCheck size={76} strokeWidth={1} /></div>
              <div className="welcome-quality__rings" />
              <span className="welcome-quality__caption">QUALITY / PRECISION / CONTROL</span>
            </div>
          </div>

          <div className="welcome-quality__content">
            <span className="welcome-overline">QUALITY AT EVERY STAGE</span>
            <h2>
              Built around
              <span> manufacturing discipline.</span>
            </h2>
            <p>
              Quality is an essential part of the manufacturing journey.
              Organize inspection activities, non-conformance records,
              corrective actions and quality-related decisions in a
              dedicated workspace.
            </p>

            <ul>
              <li><CheckCircle2 size={18} /> Inspection workflow visibility</li>
              <li><CheckCircle2 size={18} /> Non-conformance management</li>
              <li><CheckCircle2 size={18} /> Corrective action tracking</li>
              <li><CheckCircle2 size={18} /> Manufacturing quality records</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="welcome-cta">
        <div className="welcome-container welcome-cta__inner">
          <div className="welcome-cta__decoration"><Wrench size={155} strokeWidth={0.6} /></div>
          <div className="welcome-cta__content">
            <span className="welcome-overline">AEROCORE ERP WORKSPACE</span>
            <h2>
              Bring your manufacturing
              <span> operations together.</span>
            </h2>
            <p>
              Enter your AEROCORE workspace to access the available
              manufacturing modules and operational tools.
            </p>
            <Link to="/login" className="welcome-button welcome-button--light">
              Sign in to AEROCORE
              <ArrowRight size={18} />
            </Link>
          </div>
          <div className="welcome-cta__side">
            <span>ENGINEERING</span>
            <span>MANUFACTURING</span>
            <span>QUALITY</span>
            <span>DELIVERY</span>
          </div>
        </div>
      </section>

      <footer className="welcome-footer">
        <div className="welcome-container">
          <div className="welcome-footer__main">
            <Link to="/welcome" className="welcome-brand welcome-brand--footer">
              <span className="welcome-brand__mark">
                <Factory size={24} />
              </span>
              <span className="welcome-brand__text">
                <strong>AEROCORE</strong>
                <small>MANUFACTURING ERP</small>
              </span>
            </Link>

            <p>
              A connected workspace for aerospace manufacturing
              management and operational workflows.
            </p>

            <Link to="/login" className="welcome-footer__login">
              Access workspace <ArrowUpRight size={16} />
            </Link>
          </div>

          <div className="welcome-footer__bottom">
            <span>© {new Date().getFullYear()} AEROCORE ERP. All rights reserved.</span>
            <span>PRECISION IN EVERY PROCESS.</span>
          </div>
        </div>
      </footer>
    </main>
  )
}

export default WelcomePage
