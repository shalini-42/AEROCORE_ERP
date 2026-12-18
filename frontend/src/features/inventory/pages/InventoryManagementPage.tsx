
import { useMemo, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import './InventoryManagementPage.css'
import { useDialog } from '../../../components/dialogs/DialogProvider'

type Unit = 'Peenya' | 'Hebbal' | 'Devanahalli'
type ItemType = 'Raw Material' | 'Bought-out Item'
type CheckStatus = 'Checked' | 'Shortage' | 'Reserved'
type PRStatus = 'Draft' | 'Submitted' | 'Cancelled'

interface WorkOrder {
  id: string
  customer: string
  customerPONumber: string
  partNumber: string
  componentName: string
  drawingRevision: string
  plannedQuantity: number
  unit: Unit
  priority: string
  status: string
  targetCompletionDate: string
}

interface BOMItem {
  id: string
  itemType?: ItemType
  itemCode: string
  description: string
  materialGrade: string
  specification: string
  quantityPerUnit: number
  unitOfMeasure: string
  scrapPercentage?: number
}

interface BOMRecord {
  id: string
  workOrderId: string
  partNumber: string
  componentName: string
  revision?: string
  unit: Unit
  status: string
  items: BOMItem[]
}

interface InventoryItem {
  id: string
  itemCode: string
  description: string
  itemType: ItemType
  materialGrade: string
  specification: string
  unitOfMeasure: string
  unit: Unit
  totalQuantity: number
  reservedQuantity: number
  rejectedQuantity: number
  minimumStock: number
  location: string
  updatedAt: string
}

interface MaterialCheckLine {
  itemType?: ItemType
  itemCode: string
  description: string
  materialGrade: string
  specification: string
  required: number
  available: number
  reserved: number
  shortage: number
  unitOfMeasure: string
}

interface MaterialCheck {
  id: string
  workOrderId: string
  partNumber: string
  componentName: string
  unit: Unit
  orderQuantity: number
  status: CheckStatus
  checkedAt: string
  lines: MaterialCheckLine[]
}

interface PurchaseRequisition {
  id: string
  materialCheckId: string
  workOrderId: string
  itemType?: ItemType
  itemCode: string
  description: string
  materialGrade: string
  specification: string
  quantity: number
  unitOfMeasure: string
  unit: Unit
  status: PRStatus
  createdAt: string
}

interface MaterialIssueNote {
  id: string
  materialCheckId: string
  workOrderId: string
  partNumber: string
  componentName: string
  unit: Unit
  lines: {
    itemCode: string
    description: string
    materialGrade: string
    specification: string
    quantity: number
    unitOfMeasure: string
  }[]
  issuedBy: string
  issuedAt: string
  status: 'Issued'
}

const STOCK_KEY = 'aerocore_inventory_items'
const CHECK_KEY = 'aerocore_material_checks'
const PR_KEY = 'aerocore_purchase_requisitions'
const WO_KEY = 'aerocore_work_orders'
const BOM_KEY = 'aerocore_bom_records'
const ISSUE_KEY = 'aerocore_material_issues'

const units: Unit[] = ['Peenya', 'Hebbal', 'Devanahalli']

const readStorage = <T,>(key: string): T[] => {
  try {
    const value = localStorage.getItem(key)
    return value ? (JSON.parse(value) as T[]) : []
  } catch {
    return []
  }
}

const writeStorage = <T,>(key: string, value: T[]) => {
  localStorage.setItem(key, JSON.stringify(value))
}

const makeId = (prefix: string) =>
  `${prefix}-${new Date().getFullYear()}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)
    .toUpperCase()}`

const formatDate = (value: string) => {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN')
}

const usableStock = (item: InventoryItem) =>
  Math.max(
    0,
    item.totalQuantity - item.reservedQuantity - item.rejectedQuantity,
  )

const normalizeRevision = (revision?: string) =>
  (revision ?? '')
    .trim()
    .replace(/^revision\s*/i, '')
    .replace(/^rev\.?\s*/i, '')
    .trim()

const getLatestApprovedBOM = (
  records: BOMRecord[],
  workOrderId: string,
) =>
  records
    .filter(
      (item) =>
        item.workOrderId === workOrderId &&
        item.status === 'Approved',
    )
    .sort((a, b) =>
      normalizeRevision(b.revision).localeCompare(
        normalizeRevision(a.revision),
        undefined,
        { numeric: true, sensitivity: 'base' },
      ),
    )[0]

const normalizeSpecification = (value: string) => {
  const normalized = value.trim().toLowerCase()

  const approvedEquivalences: Record<string, string> = {
    'astm b221': 'astm b221',
    'astm b221 (verify product form)': 'astm b221',
    'nas standard, verify against approved drawing':
      'nas standard approved drawing',
    'approved drawing / nas standard':
      'nas standard approved drawing',
  }

  return approvedEquivalences[normalized] ?? normalized
}

const matchesMaterial = (
  stock: InventoryItem,
  line: Pick<
    MaterialCheckLine,
    | 'itemType'
    | 'itemCode'
    | 'materialGrade'
    | 'specification'
    | 'unitOfMeasure'
  >,
  unit: Unit,
) =>
  stock.unit === unit &&
  (!line.itemType || stock.itemType === line.itemType) &&
  stock.itemCode.trim().toLowerCase() ===
    line.itemCode.trim().toLowerCase() &&
  stock.materialGrade.trim().toLowerCase() ===
    line.materialGrade.trim().toLowerCase() &&
  normalizeSpecification(stock.specification) ===
    normalizeSpecification(line.specification) &&
  stock.unitOfMeasure.trim().toLowerCase() ===
    line.unitOfMeasure.trim().toLowerCase()

export function InventoryManagementPage() {
  const { showMessage } = useDialog()
  const showInventoryMessage = (message: string) => {
  const isSuccess = /successfully|created\./i.test(message)

  showMessage({
    type: isSuccess ? 'success' : 'warning',
    title: isSuccess ? 'Success' : 'Inventory Notification',
    message,
  })
}
  const [inventory, setInventory] = useState<InventoryItem[]>(
    () => readStorage<InventoryItem>(STOCK_KEY),
  )

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(
    () => readStorage<WorkOrder>(WO_KEY),
  )

  const [boms, setBoms] = useState<BOMRecord[]>(
    () => readStorage<BOMRecord>(BOM_KEY),
  )

  const [checks, setChecks] = useState<MaterialCheck[]>(
    () => readStorage<MaterialCheck>(CHECK_KEY),
  )

  const [requisitions, setRequisitions] = useState<PurchaseRequisition[]>(
    () => readStorage<PurchaseRequisition>(PR_KEY),
  )

  const [issues, setIssues] = useState<MaterialIssueNote[]>(
    () => readStorage<MaterialIssueNote>(ISSUE_KEY),
  )

  const [activeTab, setActiveTab] = useState<
    'stock' | 'verification' | 'requisitions' | 'issues'
  >('stock')

  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState('All Units')
  const [showStockForm, setShowStockForm] = useState(false)
  const [showVerifyForm, setShowVerifyForm] = useState(false)
  const [selectedCheck, setSelectedCheck] = useState<MaterialCheck | null>(
    null,
  )

  const [stockForm, setStockForm] = useState({
    itemCode: '',
    description: '',
    itemType: 'Raw Material' as ItemType,
    materialGrade: '',
    specification: '',
    unitOfMeasure: 'Kg',
    unit: 'Peenya' as Unit,
    totalQuantity: '',
    minimumStock: '0',
    location: '',
  })

  const [verifyWorkOrderId, setVerifyWorkOrderId] = useState('')

  const saveInventory = (value: InventoryItem[]) => {
    setInventory(value)
    writeStorage(STOCK_KEY, value)
  }

  const saveChecks = (value: MaterialCheck[]) => {
    setChecks(value)
    writeStorage(CHECK_KEY, value)
  }

  const savePRs = (value: PurchaseRequisition[]) => {
    setRequisitions(value)
    writeStorage(PR_KEY, value)
  }

  const refreshData = () => {
    setInventory(readStorage<InventoryItem>(STOCK_KEY))
    setWorkOrders(readStorage<WorkOrder>(WO_KEY))
    setBoms(readStorage<BOMRecord>(BOM_KEY))
    setChecks(readStorage<MaterialCheck>(CHECK_KEY))
    setRequisitions(readStorage<PurchaseRequisition>(PR_KEY))
    setIssues(readStorage<MaterialIssueNote>(ISSUE_KEY))
    setSelectedCheck(null)
  }

  const filteredInventory = useMemo(() => {
    const query = search.trim().toLowerCase()

    return inventory.filter((item) => {
      const searchableFields = [
        item.itemCode,
        item.description,
        item.itemType,
        item.materialGrade,
        item.specification,
        item.unit,
        item.unitOfMeasure,
        item.location,
      ]

      const matchesSearch =
        !query ||
        searchableFields.some((value) =>
          String(value ?? '').toLowerCase().includes(query),
        )

      const matchesUnit =
        unitFilter === 'All Units' || item.unit === unitFilter

      return matchesSearch && matchesUnit
    })
  }, [inventory, search, unitFilter])

  const availableWorkOrders = useMemo(() => {
    return workOrders.filter((wo) => {
      const bom = getLatestApprovedBOM(boms, wo.id)

      return (
        wo.status === 'Released' &&
        !!bom &&
        Array.isArray(bom.items) &&
        bom.items.length > 0
      )
    })
  }, [workOrders, boms])

  const totalUsableStock = inventory.reduce(
    (sum, item) => sum + usableStock(item),
    0,
  )

  const lowStockCount = inventory.filter(
    (item) => usableStock(item) <= item.minimumStock,
  ).length

  const reservedStock = inventory.reduce(
    (sum, item) => sum + item.reservedQuantity,
    0,
  )

  const shortageCount = checks.filter(
    (check) => check.status === 'Shortage',
  ).length

  const getStockStatus = (item: InventoryItem) => {
    const available = usableStock(item)

    if (available <= 0) return 'Out of Stock'
    if (available <= item.minimumStock) return 'Low Stock'
    return 'Available'
  }

  const addInventoryItem = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const quantity = Number(stockForm.totalQuantity)
    const minimum = Number(stockForm.minimumStock)

    if (
      !stockForm.itemCode.trim() ||
      !stockForm.description.trim() ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(minimum) ||
      minimum < 0
    ) {
      showInventoryMessage('Enter a valid item code, description and stock quantity.')
      return
    }

    const duplicate = inventory.some(
      (item) =>
        item.itemCode.toLowerCase() ===
          stockForm.itemCode.trim().toLowerCase() &&
        item.materialGrade.toLowerCase() ===
          stockForm.materialGrade.trim().toLowerCase() &&
        item.specification.toLowerCase() ===
          stockForm.specification.trim().toLowerCase() &&
        item.unit === stockForm.unit &&
        item.unitOfMeasure.toLowerCase() ===
          stockForm.unitOfMeasure.toLowerCase(),
    )

    if (duplicate) {
      showInventoryMessage(
        'This material already exists for the selected unit. Add stock to the existing item instead.',
      )
      return
    }

    const newItem: InventoryItem = {
      id: makeId('AERO-STK'),
      itemCode: stockForm.itemCode.trim(),
      description: stockForm.description.trim(),
      itemType: stockForm.itemType,
      materialGrade: stockForm.materialGrade.trim(),
      specification: stockForm.specification.trim(),
      unitOfMeasure: stockForm.unitOfMeasure,
      unit: stockForm.unit,
      totalQuantity: quantity,
      reservedQuantity: 0,
      rejectedQuantity: 0,
      minimumStock: minimum,
      location: stockForm.location.trim(),
      updatedAt: new Date().toISOString(),
    }

    saveInventory([...inventory, newItem])
    setShowStockForm(false)

    setStockForm({
      itemCode: '',
      description: '',
      itemType: 'Raw Material',
      materialGrade: '',
      specification: '',
      unitOfMeasure: 'Kg',
      unit: 'Peenya',
      totalQuantity: '',
      minimumStock: '0',
      location: '',
    })
  }

  const verifyMaterials = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const wo = workOrders.find((item) => item.id === verifyWorkOrderId)

    if (!wo || wo.status !== 'Released') {
      showInventoryMessage('Select a released Work Order.')
      return
    }

    const latestBOMs = readStorage<BOMRecord>(BOM_KEY)
    const bom = getLatestApprovedBOM(latestBOMs, wo.id)

    if (!bom || !bom.items?.length) {
      showInventoryMessage('An approved BOM with material items is required.')
      return
    }

    if (bom.items.some((item) => !item.itemType)) {
      showInventoryMessage(
        'One or more BOM items have no Item Type. Correct the BOM classification before material verification.',
      )
      return
    }

    const latestChecks = readStorage<MaterialCheck>(CHECK_KEY)
    const latestIssues = readStorage<MaterialIssueNote>(ISSUE_KEY)

    const existingReserved = latestChecks.some(
      (check) =>
        check.workOrderId === wo.id && check.status === 'Reserved',
    )

    if (
      existingReserved ||
      latestIssues.some((issue) => issue.workOrderId === wo.id)
    ) {
      showInventoryMessage(
        'Materials have already been reserved or issued for this Work Order.',
      )
      return
    }

    const latestInventory = readStorage<InventoryItem>(STOCK_KEY)

    const lines: MaterialCheckLine[] = bom.items.map((bomItem) => {
      const scrap = Math.max(0, Number(bomItem.scrapPercentage ?? 0))

      const required = Number(
        (
          bomItem.quantityPerUnit *
          wo.plannedQuantity *
          (1 + scrap / 100)
        ).toFixed(4),
      )

      const available = latestInventory
        .filter((stock) => matchesMaterial(stock, bomItem, wo.unit))
        .reduce((sum, stock) => sum + usableStock(stock), 0)

      const shortage = Math.max(
        0,
        Number((required - available).toFixed(4)),
      )

      return {
        itemType: bomItem.itemType,
        itemCode: bomItem.itemCode,
        description: bomItem.description,
        materialGrade: bomItem.materialGrade,
        specification: bomItem.specification,
        required,
        available,
        reserved: 0,
        shortage,
        unitOfMeasure: bomItem.unitOfMeasure,
      }
    })

    const hasShortage = lines.some((line) => line.shortage > 0)

    const check: MaterialCheck = {
      id: makeId('AERO-MAT'),
      workOrderId: wo.id,
      partNumber: wo.partNumber,
      componentName: wo.componentName,
      unit: wo.unit,
      orderQuantity: wo.plannedQuantity,
      status: hasShortage ? 'Shortage' : 'Checked',
      checkedAt: new Date().toISOString(),
      lines,
    }

    saveChecks([...latestChecks, check])
    setShowVerifyForm(false)
    setVerifyWorkOrderId('')
    setSelectedCheck(check)
  }

  const reserveMaterials = (check: MaterialCheck) => {
    if (check.status !== 'Checked') {
      showInventoryMessage('Only a fully available material check can be reserved.')
      return
    }

    const latestChecks = readStorage<MaterialCheck>(CHECK_KEY)
    const latestInventory = readStorage<InventoryItem>(STOCK_KEY)
    const latestIssues = readStorage<MaterialIssueNote>(ISSUE_KEY)

    if (
      latestIssues.some((issue) => issue.workOrderId === check.workOrderId) ||
      latestChecks.some(
        (item) =>
          item.workOrderId === check.workOrderId &&
          item.id !== check.id &&
          item.status === 'Reserved',
      )
    ) {
      showInventoryMessage('This Work Order already has a reservation or issued MIN.')
      return
    }

    const currentCheck = latestChecks.find(
      (item) => item.id === check.id,
    )

    if (!currentCheck || currentCheck.status !== 'Checked') {
      showInventoryMessage(
        'This material check is no longer available for reservation. Refresh the page.',
      )
      return
    }

    const allocations: {
      stockId: string
      quantity: number
      lineIndex: number
    }[] = []

    for (
      let index = 0;
      index < currentCheck.lines.length;
      index += 1
    ) {
      const line = currentCheck.lines[index]
      let remaining = line.required

      const matchingStock = latestInventory.filter((stock) =>
        matchesMaterial(stock, line, currentCheck.unit),
      )

      const currentAvailable = matchingStock.reduce(
        (sum, stock) => sum + usableStock(stock),
        0,
      )

      if (currentAvailable < line.required) {
        showInventoryMessage(
          `Insufficient stock for ${line.itemCode}. Required: ${line.required}; available: ${currentAvailable}. Re-run material verification.`,
        )
        return
      }

      for (const stock of matchingStock) {
        const allocation = Math.min(
          remaining,
          usableStock(stock),
        )

        if (allocation > 0) {
          allocations.push({
            stockId: stock.id,
            quantity: allocation,
            lineIndex: index,
          })

          remaining = Number(
            (remaining - allocation).toFixed(4),
          )
        }

        if (remaining <= 0) break
      }

      if (remaining > 0) {
        showInventoryMessage(`Unable to allocate the full quantity for ${line.itemCode}.`)
        return
      }
    }

    const updatedInventory = latestInventory.map((stock) => {
      const allocated = allocations
        .filter((allocation) => allocation.stockId === stock.id)
        .reduce((sum, allocation) => sum + allocation.quantity, 0)

      return allocated > 0
        ? {
            ...stock,
            reservedQuantity: stock.reservedQuantity + allocated,
            updatedAt: new Date().toISOString(),
          }
        : stock
    })

    const updatedCheck: MaterialCheck = {
      ...currentCheck,
      status: 'Reserved',
      lines: currentCheck.lines.map((line, index) => ({
        ...line,
        reserved: allocations
          .filter((allocation) => allocation.lineIndex === index)
          .reduce(
            (sum, allocation) => sum + allocation.quantity,
            0,
          ),
        shortage: 0,
      })),
    }

    const updatedChecks = latestChecks.map((item) =>
      item.id === check.id ? updatedCheck : item,
    )

    writeStorage(STOCK_KEY, updatedInventory)
    writeStorage(CHECK_KEY, updatedChecks)

    setInventory(updatedInventory)
    setChecks(updatedChecks)
    setSelectedCheck(updatedCheck)

    showInventoryMessage('Materials successfully reserved.')
  }

  const createShortagePRs = (check: MaterialCheck) => {
    if (check.status !== 'Shortage') {
      showInventoryMessage(
        'Purchase Requisitions can only be created for shortage checks.',
      )
      return
    }

    const latestPRs = readStorage<PurchaseRequisition>(PR_KEY)

    if (latestPRs.some((pr) => pr.materialCheckId === check.id)) {
      showInventoryMessage(
        'Purchase Requisitions have already been created for this material check.',
      )
      return
    }

    const shortageLines = check.lines.filter(
      (line) => line.shortage > 0,
    )

    if (!shortageLines.length) {
      showInventoryMessage('There are no shortage quantities to requisition.')
      return
    }

    if (shortageLines.some((line) => !line.itemType)) {
      showInventoryMessage(
        'A shortage line is missing its Item Type. Recheck the BOM classification before creating PRs.',
      )
      return
    }

    const newPRs: PurchaseRequisition[] = shortageLines.map((line) => ({
      id: makeId('AERO-PR'),
      materialCheckId: check.id,
      workOrderId: check.workOrderId,
      itemType: line.itemType,
      itemCode: line.itemCode,
      description: line.description,
      materialGrade: line.materialGrade,
      specification: line.specification,
      quantity: line.shortage,
      unitOfMeasure: line.unitOfMeasure,
      unit: check.unit,
      status: 'Draft',
      createdAt: new Date().toISOString(),
    }))

    const updated = [...latestPRs, ...newPRs]

    savePRs(updated)

    showInventoryMessage(
      `${newPRs.length} shortage Purchase Requisition(s) created.`,
    )
  }

  // Submit exactly one PR record by its original storage-array index.
  // This avoids updating multiple legacy records that share the same ID.
  const submitPR = (originalIndex: number) => {
    const latest = readStorage<PurchaseRequisition>(PR_KEY)

    if (
      originalIndex < 0 ||
      originalIndex >= latest.length
    ) {
      showInventoryMessage(
        'Purchase Requisition not found. Please refresh the page.',
      )
      refreshData()
      return
    }

    const targetPR = latest[originalIndex]

    if (!targetPR || targetPR.status !== 'Draft') {
      showInventoryMessage(
        'This Purchase Requisition is no longer in Draft status.',
      )
      refreshData()
      return
    }

    const updated = latest.map((pr, index) =>
      index === originalIndex
        ? { ...pr, status: 'Submitted' as PRStatus }
        : pr,
    )

    savePRs(updated)
  }

  const issueMaterials = (check: MaterialCheck) => {
    if (check.status !== 'Reserved') {
      showInventoryMessage(
        'Materials must be fully reserved before issuing an MIN.',
      )
      return
    }

    const latestChecks = readStorage<MaterialCheck>(CHECK_KEY)
    const latestInventory = readStorage<InventoryItem>(STOCK_KEY)
    const latestIssues = readStorage<MaterialIssueNote>(ISSUE_KEY)

    if (
      latestIssues.some(
        (issue) =>
          issue.materialCheckId === check.id ||
          issue.workOrderId === check.workOrderId,
      )
    ) {
      showInventoryMessage(
        'An MIN has already been issued for this material check or Work Order.',
      )
      return
    }

    const currentCheck = latestChecks.find(
      (item) => item.id === check.id,
    )

    if (!currentCheck || currentCheck.status !== 'Reserved') {
      showInventoryMessage(
        'This material check is no longer reserved. Refresh the page.',
      )
      return
    }

    const allocations: {
      stockId: string
      quantity: number
    }[] = []

    for (const line of currentCheck.lines) {
      let remaining = line.required

      const matchingStock = latestInventory.filter(
        (stock) =>
          matchesMaterial(stock, line, currentCheck.unit) &&
          stock.reservedQuantity > 0,
      )

      for (const stock of matchingStock) {
        const quantity = Math.min(
          remaining,
          stock.reservedQuantity,
        )

        if (quantity > 0) {
          allocations.push({
            stockId: stock.id,
            quantity,
          })

          remaining = Number(
            (remaining - quantity).toFixed(4),
          )
        }

        if (remaining <= 0) break
      }

      if (remaining > 0) {
        showInventoryMessage(
          `Reserved stock for ${line.itemCode} is insufficient. MIN cannot be issued.`,
        )
        return
      }
    }

    const updatedInventory = latestInventory.map((stock) => {
      const issued = allocations
        .filter((allocation) => allocation.stockId === stock.id)
        .reduce((sum, allocation) => sum + allocation.quantity, 0)

      return issued > 0
        ? {
            ...stock,
            totalQuantity: Math.max(
              0,
              stock.totalQuantity - issued,
            ),
            reservedQuantity: Math.max(
              0,
              stock.reservedQuantity - issued,
            ),
            updatedAt: new Date().toISOString(),
          }
        : stock
    })

    const user = (() => {
      try {
        return JSON.parse(
          localStorage.getItem('aerocore_demo_user') || '{}',
        )
      } catch {
        return {}
      }
    })()

    const min: MaterialIssueNote = {
      id: makeId('AERO-MIN'),
      materialCheckId: currentCheck.id,
      workOrderId: currentCheck.workOrderId,
      partNumber: currentCheck.partNumber,
      componentName: currentCheck.componentName,
      unit: currentCheck.unit,
      lines: currentCheck.lines.map((line) => ({
        itemCode: line.itemCode,
        description: line.description,
        materialGrade: line.materialGrade,
        specification: line.specification,
        quantity: line.required,
        unitOfMeasure: line.unitOfMeasure,
      })),
      issuedBy: user.name || user.email || 'Inventory User',
      issuedAt: new Date().toISOString(),
      status: 'Issued',
    }

    const updatedIssues = [...latestIssues, min]

    writeStorage(STOCK_KEY, updatedInventory)
    writeStorage(ISSUE_KEY, updatedIssues)

    setInventory(updatedInventory)
    setIssues(updatedIssues)

    showInventoryMessage(
      `Material Issue Note ${min.id} issued successfully. Production can now proceed.`,
    )

    setActiveTab('issues')
    setSelectedCheck(null)
  }

  const getBadge = (status: string) => {
    const className = status
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')

    return (
      <span className={`inv-badge inv-badge-${className}`}>
        {status}
      </span>
    )
  }

  return (
    <div className="inventory-management-page">
      <header className="inv-heading">
        <div>
          <span className="inv-eyebrow">
            MATERIALS & WAREHOUSE
          </span>
          <h1>Inventory Management</h1>
          <p>
            Manage material stock, verify BOM requirements and issue
            materials to production.
          </p>
        </div>

        <div className="inv-heading-actions">
          <button
            className="inv-btn inv-btn-light"
            onClick={refreshData}
          >
            <RefreshCw size={16} /> Refresh
          </button>

          <button
            className="inv-btn inv-btn-primary"
            onClick={() => setShowStockForm(true)}
          >
            <Plus size={17} /> Add Inventory
          </button>
        </div>
      </header>

      <section className="inv-stats">
        <article className="inv-stat-card">
          <Boxes size={22} />
          <span>Total Stock Items</span>
          <strong>{inventory.length}</strong>
        </article>

        <article className="inv-stat-card">
          <Package size={22} />
          <span>Usable Stock</span>
          <strong>
            {totalUsableStock.toLocaleString('en-IN')}
          </strong>
        </article>

        <article className="inv-stat-card">
          <ShieldCheck size={22} />
          <span>Reserved Quantity</span>
          <strong>
            {reservedStock.toLocaleString('en-IN')}
          </strong>
        </article>

        <article className="inv-stat-card">
          <AlertTriangle size={22} />
          <span>Low / Out of Stock</span>
          <strong>{lowStockCount}</strong>
        </article>
      </section>

      <nav className="inv-tabs">
        <button
          className={activeTab === 'stock' ? 'active' : ''}
          onClick={() => setActiveTab('stock')}
        >
          <Boxes size={16} /> Stock Register
        </button>

        <button
          className={activeTab === 'verification' ? 'active' : ''}
          onClick={() => setActiveTab('verification')}
        >
          <ClipboardCheck size={16} /> Material Verification
        </button>

        <button
          className={activeTab === 'requisitions' ? 'active' : ''}
          onClick={() => setActiveTab('requisitions')}
        >
          <FileText size={16} /> Purchase Requisitions (
          {requisitions.length})
        </button>

        <button
          className={activeTab === 'issues' ? 'active' : ''}
          onClick={() => setActiveTab('issues')}
        >
          <ShieldCheck size={16} /> Material Issues (
          {issues.length})
        </button>
      </nav>

      {activeTab === 'stock' && (
        <section className="inv-panel">
          <div className="inv-panel-heading">
            <div>
              <h2>Stock Register</h2>
              <p>
                Stock balances are maintained separately for each unit.
              </p>
            </div>

            <span>{filteredInventory.length} items</span>
          </div>

          <div className="inv-filters">
            <div className="inv-search">
              <Search size={17} />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search item code, description or grade..."
              />
            </div>

            <select
              value={unitFilter}
              onChange={(event) => setUnitFilter(event.target.value)}
            >
              <option>All Units</option>
              {units.map((unit) => (
                <option key={unit}>{unit}</option>
              ))}
            </select>
          </div>

          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>Item Code / Description</th>
                  <th>Type</th>
                  <th>Grade / Specification</th>
                  <th>Unit</th>
                  <th>Total</th>
                  <th>Reserved</th>
                  <th>Usable</th>
                  <th>Minimum</th>
                  <th>Status</th>
                  <th>Location</th>
                </tr>
              </thead>

              <tbody>
                {filteredInventory.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.itemCode}</strong>
                      <small>{item.description}</small>
                    </td>

                    <td>{item.itemType}</td>

                    <td>
                      {item.materialGrade || '—'}
                      <small>{item.specification || '—'}</small>
                    </td>

                    <td>{item.unit}</td>
                    <td>{item.totalQuantity} {item.unitOfMeasure}</td>
                    <td>{item.reservedQuantity} {item.unitOfMeasure}</td>

                    <td>
                      <strong>
                        {usableStock(item)} {item.unitOfMeasure}
                      </strong>
                    </td>

                    <td>{item.minimumStock}</td>
                    <td>{getBadge(getStockStatus(item))}</td>
                    <td>{item.location || '—'}</td>
                  </tr>
                ))}

                {filteredInventory.length === 0 && (
                  <tr>
                    <td colSpan={10} className="inv-empty">
                      No inventory records found. Add stock to begin.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'verification' && (
        <section className="inv-panel">
          <div className="inv-panel-heading">
            <div>
              <h2>BOM Material Verification</h2>
              <p>
                Calculate required quantities against usable stock before
                raising a PR.
              </p>
            </div>

            <button
              className="inv-btn inv-btn-primary"
              onClick={() => setShowVerifyForm(true)}
              disabled={availableWorkOrders.length === 0}
            >
              <ClipboardCheck size={16} /> Verify Work Order
            </button>
          </div>

          <div className="inv-rule-note">
            <AlertTriangle size={18} />
            <span>
              Stock is checked first. Reserve available materials when the
              full requirement is met. Purchase Requisitions are created
              only for shortage quantities.
            </span>
          </div>

          <div className="inv-summary-row">
            <span>{checks.length} material checks</span>
            <span>{shortageCount} shortage checks</span>
            <span>
              {checks.filter((check) => check.status === 'Reserved').length}
              {' '}reserved checks
            </span>
          </div>

          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>Check Reference</th>
                  <th>Work Order</th>
                  <th>Part / Component</th>
                  <th>Unit</th>
                  <th>Order Qty</th>
                  <th>Materials</th>
                  <th>Status</th>
                  <th>Checked On</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {[...checks].reverse().map((check) => (
                  <tr key={check.id}>
                    <td><strong>{check.id}</strong></td>
                    <td>{check.workOrderId}</td>

                    <td>
                      {check.partNumber}
                      <small>{check.componentName}</small>
                    </td>

                    <td>{check.unit}</td>
                    <td>{check.orderQuantity}</td>
                    <td>{check.lines.length}</td>
                    <td>{getBadge(check.status)}</td>
                    <td>{formatDate(check.checkedAt)}</td>

                    <td>
                      <button
                        className="inv-action-btn"
                        onClick={() => setSelectedCheck(check)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}

                {checks.length === 0 && (
                  <tr>
                    <td colSpan={9} className="inv-empty">
                      No material checks yet. Verify a released Work Order.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'requisitions' && (
        <section className="inv-panel">
          <div className="inv-panel-heading">
            <div>
              <h2>Purchase Requisitions</h2>
              <p>
                Only the shortage quantity from material verification is
                requisitioned.
              </p>
            </div>

            <span>{requisitions.length} requisitions</span>
          </div>

          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>PR Reference</th>
                  <th>Work Order</th>
                  <th>Item Code / Description</th>
                  <th>Item Type</th>
                  <th>Grade</th>
                  <th>Shortage Qty</th>
                  <th>Unit</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {[...requisitions].reverse().map((pr, index) => {
                  const originalIndex = requisitions.length - 1 - index

                  return (
                    <tr
                      key={`${pr.id}-${pr.itemCode}-${pr.materialCheckId}-${index}`}
                    >
                      <td><strong>{pr.id}</strong></td>
                      <td>{pr.workOrderId}</td>

                      <td>
                        {pr.itemCode}
                        <small>{pr.description}</small>
                      </td>

                      <td>{pr.itemType || 'Classification required'}</td>
                      <td>{pr.materialGrade || '—'}</td>

                      <td>
                        <strong>
                          {pr.quantity} {pr.unitOfMeasure}
                        </strong>
                      </td>

                      <td>{pr.unit}</td>
                      <td>{getBadge(pr.status)}</td>
                      <td>{formatDate(pr.createdAt)}</td>

                      <td>
                        {pr.status === 'Draft' ? (
                          <button
                            className="inv-action-btn"
                            onClick={() => submitPR(originalIndex)}
                          >
                            Submit
                          </button>
                        ) : (
                          <span>
                            {pr.status === 'Submitted'
                              ? 'Submitted'
                              : 'Cancelled'}
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}

                {requisitions.length === 0 && (
                  <tr>
                    <td colSpan={10} className="inv-empty">
                      No Purchase Requisitions created.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'issues' && (
        <section className="inv-panel">
          <div className="inv-panel-heading">
            <div>
              <h2>Material Issue Notes</h2>
              <p>
                Issued materials are deducted from reserved and total stock
                balances.
              </p>
            </div>

            <span>{issues.length} issued MINs</span>
          </div>

          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>MIN Reference</th>
                  <th>Work Order</th>
                  <th>Part / Component</th>
                  <th>Unit</th>
                  <th>Material Lines</th>
                  <th>Issued By</th>
                  <th>Issued At</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {[...issues].reverse().map((issue) => (
                  <tr key={issue.id}>
                    <td><strong>{issue.id}</strong></td>
                    <td>{issue.workOrderId}</td>

                    <td>
                      {issue.partNumber}
                      <small>{issue.componentName}</small>
                    </td>

                    <td>{issue.unit}</td>
                    <td>{issue.lines.length}</td>
                    <td>{issue.issuedBy}</td>
                    <td>
                      {new Date(issue.issuedAt).toLocaleString('en-IN')}
                    </td>
                    <td>{getBadge(issue.status)}</td>
                  </tr>
                ))}

                {issues.length === 0 && (
                  <tr>
                    <td colSpan={8} className="inv-empty">
                      No Material Issue Notes have been issued.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {showStockForm && (
        <div
          className="inv-modal-backdrop"
          onClick={() => setShowStockForm(false)}
        >
          <div
            className="inv-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="inv-modal-heading">
              <div>
                <span className="inv-eyebrow">STOCK REGISTER</span>
                <h2>Add Inventory Item</h2>
              </div>

              <button
                className="inv-close-btn"
                onClick={() => setShowStockForm(false)}
              >
                <X />
              </button>
            </div>

            <form onSubmit={addInventoryItem}>
              <div className="inv-form-grid">
                <label>
                  Item Code *
                  <input
                    required
                    value={stockForm.itemCode}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        itemCode: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Item Type *
                  <select
                    value={stockForm.itemType}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        itemType: e.target.value as ItemType,
                      })
                    }
                  >
                    <option>Raw Material</option>
                    <option>Bought-out Item</option>
                  </select>
                </label>

                <label className="inv-full">
                  Description *
                  <input
                    required
                    value={stockForm.description}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        description: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Material Grade
                  <input
                    value={stockForm.materialGrade}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        materialGrade: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Specification
                  <input
                    value={stockForm.specification}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        specification: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Unit of Measure *
                  <select
                    value={stockForm.unitOfMeasure}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        unitOfMeasure: e.target.value,
                      })
                    }
                  >
                    <option>Kg</option>
                    <option>Nos</option>
                    <option>Meter</option>
                    <option>Liter</option>
                    <option>Sheet</option>
                    <option>Set</option>
                  </select>
                </label>

                <label>
                  Facility *
                  <select
                    value={stockForm.unit}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        unit: e.target.value as Unit,
                      })
                    }
                  >
                    {units.map((unit) => (
                      <option key={unit}>{unit}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Opening Quantity *
                  <input
                    required
                    type="number"
                    min="0.0001"
                    step="0.0001"
                    value={stockForm.totalQuantity}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        totalQuantity: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Minimum Stock
                  <input
                    type="number"
                    min="0"
                    step="0.0001"
                    value={stockForm.minimumStock}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        minimumStock: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Storage Location
                  <input
                    value={stockForm.location}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        location: e.target.value,
                      })
                    }
                    placeholder="Rack / Bin / Store"
                  />
                </label>
              </div>

              <div className="inv-modal-actions">
                <button
                  type="button"
                  className="inv-btn inv-btn-light"
                  onClick={() => setShowStockForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="inv-btn inv-btn-primary"
                >
                  Save Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showVerifyForm && (
        <div
          className="inv-modal-backdrop"
          onClick={() => setShowVerifyForm(false)}
        >
          <div
            className="inv-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="inv-modal-heading">
              <div>
                <span className="inv-eyebrow">MATERIAL PLANNING</span>
                <h2>Verify Work Order Materials</h2>
              </div>

              <button
                className="inv-close-btn"
                onClick={() => setShowVerifyForm(false)}
              >
                <X />
              </button>
            </div>

            <form onSubmit={verifyMaterials}>
              <label>
                Released Work Order *

                <select
                  required
                  value={verifyWorkOrderId}
                  onChange={(e) =>
                    setVerifyWorkOrderId(e.target.value)
                  }
                >
                  <option value="">Select Work Order</option>

                  {availableWorkOrders.map((wo) => {
                    const activeBOM = getLatestApprovedBOM(
                      boms,
                      wo.id,
                    )

                    return (
                      <option key={wo.id} value={wo.id}>
                        {wo.id} — {wo.partNumber} — {wo.unit}
                        {activeBOM?.revision
                          ? ` — Rev. ${normalizeRevision(activeBOM.revision)}`
                          : ''}
                      </option>
                    )
                  })}
                </select>
              </label>

              {verifyWorkOrderId &&
                (() => {
                  const wo = workOrders.find(
                    (item) => item.id === verifyWorkOrderId,
                  )

                  const activeBOM = getLatestApprovedBOM(
                    boms,
                    verifyWorkOrderId,
                  )

                  return wo ? (
                    <div className="inv-source-preview">
                      <strong>{wo.componentName}</strong>
                      <span>Customer: {wo.customer}</span>
                      <span>
                        Planned quantity: {wo.plannedQuantity}
                      </span>
                      <span>Facility: {wo.unit}</span>
                      <span>
                        Active approved BOM: {activeBOM?.id ?? 'Not found'}
                      </span>
                      <span>
                        Revision:{' '}
                        {activeBOM?.revision
                          ? `Rev. ${normalizeRevision(activeBOM.revision)}`
                          : 'Not specified'}
                      </span>
                    </div>
                  ) : null
                })()}

              <div className="inv-rule-note">
                The system will calculate BOM requirements, compare
                usable stock at the selected facility and identify any
                shortage.
              </div>

              <div className="inv-modal-actions">
                <button
                  type="button"
                  className="inv-btn inv-btn-light"
                  onClick={() => setShowVerifyForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="inv-btn inv-btn-primary"
                >
                  Run Verification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedCheck && (
        <div
          className="inv-modal-backdrop"
          onClick={() => setSelectedCheck(null)}
        >
          <div
            className="inv-modal inv-modal-wide"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="inv-modal-heading">
              <div>
                <span className="inv-eyebrow">
                  MATERIAL VERIFICATION RESULT
                </span>

                <h2>{selectedCheck.id}</h2>

                <p>
                  {selectedCheck.workOrderId} ·{' '}
                  {selectedCheck.partNumber} · {selectedCheck.unit}
                </p>
              </div>

              <button
                className="inv-close-btn"
                onClick={() => setSelectedCheck(null)}
              >
                <X />
              </button>
            </div>

            <div className="inv-summary-row">
              <span>
                Order quantity:{' '}
                <strong>{selectedCheck.orderQuantity}</strong>
              </span>

              <span>
                Status: {getBadge(selectedCheck.status)}
              </span>
            </div>

            <div className="inv-table-wrap">
              <table className="inv-table">
                <thead>
                  <tr>
                    <th>Item Code</th>
                    <th>Type</th>
                    <th>Description</th>
                    <th>Grade</th>
                    <th>Required</th>
                    <th>Available</th>
                    <th>Reserved</th>
                    <th>Shortage</th>
                    <th>UOM</th>
                  </tr>
                </thead>

                <tbody>
                  {selectedCheck.lines.map((line, index) => (
                    <tr key={`${line.itemCode}-${index}`}>
                      <td><strong>{line.itemCode}</strong></td>
                      <td>
                        {line.itemType || 'Classification required'}
                      </td>
                      <td>{line.description}</td>
                      <td>{line.materialGrade || '—'}</td>
                      <td>{line.required}</td>
                      <td>{line.available}</td>
                      <td>{line.reserved}</td>

                      <td>
                        {line.shortage > 0 ? (
                          <strong className="inv-shortage">
                            {line.shortage}
                          </strong>
                        ) : (
                          line.shortage
                        )}
                      </td>

                      <td>{line.unitOfMeasure}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedCheck.status === 'Checked' && (
              <div className="inv-action-notice">
                <CheckCircle2 size={18} />
                All required material is available. Reserve the full
                requirement before issuing an MIN.
              </div>
            )}

            {selectedCheck.status === 'Shortage' && (
              <div className="inv-action-notice inv-warning">
                <AlertTriangle size={18} />
                Stock is insufficient. Create Purchase Requisitions for
                shortage quantities only. Do not reserve or issue
                materials yet.
              </div>
            )}

            {selectedCheck.status === 'Reserved' && (
              <div className="inv-action-notice">
                <ShieldCheck size={18} />
                All material requirements are reserved. You can now
                issue the Material Issue Note.
              </div>
            )}

            <div className="inv-modal-actions">
              <button
                className="inv-btn inv-btn-light"
                onClick={() => setSelectedCheck(null)}
              >
                Close
              </button>

              {selectedCheck.status === 'Checked' && (
                <button
                  className="inv-btn inv-btn-primary"
                  onClick={() => reserveMaterials(selectedCheck)}
                >
                  Reserve Materials
                </button>
              )}

              {selectedCheck.status === 'Shortage' && (
                <button
                  className="inv-btn inv-btn-primary"
                  onClick={() => createShortagePRs(selectedCheck)}
                >
                  Create Shortage PRs
                </button>
              )}

              {selectedCheck.status === 'Reserved' && (
                <button
                  className="inv-btn inv-btn-primary"
                  onClick={() => issueMaterials(selectedCheck)}
                >
                  Issue Materials (MIN)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
