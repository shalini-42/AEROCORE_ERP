
import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowDownToLine,
  CheckCircle2,
  ClipboardList,
  FileText,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Truck,
  X,
  ShieldCheck,
} from 'lucide-react'
import './ProcurementManagementPage.css'
import { useDialog } from '../../../components/dialogs/DialogProvider'

type Unit = 'Peenya' | 'Hebbal' | 'Devanahalli'
type ItemType = 'Raw Material' | 'Bought-out Item'
type PRStatus = 'Draft' | 'Submitted'
type POStatus =
  | 'Draft'
  | 'Approved'
  | 'Ordered'
  | 'Partially Received'
  | 'Received'
  | 'Cancelled'
type IQCStatus =
  | 'Awaiting IQC'
  | 'Accepted'
  | 'Partially Accepted'
  | 'Rejected'

interface PurchaseRequisition {
  id: string
  lineKey?: string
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

interface PurchaseOrder {
  id: string
  requisitionId: string
  requisitionLineKey?: string
  workOrderId: string
  itemType?: ItemType
  itemCode: string
  description: string
  materialGrade: string
  specification: string
  quantity: number
  receivedQuantity: number
  unitOfMeasure: string
  unit: Unit
  supplierName: string
  supplierContact: string
  supplierEmail: string
  supplierQuotation: string
  unitPrice: number
  totalAmount: number
  orderDate: string
  expectedDelivery: string
  status: POStatus
  remarks: string
  createdAt: string
}

interface GoodsReceipt {
  id: string
  purchaseOrderId: string
  requisitionId: string
  workOrderId: string
  itemType?: ItemType
  itemCode: string
  description: string
  materialGrade: string
  specification: string
  quantity: number
  unitOfMeasure: string
  unit: Unit
  supplierName: string
  receiptDate: string
  remarks: string
  inspectionStatus: IQCStatus
  inspectionId?: string
  batchNumber?: string
  inspectionDate?: string
  inspectorName?: string
  acceptedQuantity?: number
  rejectedQuantity?: number
  rejectionReason?: string
  storageLocation?: string
  inspectedAt?: string
  createdAt: string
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

interface InventoryReceiptLedger {
  id: string
  goodsReceiptId: string
  inspectionId: string
  itemCode: string
  unit: Unit
  acceptedQuantity: number
  rejectedQuantity: number
  postedAt: string
}

interface IQCForm {
  itemType: ItemType | ''
  batchNumber: string
  inspectionDate: string
  inspectorName: string
  acceptedQuantity: string
  rejectedQuantity: string
  rejectionReason: string
  storageLocation: string
  remarks: string
}

const PR_KEY = 'aerocore_purchase_requisitions'
const PO_KEY = 'aerocore_procurement_purchase_orders'
const RECEIPT_KEY = 'aerocore_goods_receipts'
const INVENTORY_KEY = 'aerocore_inventory_items'
const INVENTORY_LEDGER_KEY = 'aerocore_inventory_receipts'

const readStorage = <T,>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key)
    return value ? (JSON.parse(value) as T) : fallback
  } catch {
    return fallback
  }
}

const saveStorage = <T,>(key: string, value: T) => {
  localStorage.setItem(key, JSON.stringify(value))
}

const createId = (prefix: string) =>
  `${prefix}-${new Date().getFullYear()}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 9)
    .toUpperCase()}`

const formatDate = (value?: string) => {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN')
}

const formatCurrency = (value: number) =>
  `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const initialPOForm = {
  supplierName: '',
  supplierContact: '',
  supplierEmail: '',
  supplierQuotation: '',
  unitPrice: '',
  orderDate: new Date().toISOString().slice(0, 10),
  expectedDelivery: '',
  remarks: '',
}

const initialIQCForm: IQCForm = {
  itemType: '',
  batchNumber: '',
  inspectionDate: new Date().toISOString().slice(0, 10),
  inspectorName: '',
  acceptedQuantity: '',
  rejectedQuantity: '',
  rejectionReason: '',
  storageLocation: '',
  remarks: '',
}

// Each material line must have its own stable identity.
// The PR number may be shared by multiple material lines.
const getPRLineKey = (pr: PurchaseRequisition) =>
  pr.lineKey ||
  `${pr.id}::${pr.workOrderId}::${pr.itemCode}::${pr.unit}`

// Add missing line identifiers to older localStorage records.
// Existing requisition numbers and material data are preserved.
const ensurePRLineKeys = (records: PurchaseRequisition[]) => {
  const usedKeys = new Set<string>()

  const migrated = records.map((pr) => {
    let lineKey = pr.lineKey

    if (!lineKey) {
      const baseKey = `${pr.id}::${pr.workOrderId}::${pr.itemCode}::${pr.unit}`
      lineKey = baseKey

      let suffix = 1
      while (usedKeys.has(lineKey)) {
        lineKey = `${baseKey}::${suffix}`
        suffix += 1
      }
    }

    usedKeys.add(lineKey)
    return { ...pr, lineKey }
  })

  return migrated
}

const readPRStorage = () => {
  const records = readStorage<PurchaseRequisition[]>(PR_KEY, [])
  const migrated = ensurePRLineKeys(records)

  if (
    records.some((record, index) => record.lineKey !== migrated[index]?.lineKey)
  ) {
    saveStorage(PR_KEY, migrated)
  }

  return migrated
}

export function ProcurementManagementPage() {
  const { showMessage, confirm } = useDialog()

const showProcurementMessage = (message: string) => {
  const isSuccess = /successfully|created\./i.test(message)

  showMessage({
    type: isSuccess ? 'success' : 'warning',
    title: isSuccess ? 'Success' : 'Procurement Notification',
    message,
  })
}
  const [requisitions, setRequisitions] = useState<PurchaseRequisition[]>(
    () => readPRStorage(),
  )

  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(
    () => readStorage(PO_KEY, []),
  )

  const [receipts, setReceipts] = useState<GoodsReceipt[]>(
    () => readStorage(RECEIPT_KEY, []),
  )

  const [activeTab, setActiveTab] = useState<
    'overview' | 'requisitions' | 'orders' | 'receipts' | 'iqc'
  >('overview')

  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState('All Units')
  const [statusFilter, setStatusFilter] = useState('All Statuses')

  const [selectedPR, setSelectedPR] = useState<PurchaseRequisition | null>(null)
  const [showPOForm, setShowPOForm] = useState(false)
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)
  const [showReceiveForm, setShowReceiveForm] = useState(false)
  const [receiveQuantity, setReceiveQuantity] = useState('')
  const [receiveRemarks, setReceiveRemarks] = useState('')
  const [poForm, setPOForm] = useState(initialPOForm)

  const [selectedReceipt, setSelectedReceipt] = useState<GoodsReceipt | null>(
    null,
  )
  const [showIQCForm, setShowIQCForm] = useState(false)
  const [iqcForm, setIQCForm] = useState<IQCForm>(initialIQCForm)

  const savePRs = (items: PurchaseRequisition[]) => {
    const migrated = ensurePRLineKeys(items)
    setRequisitions(migrated)
    saveStorage(PR_KEY, migrated)
  }

  const savePOs = (items: PurchaseOrder[]) => {
    setPurchaseOrders(items)
    saveStorage(PO_KEY, items)
  }

  const saveReceipts = (items: GoodsReceipt[]) => {
    setReceipts(items)
    saveStorage(RECEIPT_KEY, items)
  }

  // Link newly created POs to individual PR material lines.
  // Old POs without a line key conservatively block the whole PR group.
  const linkedPRLineKeys = useMemo(
    () =>
      new Set(
        purchaseOrders.map((po) =>
          po.requisitionLineKey || `LEGACY::${po.requisitionId}`,
        ),
      ),
    [purchaseOrders],
  )

  const isPRLineLinked = (pr: PurchaseRequisition) =>
    linkedPRLineKeys.has(getPRLineKey(pr)) ||
    linkedPRLineKeys.has(`LEGACY::${pr.id}`)

  const filteredPRs = useMemo(
    () =>
      requisitions.filter((pr) => {
        const matchesSearch = [
          pr.id,
          pr.workOrderId,
          pr.itemCode,
          pr.description,
          pr.materialGrade,
          pr.itemType,
        ]
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase())

        const matchesUnit =
          unitFilter === 'All Units' || pr.unit === unitFilter

        const matchesStatus =
          statusFilter === 'All Statuses' || pr.status === statusFilter

        return matchesSearch && matchesUnit && matchesStatus
      }),
    [requisitions, search, unitFilter, statusFilter],
  )

  const filteredPOs = useMemo(
    () =>
      purchaseOrders.filter((po) => {
        const matchesSearch = [
          po.id,
          po.requisitionId,
          po.workOrderId,
          po.itemCode,
          po.description,
          po.supplierName,
          po.itemType,
        ]
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase())

        const matchesUnit =
          unitFilter === 'All Units' || po.unit === unitFilter

        const matchesStatus =
          statusFilter === 'All Statuses' || po.status === statusFilter

        return matchesSearch && matchesUnit && matchesStatus
      }),
    [purchaseOrders, search, unitFilter, statusFilter],
  )

  const filteredReceipts = useMemo(
    () =>
      receipts.filter((receipt) => {
        const matchesSearch = [
          receipt.id,
          receipt.purchaseOrderId,
          receipt.requisitionId,
          receipt.workOrderId,
          receipt.itemCode,
          receipt.description,
          receipt.supplierName,
          receipt.batchNumber,
          receipt.itemType,
        ]
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase())

        const matchesUnit =
          unitFilter === 'All Units' || receipt.unit === unitFilter

        const matchesStatus =
          statusFilter === 'All Statuses' ||
          receipt.inspectionStatus === statusFilter

        return matchesSearch && matchesUnit && matchesStatus
      }),
    [receipts, search, unitFilter, statusFilter],
  )

  const draftCount = requisitions.filter(
    (pr) => pr.status === 'Draft',
  ).length

  const submittedCount = requisitions.filter(
    (pr) => pr.status === 'Submitted',
  ).length

  const activeOrders = purchaseOrders.filter((po) =>
    ['Approved', 'Ordered', 'Partially Received'].includes(po.status),
  ).length

  const pendingReceipts = receipts.filter(
    (receipt) => receipt.inspectionStatus === 'Awaiting IQC',
  ).length

  const totalOrderValue = purchaseOrders
    .filter((po) => po.status !== 'Cancelled')
    .reduce((sum, po) => sum + po.totalAmount, 0)

  const acceptedReceiptCount = receipts.filter((receipt) =>
    ['Accepted', 'Partially Accepted'].includes(receipt.inspectionStatus),
  ).length

  const rejectedReceiptCount = receipts.filter(
    (receipt) => receipt.inspectionStatus === 'Rejected',
  ).length

  // Submit only the selected material line, not every line sharing its PR number.
  const submitPR = (pr: PurchaseRequisition) => {
    if (pr.status !== 'Draft') return

    const targetKey = getPRLineKey(pr)
    const latestPRs = readPRStorage()

    const updated = latestPRs.map((item) =>
      getPRLineKey(item) === targetKey
        ? {
            ...item,
            lineKey: targetKey,
            status: 'Submitted' as const,
          }
        : item,
    )

    savePRs(updated)
    setSelectedPR(null)
  }

  const openPOForm = (pr: PurchaseRequisition) => {
    if (pr.status !== 'Submitted') {
      showProcurementMessage(
        'Only submitted Purchase Requisitions can be converted to a Purchase Order.',
      )
      return
    }

    const lineKey = getPRLineKey(pr)
    const latestPOs = readStorage<PurchaseOrder[]>(PO_KEY, [])

    const alreadyLinked = latestPOs.some(
      (po) =>
        po.requisitionLineKey === lineKey ||
        (!po.requisitionLineKey && po.requisitionId === pr.id),
    )

    if (alreadyLinked) {
      showProcurementMessage(
        'A Purchase Order already exists for this requisition line.',
      )
      return
    }

    setSelectedPR({ ...pr, lineKey })
    setPOForm(initialPOForm)
    setShowPOForm(true)
  }

  const createPurchaseOrder = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedPR) return

    const selectedLineKey = getPRLineKey(selectedPR)
    const latestPRs = readPRStorage()

    const latestPR = latestPRs.find(
      (pr) => getPRLineKey(pr) === selectedLineKey,
    )

    if (!latestPR || latestPR.status !== 'Submitted') {
      showProcurementMessage(
        'The selected requisition line is no longer available for ordering.',
      )
      return
    }

    if (!latestPR.itemType) {
      showProcurementMessage(
        'This requisition has no Item Type classification. Update its classification in Inventory before creating the Purchase Order.',
      )
      return
    }

    const latestPOs = readStorage<PurchaseOrder[]>(PO_KEY, [])

    if (
      latestPOs.some(
        (po) =>
          po.requisitionLineKey === selectedLineKey ||
          (!po.requisitionLineKey && po.requisitionId === latestPR.id),
      )
    ) {
      showProcurementMessage(
        'A Purchase Order already exists for this requisition line.',
      )
      return
    }

    const unitPrice = Number(poForm.unitPrice)

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      showProcurementMessage('Enter a valid supplier unit price.')
      return
    }

    if (!poForm.supplierName.trim() || !poForm.expectedDelivery) {
      showProcurementMessage('Supplier name and expected delivery date are required.')
      return
    }

    if (poForm.expectedDelivery < poForm.orderDate) {
      showProcurementMessage('Expected delivery cannot be earlier than the order date.')
      return
    }

    const newPO: PurchaseOrder = {
      id: createId('AERO-PO'),
      requisitionId: latestPR.id,
      requisitionLineKey: selectedLineKey,
      workOrderId: latestPR.workOrderId,
      itemType: latestPR.itemType,
      itemCode: latestPR.itemCode,
      description: latestPR.description,
      materialGrade: latestPR.materialGrade,
      specification: latestPR.specification,
      quantity: latestPR.quantity,
      receivedQuantity: 0,
      unitOfMeasure: latestPR.unitOfMeasure,
      unit: latestPR.unit,
      supplierName: poForm.supplierName.trim(),
      supplierContact: poForm.supplierContact.trim(),
      supplierEmail: poForm.supplierEmail.trim(),
      supplierQuotation: poForm.supplierQuotation.trim(),
      unitPrice,
      totalAmount: unitPrice * latestPR.quantity,
      orderDate: poForm.orderDate,
      expectedDelivery: poForm.expectedDelivery,
      status: 'Draft',
      remarks: poForm.remarks.trim(),
      createdAt: new Date().toISOString(),
    }

    savePOs([newPO, ...latestPOs])
    setShowPOForm(false)
    setSelectedPR(null)
    setActiveTab('orders')
  }

  const updatePOStatus = async (po: PurchaseOrder, status: POStatus) => {
  const latestPOs = readStorage<PurchaseOrder[]>(PO_KEY, [])
  const latestPO = latestPOs.find((item) => item.id === po.id)

  if (!latestPO) {
    showProcurementMessage('Purchase Order not found. Refresh and try again.')
    return
  }

  if (latestPO.status === 'Received' || latestPO.status === 'Cancelled') {
    showProcurementMessage('This Purchase Order is locked.')
    return
  }

  if (status === 'Approved' && latestPO.status !== 'Draft') return
  if (status === 'Ordered' && latestPO.status !== 'Approved') return

  if (status === 'Cancelled') {
    const approved = await confirm({
      title: 'Cancel Purchase Order?',
      message: `Are you sure you want to cancel Purchase Order ${latestPO.id}?`,
      confirmText: 'Cancel Purchase Order',
      cancelText: 'Keep Purchase Order',
      danger: true,
    })

    if (!approved) return
  }

  const updated = latestPOs.map((item) =>
    item.id === latestPO.id ? { ...item, status } : item,
  )

  savePOs(updated)
  setSelectedPO(null)
}
  const openReceiveForm = (po: PurchaseOrder) => {
    if (!['Ordered', 'Partially Received'].includes(po.status)) {
      showProcurementMessage('Only ordered Purchase Orders can receive materials.')
      return
    }

    setSelectedPO(po)
    setReceiveQuantity('')
    setReceiveRemarks('')
    setShowReceiveForm(true)
  }

  const recordReceipt = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedPO) return

    const latestPOs = readStorage<PurchaseOrder[]>(PO_KEY, [])
    const latestPO = latestPOs.find((po) => po.id === selectedPO.id)

    if (!latestPO) {
      showProcurementMessage('Purchase Order not found. Refresh and try again.')
      return
    }

    if (!['Ordered', 'Partially Received'].includes(latestPO.status)) {
      showProcurementMessage('This Purchase Order is not available for receiving.')
      return
    }

    const quantity = Number(receiveQuantity)
    const balance = latestPO.quantity - latestPO.receivedQuantity

    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > balance) {
      showProcurementMessage(
        `Enter a receipt quantity greater than 0 and not more than ${balance}.`,
      )
      return
    }

    const now = new Date().toISOString()
    const newReceived = latestPO.receivedQuantity + quantity

    const newStatus: POStatus =
      newReceived >= latestPO.quantity ? 'Received' : 'Partially Received'

    const receipt: GoodsReceipt = {
      id: createId('AERO-GRN'),
      purchaseOrderId: latestPO.id,
      requisitionId: latestPO.requisitionId,
      workOrderId: latestPO.workOrderId,
      itemType: latestPO.itemType,
      itemCode: latestPO.itemCode,
      description: latestPO.description,
      materialGrade: latestPO.materialGrade,
      specification: latestPO.specification,
      quantity,
      unitOfMeasure: latestPO.unitOfMeasure,
      unit: latestPO.unit,
      supplierName: latestPO.supplierName,
      receiptDate: now.slice(0, 10),
      remarks: receiveRemarks.trim(),
      inspectionStatus: 'Awaiting IQC',
      createdAt: now,
    }

    const existingReceipts = readStorage<GoodsReceipt[]>(RECEIPT_KEY, [])
    saveReceipts([receipt, ...existingReceipts])

    const updatedPOs = latestPOs.map((po) =>
      po.id === latestPO.id
        ? {
            ...po,
            receivedQuantity: newReceived,
            status: newStatus,
            remarks: receiveRemarks.trim()
              ? `${po.remarks}${po.remarks ? '\n' : ''}Receipt ${receipt.id}: ${receiveRemarks.trim()}`
              : po.remarks,
          }
        : po,
    )

    savePOs(updatedPOs)
    setShowReceiveForm(false)
    setSelectedPO(null)
    setReceiveQuantity('')
    setReceiveRemarks('')
    setActiveTab('receipts')

    showProcurementMessage(
      `Goods Receipt ${receipt.id} created. It is awaiting Incoming Quality Inspection. No inventory stock has been added yet.`,
    )
  }

  const openIQCForm = (receipt: GoodsReceipt) => {
    if (receipt.inspectionStatus !== 'Awaiting IQC') {
      showProcurementMessage('This Goods Receipt has already been inspected.')
      return
    }

    setSelectedReceipt(receipt)

    setIQCForm({
      ...initialIQCForm,
      itemType: receipt.itemType || '',
      acceptedQuantity: String(receipt.quantity),
      rejectedQuantity: '0',
    })

    setShowIQCForm(true)
  }

  // Inventory is updated only after a completed IQC inspection.
  // Rejected quantity is recorded separately and excluded from usable stock.
  
  // Inventory is updated only after a completed IQC inspection.
  // Each GRN can be posted to inventory only once.
  // Rejected quantity is recorded separately and excluded from usable stock.
  const completeIQC = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedReceipt) return

    const latestReceipts = readStorage<GoodsReceipt[]>(RECEIPT_KEY, [])

    const latestReceipt = latestReceipts.find(
      (receipt) => receipt.id === selectedReceipt.id,
    )

    if (!latestReceipt) {
      showProcurementMessage('Goods Receipt not found. Refresh and try again.')
      return
    }

    if (
      latestReceipt.inspectionStatus !== 'Awaiting IQC' ||
      latestReceipt.inspectionId
    ) {
      showProcurementMessage(
        'This receipt has already been inspected. Duplicate stock posting is blocked.',
      )
      return
    }

    // Check the central incoming-inventory posting ledger.
    const latestLedger = readStorage<InventoryReceiptLedger[]>(
      INVENTORY_LEDGER_KEY,
      [],
    )

    const alreadyPosted = latestLedger.some(
      (entry) => entry.goodsReceiptId === latestReceipt.id,
    )

    if (alreadyPosted) {
      showProcurementMessage(
        'This Goods Receipt already has an inventory posting entry. Duplicate stock posting is blocked.',
      )
      return
    }

    if (!iqcForm.itemType) {
      showProcurementMessage('Select the correct Item Type before completing inspection.')
      return
    }

    if (
      !iqcForm.batchNumber.trim() ||
      !iqcForm.inspectorName.trim() ||
      !iqcForm.inspectionDate ||
      !iqcForm.storageLocation.trim()
    ) {
      showProcurementMessage(
        'Batch / Lot / Heat Number, Inspector Name, Inspection Date and Storage Location are required.',
      )
      return
    }

    const accepted = Number(iqcForm.acceptedQuantity)
    const rejected = Number(iqcForm.rejectedQuantity)

    if (
      !Number.isFinite(accepted) ||
      !Number.isFinite(rejected) ||
      accepted < 0 ||
      rejected < 0
    ) {
      showProcurementMessage('Enter valid accepted and rejected quantities.')
      return
    }

    const totalDisposition = accepted + rejected

    if (Math.abs(totalDisposition - latestReceipt.quantity) > 0.000001) {
      showProcurementMessage(
        `Accepted quantity plus rejected quantity must equal the received quantity of ${latestReceipt.quantity} ${latestReceipt.unitOfMeasure}.`,
      )
      return
    }

    if (rejected > 0 && !iqcForm.rejectionReason.trim()) {
      showProcurementMessage(
        'Enter the rejection reason when rejected quantity is greater than zero.',
      )
      return
    }

    const latestInventory = readStorage<InventoryItem[]>(INVENTORY_KEY, [])
    const now = new Date().toISOString()

    // Match exact material, grade, specification, unit, UOM and storage location.
    const matchingIndex = latestInventory.findIndex(
      (item) =>
        item.itemCode.trim().toLowerCase() ===
          latestReceipt.itemCode.trim().toLowerCase() &&
        item.materialGrade.trim().toLowerCase() ===
          latestReceipt.materialGrade.trim().toLowerCase() &&
        item.specification.trim().toLowerCase() ===
          latestReceipt.specification.trim().toLowerCase() &&
        item.unit === latestReceipt.unit &&
        item.unitOfMeasure.trim().toLowerCase() ===
          latestReceipt.unitOfMeasure.trim().toLowerCase() &&
        item.location.trim().toLowerCase() ===
          iqcForm.storageLocation.trim().toLowerCase(),
    )

    let updatedInventory: InventoryItem[]

    if (matchingIndex >= 0) {
      const existingItem = latestInventory[matchingIndex]

      if (existingItem.itemType !== iqcForm.itemType) {
        showProcurementMessage(
          `The existing inventory record for ${latestReceipt.itemCode} at ${iqcForm.storageLocation} is classified as "${existingItem.itemType}". Resolve the classification mismatch before posting this receipt.`,
        )
        return
      }

      updatedInventory = latestInventory.map((item, index) =>
        index === matchingIndex
          ? {
              ...item,
              totalQuantity:
                Number(item.totalQuantity || 0) + latestReceipt.quantity,
              rejectedQuantity:
                Number(item.rejectedQuantity || 0) + rejected,
              updatedAt: now,
            }
          : item,
      )
    } else {
      const newInventoryItem: InventoryItem = {
        id: createId('AERO-STK'),
        itemCode: latestReceipt.itemCode,
        description: latestReceipt.description,
        itemType: iqcForm.itemType,
        materialGrade: latestReceipt.materialGrade,
        specification: latestReceipt.specification,
        unitOfMeasure: latestReceipt.unitOfMeasure,
        unit: latestReceipt.unit,
        totalQuantity: latestReceipt.quantity,
        reservedQuantity: 0,
        rejectedQuantity: rejected,
        minimumStock: 0,
        location: iqcForm.storageLocation.trim(),
        updatedAt: now,
      }

      updatedInventory = [newInventoryItem, ...latestInventory]
    }

    const inspectionStatus: IQCStatus =
      accepted === 0
        ? 'Rejected'
        : rejected === 0
          ? 'Accepted'
          : 'Partially Accepted'

    const inspectionId = createId('AERO-IQC')

    const updatedReceipts = latestReceipts.map((receipt) =>
      receipt.id === latestReceipt.id
        ? {
            ...receipt,
            itemType: iqcForm.itemType as ItemType,
            inspectionStatus,
            inspectionId,
            batchNumber: iqcForm.batchNumber.trim(),
            inspectionDate: iqcForm.inspectionDate,
            inspectorName: iqcForm.inspectorName.trim(),
            acceptedQuantity: accepted,
            rejectedQuantity: rejected,
            rejectionReason: iqcForm.rejectionReason.trim(),
            storageLocation: iqcForm.storageLocation.trim(),
            inspectedAt: now,
            remarks: [receipt.remarks, iqcForm.remarks.trim()]
              .filter(Boolean)
              .join(' | '),
          }
        : receipt,
    )

    // Create one immutable posting record for this GRN.
    const ledgerEntry: InventoryReceiptLedger = {
      id: createId('AERO-INV-REC'),
      goodsReceiptId: latestReceipt.id,
      inspectionId,
      itemCode: latestReceipt.itemCode,
      unit: latestReceipt.unit,
      acceptedQuantity: accepted,
      rejectedQuantity: rejected,
      postedAt: now,
    }

    const updatedLedger = [...latestLedger, ledgerEntry]

    // Save original values so a failed write can be rolled back.
    const originalInventory = localStorage.getItem(INVENTORY_KEY)
    const originalLedger = localStorage.getItem(INVENTORY_LEDGER_KEY)
    const originalReceipts = localStorage.getItem(RECEIPT_KEY)

    try {
      // Recheck immediately before writing.
      const ledgerAtCommit = readStorage<InventoryReceiptLedger[]>(
        INVENTORY_LEDGER_KEY,
        [],
      )

      if (
        ledgerAtCommit.some(
          (entry) => entry.goodsReceiptId === latestReceipt.id,
        )
      ) {
        showProcurementMessage(
          'This Goods Receipt was already posted. No additional stock was added.',
        )
        return
      }

      const receiptsAtCommit = readStorage<GoodsReceipt[]>(
        RECEIPT_KEY,
        [],
      )

      const receiptAtCommit = receiptsAtCommit.find(
        (receipt) => receipt.id === latestReceipt.id,
      )

      if (
        !receiptAtCommit ||
        receiptAtCommit.inspectionStatus !== 'Awaiting IQC' ||
        receiptAtCommit.inspectionId
      ) {
        showProcurementMessage(
          'The Goods Receipt has changed or has already been inspected. Refresh and verify its status.',
        )
        return
      }

      // Record the posting first, then update stock and the GRN.
      // If a later write fails, attempt to restore the original values.
      localStorage.setItem(
        INVENTORY_LEDGER_KEY,
        JSON.stringify(updatedLedger),
      )

      localStorage.setItem(
        INVENTORY_KEY,
        JSON.stringify(updatedInventory),
      )

      localStorage.setItem(
        RECEIPT_KEY,
        JSON.stringify(updatedReceipts),
      )

      setReceipts(updatedReceipts)
    } catch (error) {
      // Best-effort rollback of all three localStorage records.
      try {
        if (originalInventory === null) {
          localStorage.removeItem(INVENTORY_KEY)
        } else {
          localStorage.setItem(INVENTORY_KEY, originalInventory)
        }

        if (originalLedger === null) {
          localStorage.removeItem(INVENTORY_LEDGER_KEY)
        } else {
          localStorage.setItem(INVENTORY_LEDGER_KEY, originalLedger)
        }

        if (originalReceipts === null) {
          localStorage.removeItem(RECEIPT_KEY)
        } else {
          localStorage.setItem(RECEIPT_KEY, originalReceipts)
        }
      } catch {
        // Browser storage may also prevent rollback.
      }

      console.error('IQC inventory posting failed:', error)

      showProcurementMessage(
        'IQC posting could not be completed. Verify Inventory, Goods Receipts and the Inventory Receipt Ledger before retrying.',
      )
      return
    }

    setShowIQCForm(false)
    setSelectedReceipt(null)
    setIQCForm(initialIQCForm)
    setActiveTab('receipts')

    showProcurementMessage(
      `Inspection ${inspectionId} completed.\n\nAccepted: ${accepted} ${latestReceipt.unitOfMeasure}\nRejected: ${rejected} ${latestReceipt.unitOfMeasure}\n\nInventory posting ledger updated. This Goods Receipt cannot be posted again.\n\nOnly accepted quantity is available as usable stock.`,
    )
  }

  const renderStatus = (status: string) => (
    <span
      className={`proc-status proc-status-${status
        .toLowerCase()
        .replaceAll(' ', '-')}`}
    >
      {status}
    </span>
  )

  return (
    <div className="procurement-page">
      <div className="procurement-heading">
        <div>
          <span className="procurement-eyebrow">SUPPLY CHAIN MANAGEMENT</span>
          <h1>Procurement Management</h1>
          <p>
            Manage material requisitions, supplier orders, goods receipts and
            incoming quality inspection.
          </p>
        </div>
        <div className="procurement-heading-icon">
          <ShoppingCart size={25} />
        </div>
      </div>

      <div className="procurement-stats">
        <div className="proc-stat-card">
          <div className="proc-stat-icon blue">
            <ClipboardList size={20} />
          </div>
          <div>
            <span>Total Requisitions</span>
            <strong>{requisitions.length}</strong>
          </div>
        </div>

        <div className="proc-stat-card">
          <div className="proc-stat-icon amber">
            <FileText size={20} />
          </div>
          <div>
            <span>Draft Requisitions</span>
            <strong>{draftCount}</strong>
          </div>
        </div>

        <div className="proc-stat-card">
          <div className="proc-stat-icon purple">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>Submitted Requisitions</span>
            <strong>{submittedCount}</strong>
          </div>
        </div>

        <div className="proc-stat-card">
          <div className="proc-stat-icon green">
            <ShoppingCart size={20} />
          </div>
          <div>
            <span>Active Purchase Orders</span>
            <strong>{activeOrders}</strong>
          </div>
        </div>

        <div className="proc-stat-card">
          <div className="proc-stat-icon orange">
            <Truck size={20} />
          </div>
          <div>
            <span>Pending IQC</span>
            <strong>{pendingReceipts}</strong>
          </div>
        </div>
      </div>

      <div className="procurement-value-strip">
        <div>
          <span>Total Purchase Order Value</span>
          <strong>{formatCurrency(totalOrderValue)}</strong>
        </div>
        <p>
          {acceptedReceiptCount} accepted / partially accepted receipts ·{' '}
          {rejectedReceiptCount} rejected receipts.
        </p>
      </div>

      <div className="procurement-tabs">
        <button
          className={activeTab === 'overview' ? 'active' : ''}
          onClick={() => setActiveTab('overview')}
        >
          <Package size={16} /> Overview
        </button>
        <button
          className={activeTab === 'requisitions' ? 'active' : ''}
          onClick={() => setActiveTab('requisitions')}
        >
          <ClipboardList size={16} /> Purchase Requisitions
        </button>
        <button
          className={activeTab === 'orders' ? 'active' : ''}
          onClick={() => setActiveTab('orders')}
        >
          <ShoppingCart size={16} /> Purchase Orders
        </button>
        <button
          className={activeTab === 'receipts' ? 'active' : ''}
          onClick={() => setActiveTab('receipts')}
        >
          <Truck size={16} /> Goods Receipts
        </button>
        <button
          className={activeTab === 'iqc' ? 'active' : ''}
          onClick={() => setActiveTab('iqc')}
        >
          <ShieldCheck size={16} /> Incoming IQC
        </button>
      </div>

      <div className="procurement-toolbar">
        <div className="proc-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search PR, PO, GRN, Work Order, item or supplier..."
          />
        </div>

        <select
          value={unitFilter}
          onChange={(event) => setUnitFilter(event.target.value)}
        >
          <option>All Units</option>
          <option>Peenya</option>
          <option>Hebbal</option>
          <option>Devanahalli</option>
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option>All Statuses</option>
          {activeTab === 'orders' && (
            <>
              <option>Draft</option>
              <option>Approved</option>
              <option>Ordered</option>
              <option>Partially Received</option>
              <option>Received</option>
              <option>Cancelled</option>
            </>
          )}
          {activeTab === 'requisitions' && (
            <>
              <option>Draft</option>
              <option>Submitted</option>
            </>
          )}
          {(activeTab === 'receipts' || activeTab === 'iqc') && (
            <>
              <option>Awaiting IQC</option>
              <option>Accepted</option>
              <option>Partially Accepted</option>
              <option>Rejected</option>
            </>
          )}
        </select>
      </div>

      {activeTab === 'overview' && (
        <div className="procurement-overview-grid">
          <section className="proc-panel">
            <div className="proc-panel-heading">
              <div>
                <h2>Procurement Workflow</h2>
                <p>Follow the material purchasing and inspection process.</p>
              </div>
            </div>

            <div className="proc-workflow">
              <div>
                <span>01</span>
                <strong>Material Check</strong>
                <p>Inventory verifies usable stock against Work Order demand.</p>
              </div>
              <div>
                <span>02</span>
                <strong>Purchase Requisition</strong>
                <p>Only the shortage quantity is sent for procurement.</p>
              </div>
              <div>
                <span>03</span>
                <strong>Supplier &amp; Quotation</strong>
                <p>Record supplier details and quotation reference.</p>
              </div>
              <div>
                <span>04</span>
                <strong>Purchase Order</strong>
                <p>Create, approve and release the supplier order.</p>
              </div>
              <div>
                <span>05</span>
                <strong>Material Receipt</strong>
                <p>
                  Record each delivery separately and track outstanding
                  quantities.
                </p>
              </div>
              <div>
                <span>06</span>
                <strong>Incoming Quality Inspection</strong>
                <p>
                  Inspect each Goods Receipt before material becomes usable
                  stock.
                </p>
              </div>
            </div>
          </section>

          <section className="proc-panel">
            <div className="proc-panel-heading">
              <div>
                <h2>Recent Requisitions</h2>
                <p>Latest material shortages raised by Inventory.</p>
              </div>
              <button
                className="proc-text-btn"
                onClick={() => setActiveTab('requisitions')}
              >
                View all
              </button>
            </div>

            {requisitions.length === 0 ? (
              <div className="proc-empty">
                <Package size={27} />
                <strong>No requisitions yet</strong>
                <p>
                  Shortage requisitions created in Inventory will appear here.
                </p>
              </div>
            ) : (
              <div className="proc-recent-list">
                {requisitions.slice(0, 5).map((pr) => (
                  <div
                    className="proc-recent-row"
                    key={getPRLineKey(pr)}
                  >
                    <div>
                      <strong>{pr.itemCode}</strong>
                      <span>{pr.description}</span>
                      <small>
                        {pr.workOrderId} · {pr.unit}
                      </small>
                    </div>
                    <div>
                      {renderStatus(pr.status)}
                      <strong>
                        {pr.quantity} {pr.unitOfMeasure}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="proc-panel proc-rule-panel">
            <div className="proc-rule-icon">
              <AlertCircle size={21} />
            </div>
            <div>
              <h2>Inventory-first procurement rule</h2>
              <p>
                Purchase Requisitions originate from Inventory material
                checks. Available stock must be reserved first. Procurement
                must not raise a PR for the full requirement when only a
                shortage exists.
              </p>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'requisitions' && (
        <section className="proc-panel">
          <div className="proc-panel-heading">
            <div>
              <h2>Purchase Requisitions</h2>
              <p>Review and submit shortage-based material requests.</p>
            </div>
            <span className="proc-count">{filteredPRs.length} records</span>
          </div>

          {filteredPRs.length === 0 ? (
            <div className="proc-empty">
              <ClipboardList size={28} />
              <strong>No matching requisitions</strong>
              <p>Requisitions created from Inventory will be displayed here.</p>
            </div>
          ) : (
            <div className="proc-table-wrap">
              <table className="proc-table">
                <thead>
                  <tr>
                    <th>PR Number</th>
                    <th>Work Order</th>
                    <th>Item Type</th>
                    <th>Material</th>
                    <th>Specification</th>
                    <th>Shortage Qty</th>
                    <th>Manufacturing Unit</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPRs.map((pr) => (
                    <tr key={getPRLineKey(pr)}>
                      <td><strong>{pr.id}</strong></td>
                      <td>{pr.workOrderId}</td>
                      <td>{pr.itemType || 'Classification required'}</td>
                      <td>
                        <strong>{pr.itemCode}</strong>
                        <span className="proc-cell-sub">{pr.description}</span>
                      </td>
                      <td>
                        {pr.materialGrade}
                        <span className="proc-cell-sub">{pr.specification}</span>
                      </td>
                      <td>
                        <strong>{pr.quantity} {pr.unitOfMeasure}</strong>
                      </td>
                      <td>{pr.unit}</td>
                      <td>{formatDate(pr.createdAt)}</td>
                      <td>{renderStatus(pr.status)}</td>
                      <td>
                        <div className="proc-action-group">
                          {pr.status === 'Draft' && (
                            <button
                              className="proc-small-btn"
                              onClick={() => submitPR(pr)}
                            >
                              Submit
                            </button>
                          )}

                          {pr.status === 'Submitted' &&
                            !isPRLineLinked(pr) && (
                              <button
                                className="proc-small-btn primary"
                                onClick={() => openPOForm(pr)}
                              >
                                Create PO
                              </button>
                            )}

                          {isPRLineLinked(pr) && (
                            <span className="proc-linked-label">
                              PO created
                            </span>
                          )}

                          <button
                            className="proc-icon-btn"
                            title="View details"
                            onClick={() => setSelectedPR(pr)}
                          >
                            <FileText size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'orders' && (
        <section className="proc-panel">
          <div className="proc-panel-heading">
            <div>
              <h2>Purchase Orders</h2>
              <p>Track supplier orders, approvals and incoming materials.</p>
            </div>
            <span className="proc-count">{filteredPOs.length} records</span>
          </div>

          {filteredPOs.length === 0 ? (
            <div className="proc-empty">
              <ShoppingCart size={28} />
              <strong>No purchase orders yet</strong>
              <p>
                Submit a requisition and create a Purchase Order to begin
                tracking.
              </p>
            </div>
          ) : (
            <div className="proc-table-wrap">
              <table className="proc-table">
                <thead>
                  <tr>
                    <th>PO Number</th>
                    <th>PR Number</th>
                    <th>Supplier</th>
                    <th>Item Type</th>
                    <th>Material</th>
                    <th>Order Qty</th>
                    <th>Received</th>
                    <th>PO Value</th>
                    <th>Expected Delivery</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPOs.map((po) => (
                    <tr key={po.id}>
                      <td><strong>{po.id}</strong></td>
                      <td>{po.requisitionId}</td>
                      <td>
                        <strong>{po.supplierName}</strong>
                        <span className="proc-cell-sub">{po.supplierContact}</span>
                      </td>
                      <td>{po.itemType || 'Classification required'}</td>
                      <td>
                        <strong>{po.itemCode}</strong>
                        <span className="proc-cell-sub">{po.description}</span>
                      </td>
                      <td>{po.quantity} {po.unitOfMeasure}</td>
                      <td>{po.receivedQuantity} / {po.quantity}</td>
                      <td><strong>{formatCurrency(po.totalAmount)}</strong></td>
                      <td>{formatDate(po.expectedDelivery)}</td>
                      <td>{renderStatus(po.status)}</td>
                      <td>
                        <button
                          className="proc-icon-btn"
                          title="View Purchase Order"
                          onClick={() => setSelectedPO(po)}
                        >
                          <FileText size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'receipts' && (
        <section className="proc-panel">
          <div className="proc-panel-heading">
            <div>
              <h2>Goods Receipt Register</h2>
              <p>
                Track each supplier delivery and its incoming inspection
                status.
              </p>
            </div>
            <span className="proc-count">{filteredReceipts.length} records</span>
          </div>

          {filteredReceipts.length === 0 ? (
            <div className="proc-empty">
              <Truck size={28} />
              <strong>No Goods Receipts found</strong>
              <p>Record a delivery from an ordered Purchase Order.</p>
            </div>
          ) : (
            <div className="proc-table-wrap">
              <table className="proc-table">
                <thead>
                  <tr>
                    <th>GRN Number</th>
                    <th>PO Number</th>
                    <th>Work Order</th>
                    <th>Item Type</th>
                    <th>Material</th>
                    <th>Received Qty</th>
                    <th>Supplier</th>
                    <th>Receipt Date</th>
                    <th>IQC Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReceipts.map((receipt) => (
                    <tr key={receipt.id}>
                      <td><strong>{receipt.id}</strong></td>
                      <td>{receipt.purchaseOrderId}</td>
                      <td>{receipt.workOrderId}</td>
                      <td>{receipt.itemType || 'Classification required'}</td>
                      <td>
                        <strong>{receipt.itemCode}</strong>
                        <span className="proc-cell-sub">{receipt.description}</span>
                      </td>
                      <td>{receipt.quantity} {receipt.unitOfMeasure}</td>
                      <td>{receipt.supplierName}</td>
                      <td>{formatDate(receipt.receiptDate)}</td>
                      <td>{renderStatus(receipt.inspectionStatus)}</td>
                      <td>
                        {receipt.inspectionStatus === 'Awaiting IQC' ? (
                          <button
                            className="proc-small-btn primary"
                            onClick={() => openIQCForm(receipt)}
                          >
                            Inspect
                          </button>
                        ) : (
                          <button
                            className="proc-icon-btn"
                            title="View inspection details"
                            onClick={() => setSelectedReceipt(receipt)}
                          >
                            <FileText size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'iqc' && (
        <section className="proc-panel">
          <div className="proc-panel-heading">
            <div>
              <h2>Incoming Quality Inspection</h2>
              <p>
                Inspect received batches before releasing accepted material to
                inventory.
              </p>
            </div>
            <span className="proc-count">
              {receipts.filter(
                (receipt) => receipt.inspectionStatus === 'Awaiting IQC',
              ).length}{' '}
              pending
            </span>
          </div>

          {filteredReceipts.filter(
            (receipt) => receipt.inspectionStatus === 'Awaiting IQC',
          ).length === 0 ? (
            <div className="proc-empty">
              <ShieldCheck size={28} />
              <strong>No pending inspections</strong>
              <p>New Goods Receipts awaiting inspection will appear here.</p>
            </div>
          ) : (
            <div className="proc-table-wrap">
              <table className="proc-table">
                <thead>
                  <tr>
                    <th>GRN Number</th>
                    <th>PO Number</th>
                    <th>Material</th>
                    <th>Item Type</th>
                    <th>Received Qty</th>
                    <th>Unit</th>
                    <th>Supplier</th>
                    <th>Inspection</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReceipts
                    .filter(
                      (receipt) => receipt.inspectionStatus === 'Awaiting IQC',
                    )
                    .map((receipt) => (
                      <tr key={receipt.id}>
                        <td><strong>{receipt.id}</strong></td>
                        <td>{receipt.purchaseOrderId}</td>
                        <td>
                          <strong>{receipt.itemCode}</strong>
                          <span className="proc-cell-sub">{receipt.description}</span>
                        </td>
                        <td>{receipt.itemType || 'Select during IQC'}</td>
                        <td>{receipt.quantity} {receipt.unitOfMeasure}</td>
                        <td>{receipt.unit}</td>
                        <td>{receipt.supplierName}</td>
                        <td>
                          <button
                            className="proc-small-btn primary"
                            onClick={() => openIQCForm(receipt)}
                          >
                            <ShieldCheck size={14} /> Start IQC
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {showPOForm && selectedPR && (
        <div className="proc-modal-backdrop">
          <form className="proc-modal" onSubmit={createPurchaseOrder}>
            <div className="proc-modal-header">
              <div>
                <span>SUPPLIER ORDER</span>
                <h2>Create Purchase Order</h2>
              </div>
              <button
                type="button"
                className="proc-icon-btn"
                onClick={() => {
                  setShowPOForm(false)
                  setSelectedPR(null)
                }}
              >
                <X size={19} />
              </button>
            </div>

            <div className="proc-source-card">
              <strong>
                {selectedPR.itemCode} — {selectedPR.description}
              </strong>
              <span>
                PR: {selectedPR.id} · Work Order: {selectedPR.workOrderId}
              </span>
              <span>
                Item Type: {selectedPR.itemType || 'Not classified'}
              </span>
              <span>
                Purchase quantity: {selectedPR.quantity}{' '}
                {selectedPR.unitOfMeasure} · {selectedPR.unit}
              </span>
              <small>
                Quantity is fixed to the shortage recorded in Inventory.
              </small>
            </div>

            <div className="proc-form-grid">
              <label>
                <span>Supplier / Organisation *</span>
                <input
                  required
                  value={poForm.supplierName}
                  onChange={(e) =>
                    setPOForm({ ...poForm, supplierName: e.target.value })
                  }
                  placeholder="Supplier name"
                />
              </label>

              <label>
                <span>Supplier Contact</span>
                <input
                  value={poForm.supplierContact}
                  onChange={(e) =>
                    setPOForm({ ...poForm, supplierContact: e.target.value })
                  }
                  placeholder="Contact number"
                />
              </label>

              <label>
                <span>Supplier Email</span>
                <input
                  type="email"
                  value={poForm.supplierEmail}
                  onChange={(e) =>
                    setPOForm({ ...poForm, supplierEmail: e.target.value })
                  }
                  placeholder="supplier@example.com"
                />
              </label>

              <label>
                <span>Supplier Quotation Reference</span>
                <input
                  value={poForm.supplierQuotation}
                  onChange={(e) =>
                    setPOForm({ ...poForm, supplierQuotation: e.target.value })
                  }
                  placeholder="Quotation number"
                />
              </label>

              <label>
                <span>Unit Price (₹) *</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={poForm.unitPrice}
                  onChange={(e) =>
                    setPOForm({ ...poForm, unitPrice: e.target.value })
                  }
                />
              </label>

              <label>
                <span>Order Date *</span>
                <input
                  type="date"
                  required
                  value={poForm.orderDate}
                  onChange={(e) =>
                    setPOForm({ ...poForm, orderDate: e.target.value })
                  }
                />
              </label>

              <label>
                <span>Expected Delivery *</span>
                <input
                  type="date"
                  required
                  min={poForm.orderDate}
                  value={poForm.expectedDelivery}
                  onChange={(e) =>
                    setPOForm({
                      ...poForm,
                      expectedDelivery: e.target.value,
                    })
                  }
                />
              </label>

              <label className="wide">
                <span>Remarks</span>
                <textarea
                  rows={3}
                  value={poForm.remarks}
                  onChange={(e) =>
                    setPOForm({ ...poForm, remarks: e.target.value })
                  }
                />
              </label>
            </div>

            <div className="proc-total-preview">
              <span>Estimated PO Total</span>
              <strong>
                {formatCurrency(
                  Number(poForm.unitPrice || 0) * selectedPR.quantity,
                )}
              </strong>
            </div>

            <div className="proc-modal-footer">
              <button
                type="button"
                className="proc-secondary-btn"
                onClick={() => {
                  setShowPOForm(false)
                  setSelectedPR(null)
                }}
              >
                Cancel
              </button>
              <button type="submit" className="proc-primary-btn">
                <Plus size={16} /> Create Draft PO
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedPR && !showPOForm && (
        <div
          className="proc-modal-backdrop"
          onClick={() => setSelectedPR(null)}
        >
          <div
            className="proc-modal proc-detail-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="proc-modal-header">
              <div>
                <span>REQUISITION DETAILS</span>
                <h2>{selectedPR.id}</h2>
              </div>
              <button
                className="proc-icon-btn"
                onClick={() => setSelectedPR(null)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="proc-detail-grid">
              <div><span>Work Order</span><strong>{selectedPR.workOrderId}</strong></div>
              <div><span>Item Code</span><strong>{selectedPR.itemCode}</strong></div>
              <div><span>Item Type</span><strong>{selectedPR.itemType || 'Classification required'}</strong></div>
              <div><span>Description</span><strong>{selectedPR.description}</strong></div>
              <div><span>Material Grade</span><strong>{selectedPR.materialGrade || '—'}</strong></div>
              <div><span>Specification</span><strong>{selectedPR.specification || '—'}</strong></div>
              <div><span>Shortage Quantity</span><strong>{selectedPR.quantity} {selectedPR.unitOfMeasure}</strong></div>
              <div><span>Manufacturing Unit</span><strong>{selectedPR.unit}</strong></div>
              <div><span>Created Date</span><strong>{formatDate(selectedPR.createdAt)}</strong></div>
              <div><span>Status</span>{renderStatus(selectedPR.status)}</div>
            </div>

            <div className="proc-modal-footer">
              <button
                className="proc-secondary-btn"
                onClick={() => setSelectedPR(null)}
              >
                Close
              </button>

              {selectedPR.status === 'Draft' && (
                <button
                  className="proc-primary-btn"
                  onClick={() => submitPR(selectedPR)}
                >
                  Submit Requisition
                </button>
              )}

              {selectedPR.status === 'Submitted' &&
                !isPRLineLinked(selectedPR) && (
                  <button
                    className="proc-primary-btn"
                    onClick={() => openPOForm(selectedPR)}
                  >
                    Create Purchase Order
                  </button>
                )}
            </div>
          </div>
        </div>
      )}

      {selectedPO && !showReceiveForm && (
        <div
          className="proc-modal-backdrop"
          onClick={() => setSelectedPO(null)}
        >
          <div
            className="proc-modal proc-detail-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="proc-modal-header">
              <div>
                <span>PURCHASE ORDER DETAILS</span>
                <h2>{selectedPO.id}</h2>
              </div>
              <button
                className="proc-icon-btn"
                onClick={() => setSelectedPO(null)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="proc-detail-grid">
              <div><span>Requisition</span><strong>{selectedPO.requisitionId}</strong></div>
              <div><span>Work Order</span><strong>{selectedPO.workOrderId}</strong></div>
              <div><span>Supplier</span><strong>{selectedPO.supplierName}</strong></div>
              <div><span>Contact</span><strong>{selectedPO.supplierContact || '—'}</strong></div>
              <div><span>Supplier Email</span><strong>{selectedPO.supplierEmail || '—'}</strong></div>
              <div><span>Quotation Reference</span><strong>{selectedPO.supplierQuotation || '—'}</strong></div>
              <div><span>Item Type</span><strong>{selectedPO.itemType || 'Classification required'}</strong></div>
              <div><span>Material</span><strong>{selectedPO.itemCode} — {selectedPO.description}</strong></div>
              <div><span>Grade / Specification</span><strong>{selectedPO.materialGrade} / {selectedPO.specification}</strong></div>
              <div><span>Order Quantity</span><strong>{selectedPO.quantity} {selectedPO.unitOfMeasure}</strong></div>
              <div><span>Received Quantity</span><strong>{selectedPO.receivedQuantity} {selectedPO.unitOfMeasure}</strong></div>
              <div><span>Unit Price</span><strong>{formatCurrency(selectedPO.unitPrice)}</strong></div>
              <div><span>Total Value</span><strong>{formatCurrency(selectedPO.totalAmount)}</strong></div>
              <div><span>Order Date</span><strong>{formatDate(selectedPO.orderDate)}</strong></div>
              <div><span>Expected Delivery</span><strong>{formatDate(selectedPO.expectedDelivery)}</strong></div>
              <div><span>Manufacturing Unit</span><strong>{selectedPO.unit}</strong></div>
              <div><span>Status</span>{renderStatus(selectedPO.status)}</div>
            </div>

            {selectedPO.remarks && (
              <p className="proc-detail-remarks">{selectedPO.remarks}</p>
            )}

            <div className="proc-modal-footer proc-modal-footer-wrap">
              <button
                className="proc-secondary-btn"
                onClick={() => setSelectedPO(null)}
              >
                Close
              </button>

              {selectedPO.status === 'Draft' && (
                <button
                  className="proc-primary-btn"
                  onClick={() => updatePOStatus(selectedPO, 'Approved')}
                >
                  <CheckCircle2 size={16} /> Approve PO
                </button>
              )}

              {selectedPO.status === 'Approved' && (
                <button
                  className="proc-primary-btn"
                  onClick={() => updatePOStatus(selectedPO, 'Ordered')}
                >
                  <ShoppingCart size={16} /> Mark as Ordered
                </button>
              )}

              {['Ordered', 'Partially Received'].includes(selectedPO.status) && (
                <button
                  className="proc-primary-btn"
                  onClick={() => openReceiveForm(selectedPO)}
                >
                  <ArrowDownToLine size={16} /> Record Receipt
                </button>
              )}

              {!['Received', 'Cancelled'].includes(selectedPO.status) && (
                <button
                  className="proc-danger-btn"
                  onClick={() => updatePOStatus(selectedPO, 'Cancelled')}
                >
                  Cancel PO
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {showReceiveForm && selectedPO && (
        <div className="proc-modal-backdrop">
          <form
            className="proc-modal proc-receive-modal"
            onSubmit={recordReceipt}
          >
            <div className="proc-modal-header">
              <div>
                <span>GOODS RECEIPT</span>
                <h2>Record Material Receipt</h2>
              </div>
              <button
                type="button"
                className="proc-icon-btn"
                onClick={() => {
                  setShowReceiveForm(false)
                  setSelectedPO(null)
                }}
              >
                <X size={19} />
              </button>
            </div>

            <div className="proc-source-card">
              <strong>
                {selectedPO.itemCode} — {selectedPO.description}
              </strong>
              <span>Purchase Order: {selectedPO.id}</span>
              <span>
                Item Type: {selectedPO.itemType || 'Classification required'}
              </span>
              <span>
                Ordered: {selectedPO.quantity} {selectedPO.unitOfMeasure}
              </span>
              <span>
                Previously received: {selectedPO.receivedQuantity}{' '}
                {selectedPO.unitOfMeasure}
              </span>
              <small>
                Outstanding quantity: {selectedPO.quantity - selectedPO.receivedQuantity}{' '}
                {selectedPO.unitOfMeasure}
              </small>
            </div>

            <div className="proc-form-grid">
              <label className="wide">
                <span>Quantity Received *</span>
                <input
                  type="number"
                  min="0.001"
                  max={selectedPO.quantity - selectedPO.receivedQuantity}
                  step="0.001"
                  required
                  value={receiveQuantity}
                  onChange={(e) => setReceiveQuantity(e.target.value)}
                />
              </label>

              <label className="wide">
                <span>Receipt Remarks / Delivery Reference</span>
                <textarea
                  rows={3}
                  value={receiveRemarks}
                  onChange={(e) => setReceiveRemarks(e.target.value)}
                  placeholder="Delivery note, batch reference or remarks..."
                />
              </label>
            </div>

            <p className="proc-receipt-warning">
              <AlertCircle size={16} />
              Saving creates an individual Goods Receipt. Material remains
              unavailable for production until Incoming Quality Inspection is
              completed.
            </p>

            <div className="proc-modal-footer">
              <button
                type="button"
                className="proc-secondary-btn"
                onClick={() => {
                  setShowReceiveForm(false)
                  setSelectedPO(null)
                }}
              >
                Cancel
              </button>

              <button type="submit" className="proc-primary-btn">
                <ArrowDownToLine size={16} /> Save Receipt
              </button>
            </div>
          </form>
        </div>
      )}

      {showIQCForm && selectedReceipt && (
        <div className="proc-modal-backdrop">
          <form
            className="proc-modal proc-receive-modal"
            onSubmit={completeIQC}
          >
            <div className="proc-modal-header">
              <div>
                <span>QUALITY ASSURANCE</span>
                <h2>Incoming Quality Inspection</h2>
              </div>
              <button
                type="button"
                className="proc-icon-btn"
                onClick={() => {
                  setShowIQCForm(false)
                  setSelectedReceipt(null)
                }}
              >
                <X size={19} />
              </button>
            </div>

            <div className="proc-source-card">
              <strong>
                {selectedReceipt.itemCode} — {selectedReceipt.description}
              </strong>
              <span>Goods Receipt: {selectedReceipt.id}</span>
              <span>Purchase Order: {selectedReceipt.purchaseOrderId}</span>
              <span>Work Order: {selectedReceipt.workOrderId}</span>
              <span>Supplier: {selectedReceipt.supplierName}</span>
              <span>
                Received: {selectedReceipt.quantity} {selectedReceipt.unitOfMeasure}
              </span>
              <small>
                Manufacturing unit: {selectedReceipt.unit}. Stock will not be
                posted until this inspection is saved.
              </small>
            </div>

            <div className="proc-form-grid">
              <label>
                <span>Item Type *</span>
                <select
                  required
                  value={iqcForm.itemType}
                  onChange={(e) =>
                    setIQCForm({
                      ...iqcForm,
                      itemType: e.target.value as ItemType | '',
                    })
                  }
                >
                  <option value="">Select Item Type</option>
                  <option value="Raw Material">Raw Material</option>
                  <option value="Bought-out Item">Bought-out Item</option>
                </select>
              </label>

              <label>
                <span>Batch / Lot / Heat Number *</span>
                <input
                  required
                  value={iqcForm.batchNumber}
                  onChange={(e) =>
                    setIQCForm({ ...iqcForm, batchNumber: e.target.value })
                  }
                  placeholder="Supplier batch / heat number"
                />
              </label>

              <label>
                <span>Inspection Date *</span>
                <input
                  type="date"
                  required
                  value={iqcForm.inspectionDate}
                  onChange={(e) =>
                    setIQCForm({ ...iqcForm, inspectionDate: e.target.value })
                  }
                />
              </label>

              <label>
                <span>Inspector Name *</span>
                <input
                  required
                  value={iqcForm.inspectorName}
                  onChange={(e) =>
                    setIQCForm({ ...iqcForm, inspectorName: e.target.value })
                  }
                  placeholder="Name of quality inspector"
                />
              </label>

              <label>
                <span>Accepted Quantity *</span>
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  required
                  value={iqcForm.acceptedQuantity}
                  onChange={(e) =>
                    setIQCForm({
                      ...iqcForm,
                      acceptedQuantity: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                <span>Rejected Quantity *</span>
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  required
                  value={iqcForm.rejectedQuantity}
                  onChange={(e) =>
                    setIQCForm({
                      ...iqcForm,
                      rejectedQuantity: e.target.value,
                    })
                  }
                />
              </label>

              <label className="wide">
                <span>Storage Location for Received Batch *</span>
                <input
                  required
                  value={iqcForm.storageLocation}
                  onChange={(e) =>
                    setIQCForm({
                      ...iqcForm,
                      storageLocation: e.target.value,
                    })
                  }
                  placeholder="Enter actual rack, bin or store location"
                />
              </label>

              <label className="wide">
                <span>
                  Rejection Reason{' '}
                  {Number(iqcForm.rejectedQuantity) > 0 ? '*' : ''}
                </span>
                <textarea
                  rows={2}
                  required={Number(iqcForm.rejectedQuantity) > 0}
                  value={iqcForm.rejectionReason}
                  onChange={(e) =>
                    setIQCForm({
                      ...iqcForm,
                      rejectionReason: e.target.value,
                    })
                  }
                  placeholder="Record non-conformance details if any..."
                />
              </label>

              <label className="wide">
                <span>Inspection Remarks</span>
                <textarea
                  rows={2}
                  value={iqcForm.remarks}
                  onChange={(e) =>
                    setIQCForm({ ...iqcForm, remarks: e.target.value })
                  }
                  placeholder="Inspection observations, certificate references..."
                />
              </label>
            </div>

            <div className="proc-total-preview">
              <span>Quantity reconciliation</span>
              <strong>
                {Number(iqcForm.acceptedQuantity || 0) +
                  Number(iqcForm.rejectedQuantity || 0)}{' '}
                / {selectedReceipt.quantity} {selectedReceipt.unitOfMeasure}
              </strong>
              <small>
                Accepted + Rejected must equal the total received quantity.
              </small>
            </div>

            <p className="proc-receipt-warning">
              <AlertCircle size={16} />
              Completing IQC posts the received quantity to the selected
              inventory item and records rejected quantity separately.
              Rejected quantity is excluded from usable stock.
            </p>

            <div className="proc-modal-footer">
              <button
                type="button"
                className="proc-secondary-btn"
                onClick={() => {
                  setShowIQCForm(false)
                  setSelectedReceipt(null)
                }}
              >
                Cancel
              </button>

              <button type="submit" className="proc-primary-btn">
                <ShieldCheck size={16} /> Complete Inspection &amp; Post Stock
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedReceipt && !showIQCForm && (
        <div
          className="proc-modal-backdrop"
          onClick={() => setSelectedReceipt(null)}
        >
          <div
            className="proc-modal proc-detail-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="proc-modal-header">
              <div>
                <span>GOODS RECEIPT / INSPECTION DETAILS</span>
                <h2>{selectedReceipt.id}</h2>
              </div>
              <button
                className="proc-icon-btn"
                onClick={() => setSelectedReceipt(null)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="proc-detail-grid">
              <div><span>Purchase Order</span><strong>{selectedReceipt.purchaseOrderId}</strong></div>
              <div><span>Work Order</span><strong>{selectedReceipt.workOrderId}</strong></div>
              <div><span>Item Code</span><strong>{selectedReceipt.itemCode}</strong></div>
              <div><span>Description</span><strong>{selectedReceipt.description}</strong></div>
              <div><span>Item Type</span><strong>{selectedReceipt.itemType || 'Classification required'}</strong></div>
              <div><span>Material Grade</span><strong>{selectedReceipt.materialGrade || '—'}</strong></div>
              <div><span>Specification</span><strong>{selectedReceipt.specification || '—'}</strong></div>
              <div><span>Received Quantity</span><strong>{selectedReceipt.quantity} {selectedReceipt.unitOfMeasure}</strong></div>
              <div><span>Supplier</span><strong>{selectedReceipt.supplierName}</strong></div>
              <div><span>Manufacturing Unit</span><strong>{selectedReceipt.unit}</strong></div>
              <div><span>Receipt Date</span><strong>{formatDate(selectedReceipt.receiptDate)}</strong></div>
              <div><span>IQC Status</span>{renderStatus(selectedReceipt.inspectionStatus)}</div>
              <div><span>Inspection ID</span><strong>{selectedReceipt.inspectionId || '—'}</strong></div>
              <div><span>Batch / Lot / Heat Number</span><strong>{selectedReceipt.batchNumber || '—'}</strong></div>
              <div><span>Inspector</span><strong>{selectedReceipt.inspectorName || '—'}</strong></div>
              <div><span>Inspection Date</span><strong>{formatDate(selectedReceipt.inspectionDate)}</strong></div>
              <div><span>Accepted Quantity</span><strong>{selectedReceipt.acceptedQuantity ?? '—'}</strong></div>
              <div><span>Rejected Quantity</span><strong>{selectedReceipt.rejectedQuantity ?? '—'}</strong></div>
              <div><span>Storage Location</span><strong>{selectedReceipt.storageLocation || '—'}</strong></div>
              <div><span>Rejection Reason</span><strong>{selectedReceipt.rejectionReason || '—'}</strong></div>
            </div>

            <div className="proc-modal-footer">
              <button
                className="proc-secondary-btn"
                onClick={() => setSelectedReceipt(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
