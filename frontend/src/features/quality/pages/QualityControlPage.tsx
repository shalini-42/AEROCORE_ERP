
import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  FlaskConical,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import './QualityControlPage.css'

type Unit = 'Peenya' | 'Hebbal' | 'Devanahalli'
type InspectionType =
  | 'Incoming Inspection'
  | 'In-Process Inspection'
  | 'Final Inspection'
  | 'First Article Inspection'
  | 'Dimensional Inspection'
  | 'Testing'
type InspectionStatus =
  | 'Pending'
  | 'In Progress'
  | 'Passed'
  | 'Failed'
  | 'Conditional Approval'
type NCRStatus = 'Open' | 'Under Investigation' | 'Rework' | 'Closed'
type Priority = 'Low' | 'Medium' | 'High' | 'Critical'
type Tab = 'Overview' | 'Inspections' | 'NCR & CAPA'

interface InspectionRecord {
  id: string
  type: InspectionType
  reference: string
  workOrderId: string
  partNumber: string
  componentName: string
  customer: string
  unit: Unit
  quantity: number
  inspectedQuantity: number
  acceptedQuantity: number
  rejectedQuantity: number
  inspectionDate: string
  inspector: string
  drawingRevision: string
  checklist: string
  findings: string
  status: InspectionStatus
  goodsReceiptId?: string
  materialGrade?: string
  specification?: string
  inventoryPosted?: boolean
  createdAt: string
  updatedAt: string
}

interface NCRRecord {
  id: string
  inspectionId: string
  reference: string
  partNumber: string
  componentName: string
  unit: Unit
  quantityAffected: number
  defectDescription: string
  rootCause: string
  containmentAction: string
  correctiveAction: string
  preventiveAction: string
  responsiblePerson: string
  targetDate: string
  priority: Priority
  status: NCRStatus
  createdAt: string
}

interface GoodsReceipt {
  id: string
  purchaseOrderId: string
  requisitionId: string
  workOrderId: string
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
  inspectionStatus: 'Awaiting IQC' | 'Inspected'
  inspectionId?: string
  createdAt: string
  itemType?: 'Raw Material' | 'Bought-out Item'
}

interface InventoryItem {
  id: string
  itemCode: string
  description: string
  itemType: 'Raw Material' | 'Bought-out Item'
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

interface ProductionJob {
  id: string
  workOrderId: string
  customer: string
  customerPO: string
  partNumber: string
  componentName: string
  drawingRevision: string
  unit: Unit
  plannedQuantity: number
  completedQuantity: number
  status: string
}

const INSPECTION_KEY = 'aerocore_quality_inspections'
const NCR_KEY = 'aerocore_quality_ncrs'
const RECEIPT_KEY = 'aerocore_goods_receipts'
const STOCK_KEY = 'aerocore_inventory_items'
const INVENTORY_LEDGER_KEY = 'aerocore_inventory_receipts'
const JOB_KEY = 'aerocore_production_orders'

const units: Unit[] = ['Peenya', 'Hebbal', 'Devanahalli']

const inspectionTypes: InspectionType[] = [
  'Incoming Inspection',
  'In-Process Inspection',
  'Final Inspection',
  'First Article Inspection',
  'Dimensional Inspection',
  'Testing',
]

const inspectionStatuses: InspectionStatus[] = [
  'Pending',
  'In Progress',
  'Passed',
  'Failed',
  'Conditional Approval',
]

const initialInspectionForm = {
  type: 'Incoming Inspection' as InspectionType,
  reference: '',
  workOrderId: '',
  partNumber: '',
  componentName: '',
  customer: '',
  unit: 'Peenya' as Unit,
  quantity: '',
  inspectedQuantity: '',
  acceptedQuantity: '',
  rejectedQuantity: '',
  inspectionDate: new Date().toISOString().slice(0, 10),
  inspector: '',
  drawingRevision: '',
  checklist: '',
  findings: '',
  status: 'Pending' as InspectionStatus,
}

const initialNCRForm = {
  inspectionId: '',
  partNumber: '',
  componentName: '',
  unit: 'Peenya' as Unit,
  quantityAffected: '',
  defectDescription: '',
  rootCause: '',
  containmentAction: '',
  correctiveAction: '',
  preventiveAction: '',
  responsiblePerson: '',
  targetDate: '',
  priority: 'Medium' as Priority,
  status: 'Open' as NCRStatus,
}

function readStorage<T>(key: string, fallback: T[] = []): T[] {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T[] : fallback
  } catch {
    return fallback
  }
}

function saveStorage<T>(key: string, value: T[]) {
  localStorage.setItem(key, JSON.stringify(value))
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`
}

function statusClass(value: string) {
  return value.toLowerCase().replaceAll(' ', '-')
}

function validNumber(value: number) {
  return Number.isFinite(value) && value >= 0
}

function validateInspectionQuantities(record: InspectionRecord) {
  const {
    quantity,
    inspectedQuantity,
    acceptedQuantity,
    rejectedQuantity,
  } = record

  if (
    !Number.isFinite(quantity) ||
    quantity <= 0 ||
    !validNumber(inspectedQuantity) ||
    !validNumber(acceptedQuantity) ||
    !validNumber(rejectedQuantity)
  ) {
    return 'Enter valid non-negative inspection quantities.'
  }

  if (inspectedQuantity > quantity) {
    return 'Inspected quantity cannot exceed the total quantity.'
  }

  if (acceptedQuantity + rejectedQuantity > inspectedQuantity) {
    return 'Accepted plus rejected quantity cannot exceed inspected quantity.'
  }

  return ''
}

function validateInspectionClosure(record: InspectionRecord) {
  const quantityError = validateInspectionQuantities(record)
  if (quantityError) return quantityError

  if (record.inspectedQuantity !== record.quantity) {
    return 'Complete inspection of the full quantity before passing this record.'
  }

  if (
    record.acceptedQuantity + record.rejectedQuantity !==
    record.inspectedQuantity
  ) {
    return 'Classify every inspected unit as accepted or rejected before passing.'
  }

  if (!record.inspector.trim()) {
    return 'Inspector name is required before passing the inspection.'
  }

  if (!record.inspectionDate) {
    return 'Inspection date is required.'
  }

  return ''
}

export function QualityControlPage() {
  const [activeTab, setActiveTab] = useState<Tab>('Overview')
  const [inspections, setInspections] = useState<InspectionRecord[]>([])
  const [ncrs, setNcrs] = useState<NCRRecord[]>([])
  const [goodsReceipts, setGoodsReceipts] = useState<GoodsReceipt[]>([])
  const [productionJobs, setProductionJobs] = useState<ProductionJob[]>([])
  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState('All Units')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [showInspectionForm, setShowInspectionForm] = useState(false)
  const [showNCRForm, setShowNCRForm] = useState(false)
  const [selectedInspection, setSelectedInspection] =
    useState<InspectionRecord | null>(null)
  const [selectedNCR, setSelectedNCR] = useState<NCRRecord | null>(null)
  const [inspectionForm, setInspectionForm] = useState(initialInspectionForm)
  const [ncrForm, setNCRForm] = useState(initialNCRForm)
  const [formError, setFormError] = useState('')
  const [toast, setToast] = useState('')

  const reloadData = () => {
    setInspections(readStorage<InspectionRecord>(INSPECTION_KEY))
    setNcrs(readStorage<NCRRecord>(NCR_KEY))
    setGoodsReceipts(readStorage<GoodsReceipt>(RECEIPT_KEY))
    setProductionJobs(readStorage<ProductionJob>(JOB_KEY))
  }

  useEffect(() => {
    reloadData()
  }, [])

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 3500)
  }

  const saveInspections = (records: InspectionRecord[]) => {
    saveStorage(INSPECTION_KEY, records)
    setInspections(records)
  }

  const saveNCRs = (records: NCRRecord[]) => {
    saveStorage(NCR_KEY, records)
    setNcrs(records)
  }

  const stats = useMemo(() => ({
    total: inspections.length,
    pending: inspections.filter((item) =>
      item.status === 'Pending' || item.status === 'In Progress',
    ).length,
    passed: inspections.filter((item) => item.status === 'Passed').length,
    failed: inspections.filter((item) => item.status === 'Failed').length,
    openNCRs: ncrs.filter((item) => item.status !== 'Closed').length,
    closedNCRs: ncrs.filter((item) => item.status === 'Closed').length,
  }), [inspections, ncrs])

  const filteredInspections = useMemo(() => inspections.filter((item) => {
    const term = search.toLowerCase()
    const matchesSearch =
      item.id.toLowerCase().includes(term) ||
      item.partNumber.toLowerCase().includes(term) ||
      item.componentName.toLowerCase().includes(term) ||
      item.reference.toLowerCase().includes(term) ||
      item.customer.toLowerCase().includes(term)

    const matchesUnit = unitFilter === 'All Units' || item.unit === unitFilter
    const matchesStatus =
      statusFilter === 'All Statuses' || item.status === statusFilter

    return matchesSearch && matchesUnit && matchesStatus
  }), [inspections, search, unitFilter, statusFilter])

  const filteredNCRs = useMemo(() => ncrs.filter((item) => {
    const term = search.toLowerCase()
    const matchesSearch =
      item.id.toLowerCase().includes(term) ||
      item.partNumber.toLowerCase().includes(term) ||
      item.componentName.toLowerCase().includes(term) ||
      item.defectDescription.toLowerCase().includes(term)

    const matchesUnit = unitFilter === 'All Units' || item.unit === unitFilter
    const matchesStatus =
      statusFilter === 'All Statuses' || item.status === statusFilter

    return matchesSearch && matchesUnit && matchesStatus
  }), [ncrs, search, unitFilter, statusFilter])

  // Receipts with an existing failed or pending IQC are managed through
  // that inspection record rather than creating duplicate IQC records.
  const incomingCandidates = goodsReceipts.filter((receipt) => {
    const alreadyHasInspection = inspections.some(
      (item) => item.goodsReceiptId === receipt.id,
    )

    return receipt.inspectionStatus === 'Awaiting IQC' && !alreadyHasInspection
  })

  const productionCandidates = productionJobs.filter((job) =>
    ['Planned', 'In Progress', 'Completed'].includes(job.status),
  )

  const openInspectionForm = (type?: InspectionType) => {
    setInspectionForm({
      ...initialInspectionForm,
      type: type ?? 'Incoming Inspection',
    })
    setFormError('')
    setShowInspectionForm(true)
  }

  const createInspection = () => {
    const quantity = Number(inspectionForm.quantity)
    const inspected = Number(inspectionForm.inspectedQuantity)
    const accepted = Number(inspectionForm.acceptedQuantity)
    const rejected = Number(inspectionForm.rejectedQuantity)

    if (!inspectionForm.partNumber.trim()) {
      setFormError('Part number is required.')
      return
    }

    if (!inspectionForm.inspector.trim()) {
      setFormError('Inspector name is required.')
      return
    }

    if (!inspectionForm.inspectionDate) {
      setFormError('Inspection date is required.')
      return
    }

    const recordForValidation: InspectionRecord = {
      ...inspectionForm,
      id: 'validation',
      quantity,
      inspectedQuantity: inspected,
      acceptedQuantity: accepted,
      rejectedQuantity: rejected,
      createdAt: '',
      updatedAt: '',
    }

    const quantityError = validateInspectionQuantities(recordForValidation)
    if (quantityError) {
      setFormError(quantityError)
      return
    }

    if (inspectionForm.status === 'Passed') {
      const closureError = validateInspectionClosure(recordForValidation)
      if (closureError) {
        setFormError(closureError)
        return
      }
    }

    const record: InspectionRecord = {
      ...inspectionForm,
      id: makeId('AERO-QC'),
      quantity,
      inspectedQuantity: inspected,
      acceptedQuantity: accepted,
      rejectedQuantity: rejected,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    const latest = readStorage<InspectionRecord>(INSPECTION_KEY)
    saveInspections([record, ...latest])
    setShowInspectionForm(false)
    setInspectionForm(initialInspectionForm)
    notify('Inspection record created successfully.')
  }

  // Posts the incoming receipt once. Rejected quantity is tracked separately
  // and must not be treated as usable inventory by the Inventory module.
 
  // Posts the incoming receipt once. Rejected quantity is tracked separately
  // and must not be treated as usable inventory by the Inventory module.
  const postIncomingInspectionToInventory = (
    record: InspectionRecord,
  ): boolean => {
    if (!record.goodsReceiptId) return true

    const latestReceipts = readStorage<GoodsReceipt>(RECEIPT_KEY)
    const receipt = latestReceipts.find(
      (item) => item.id === record.goodsReceiptId,
    )

    if (!receipt) {
      notify('Goods Receipt not found. Inventory was not updated.')
      return false
    }

    // Block receipts already inspected or processed by Procurement.
    if (
      receipt.inspectionStatus !== 'Awaiting IQC' ||
      Boolean(receipt.inspectionId)
    ) {
      notify(
        'This Goods Receipt has already been inspected or processed. No inventory was added.',
      )
      return false
    }

    const latestLedger = readStorage<InventoryReceiptLedger>(
      INVENTORY_LEDGER_KEY,
    )

    if (latestLedger.some((item) => item.goodsReceiptId === receipt.id)) {
      notify('This Goods Receipt has already been posted to Inventory.')
      return false
    }

    const closureError = validateInspectionClosure(record)
    if (closureError) {
      notify(closureError)
      return false
    }

    if (record.quantity !== receipt.quantity) {
      notify(
        'Inspection total quantity does not match the Goods Receipt quantity.',
      )
      return false
    }

    const latestStock = readStorage<InventoryItem>(STOCK_KEY)
    const now = new Date().toISOString()

    const matchingIndex = latestStock.findIndex(
      (item) =>
        item.itemCode === receipt.itemCode &&
        item.materialGrade === receipt.materialGrade &&
        item.specification === receipt.specification &&
        item.unitOfMeasure === receipt.unitOfMeasure &&
        item.unit === receipt.unit,
    )

    const totalReceived =
      record.acceptedQuantity + record.rejectedQuantity

    const updatedStock = [...latestStock]

    if (matchingIndex >= 0) {
      const existing = updatedStock[matchingIndex]

      updatedStock[matchingIndex] = {
        ...existing,
        totalQuantity: existing.totalQuantity + totalReceived,
        rejectedQuantity:
          existing.rejectedQuantity + record.rejectedQuantity,
        updatedAt: now,
      }
    } else {
      const newItem: InventoryItem = {
        id: makeId('AERO-STK'),
        itemCode: receipt.itemCode,
        description: receipt.description,
        itemType: receipt.itemType ?? 'Raw Material',
        materialGrade: receipt.materialGrade,
        specification: receipt.specification,
        unitOfMeasure: receipt.unitOfMeasure,
        unit: receipt.unit,
        totalQuantity: totalReceived,
        reservedQuantity: 0,
        rejectedQuantity: record.rejectedQuantity,
        minimumStock: 0,
        location: 'Incoming Inspection',
        updatedAt: now,
      }

      updatedStock.unshift(newItem)
    }

    const ledgerEntry: InventoryReceiptLedger = {
      id: makeId('AERO-IR'),
      goodsReceiptId: receipt.id,
      inspectionId: record.id,
      itemCode: receipt.itemCode,
      unit: receipt.unit,
      acceptedQuantity: record.acceptedQuantity,
      rejectedQuantity: record.rejectedQuantity,
      postedAt: now,
    }

    // Recheck both receipt and ledger immediately before writing.
    const finalReceipts = readStorage<GoodsReceipt>(RECEIPT_KEY)
    const finalReceipt = finalReceipts.find(
      (item) => item.id === receipt.id,
    )

    const finalLedger = readStorage<InventoryReceiptLedger>(
      INVENTORY_LEDGER_KEY,
    )

    if (
      !finalReceipt ||
      finalReceipt.inspectionStatus !== 'Awaiting IQC' ||
      Boolean(finalReceipt.inspectionId) ||
      finalLedger.some((item) => item.goodsReceiptId === receipt.id)
    ) {
      notify(
        'This Goods Receipt was already processed. No duplicate stock was added.',
      )
      return false
    }

    saveStorage(STOCK_KEY, updatedStock)
    saveStorage(INVENTORY_LEDGER_KEY, [ledgerEntry, ...finalLedger])

    const updatedReceipts = finalReceipts.map((item) =>
      item.id === receipt.id
        ? {
            ...item,
            inspectionStatus: 'Inspected' as const,
            inspectionId: record.id,
          }
        : item,
    )

    saveStorage(RECEIPT_KEY, updatedReceipts)
    setGoodsReceipts(updatedReceipts)

    return true
  }


  // Save the editable inspection modal as one controlled update.
  const saveInspectionChanges = () => {
    if (!selectedInspection) return

    const latest = readStorage<InspectionRecord>(INSPECTION_KEY)
    const existing = latest.find((item) => item.id === selectedInspection.id)

    if (!existing) {
      notify('Inspection record not found. Refresh and try again.')
      return
    }

    if (existing.inventoryPosted) {
      notify('This inspection has already been posted to Inventory and is locked.')
      return
    }

    if (!selectedInspection.inspector.trim()) {
      notify('Inspector name is required.')
      return
    }

    if (!selectedInspection.inspectionDate) {
      notify('Inspection date is required.')
      return
    }

    if (!selectedInspection.partNumber.trim()) {
      notify('Part number is required.')
      return
    }

    const quantityError = validateInspectionQuantities(selectedInspection)
    if (quantityError) {
      notify(quantityError)
      return
    }

    if (
      selectedInspection.goodsReceiptId &&
      selectedInspection.quantity !== existing.quantity
    ) {
      notify('The linked Goods Receipt quantity cannot be changed from Quality Control.')
      return
    }

    if (selectedInspection.status === 'Passed') {
      const closureError = validateInspectionClosure(selectedInspection)
      if (closureError) {
        notify(closureError)
        return
      }

      if (selectedInspection.goodsReceiptId) {
        const posted = postIncomingInspectionToInventory(selectedInspection)
        if (!posted) return
      }
    }

    const updatedRecord: InspectionRecord = {
      ...selectedInspection,
      inventoryPosted:
        selectedInspection.goodsReceiptId &&
        selectedInspection.status === 'Passed'
          ? true
          : existing.inventoryPosted,
      updatedAt: new Date().toISOString(),
    }

    const updated = latest.map((item) =>
      item.id === updatedRecord.id ? updatedRecord : item,
    )

    saveInspections(updated)
    setSelectedInspection(null)

    if (updatedRecord.goodsReceiptId && updatedRecord.status === 'Passed') {
      notify(
        `IQC passed. ${updatedRecord.acceptedQuantity} accepted and ${updatedRecord.rejectedQuantity} rejected units posted to Inventory.`,
      )
    } else {
      notify('Inspection details saved successfully.')
    }
  }

  const openNCRForm = (inspection?: InspectionRecord) => {
    setNCRForm({
      ...initialNCRForm,
      inspectionId: inspection?.id ?? '',
      partNumber: inspection?.partNumber ?? '',
      componentName: inspection?.componentName ?? '',
      unit: inspection?.unit ?? 'Peenya',
    })
    setFormError('')
    setShowNCRForm(true)
  }

  const createNCR = () => {
    if (!ncrForm.partNumber.trim()) {
      setFormError('Part number is required.')
      return
    }

    if (!ncrForm.defectDescription.trim()) {
      setFormError('Defect description is required.')
      return
    }

    if (!ncrForm.responsiblePerson.trim()) {
      setFormError('Responsible person is required.')
      return
    }

    const quantity = Number(ncrForm.quantityAffected)

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setFormError('Enter a valid affected quantity.')
      return
    }

    const record: NCRRecord = {
      ...ncrForm,
      id: makeId('AERO-NCR'),
      reference: ncrForm.inspectionId || 'Manual NCR',
      quantityAffected: quantity,
      createdAt: new Date().toISOString(),
    }

    const latest = readStorage<NCRRecord>(NCR_KEY)
    saveNCRs([record, ...latest])
    setShowNCRForm(false)
    setNCRForm(initialNCRForm)
    notify('Non-Conformance Report created successfully.')
  }

  const saveNCRChanges = () => {
    if (!selectedNCR) return

    if (!selectedNCR.responsiblePerson.trim()) {
      notify('Responsible person is required.')
      return
    }

    if (selectedNCR.status === 'Closed') {
      const missing: string[] = []

      if (!selectedNCR.rootCause.trim()) missing.push('Root Cause')
      if (!selectedNCR.containmentAction.trim()) missing.push('Containment Action')
      if (!selectedNCR.correctiveAction.trim()) missing.push('Corrective Action')
      if (!selectedNCR.preventiveAction.trim()) missing.push('Preventive Action')
      if (!selectedNCR.responsiblePerson.trim()) missing.push('Responsible Person')
      if (!selectedNCR.targetDate) missing.push('Target Closure Date')

      if (missing.length > 0) {
        notify(`Cannot close NCR. Complete: ${missing.join(', ')}.`)
        return
      }
    }

    const latest = readStorage<NCRRecord>(NCR_KEY)
    const updated = latest.map((item) =>
      item.id === selectedNCR.id ? selectedNCR : item,
    )

    saveNCRs(updated)
    setSelectedNCR(null)
    notify('NCR / CAPA updated successfully.')
  }

  const createFromGoodsReceipt = (receipt: GoodsReceipt) => {
    const latestReceipts = readStorage<GoodsReceipt>(RECEIPT_KEY)
    const currentReceipt = latestReceipts.find(
      (item) => item.id === receipt.id,
    )

    if (!currentReceipt || currentReceipt.inspectionStatus !== 'Awaiting IQC') {
      notify('This Goods Receipt is no longer awaiting inspection.')
      reloadData()
      return
    }

    const latestInspections = readStorage<InspectionRecord>(INSPECTION_KEY)
    if (latestInspections.some((item) => item.goodsReceiptId === receipt.id)) {
      notify('An incoming inspection already exists for this Goods Receipt.')
      reloadData()
      return
    }

    const record: InspectionRecord = {
      id: makeId('AERO-QC'),
      type: 'Incoming Inspection',
      reference: receipt.id,
      workOrderId: receipt.workOrderId || '',
      partNumber: receipt.itemCode,
      componentName: receipt.description,
      customer: '',
      unit: receipt.unit,
      quantity: receipt.quantity,
      inspectedQuantity: 0,
      acceptedQuantity: 0,
      rejectedQuantity: 0,
      inspectionDate: new Date().toISOString().slice(0, 10),
      inspector: '',
      drawingRevision: '',
      checklist:
        'Material certificate, grade verification, specification, quantity, dimensions and supplier documents.',
      findings: receipt.remarks || '',
      status: 'Pending',
      goodsReceiptId: receipt.id,
      materialGrade: receipt.materialGrade,
      specification: receipt.specification,
      inventoryPosted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    saveInspections([record, ...latestInspections])
    setActiveTab('Inspections')
    setSelectedInspection(record)
    notify(`IQC ${record.id} created. Enter inspection results to continue.`)
  }

  const createFromProduction = (
    job: ProductionJob,
    type: InspectionType,
  ) => {
    const latestInspections = readStorage<InspectionRecord>(INSPECTION_KEY)

    const alreadyExists = latestInspections.some(
      (item) =>
        item.workOrderId === job.workOrderId &&
        item.type === type,
    )

    if (alreadyExists) {
      notify(`A ${type.toLowerCase()} record already exists for this work order.`)
      return
    }

    const record: InspectionRecord = {
      id: makeId('AERO-QC'),
      type,
      reference: job.id,
      workOrderId: job.workOrderId,
      partNumber: job.partNumber,
      componentName: job.componentName,
      customer: job.customer,
      unit: job.unit,
      quantity: job.completedQuantity || job.plannedQuantity,
      inspectedQuantity: 0,
      acceptedQuantity: 0,
      rejectedQuantity: 0,
      inspectionDate: new Date().toISOString().slice(0, 10),
      inspector: '',
      drawingRevision: job.drawingRevision ?? '',
      checklist: '',
      findings: '',
      status: 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    saveInspections([record, ...latestInspections])
    setActiveTab('Inspections')
    setSelectedInspection(record)
    notify(`${type} record created. Enter inspection results to continue.`)
  }

  const exportInspections = () => {
    const headers = [
      'Inspection ID',
      'Type',
      'Reference',
      'Work Order',
      'Part Number',
      'Component',
      'Unit',
      'Quantity',
      'Inspected',
      'Accepted',
      'Rejected',
      'Inspector',
      'Date',
      'Status',
      'Goods Receipt',
    ]

    const rows = inspections.map((item) => [
      item.id,
      item.type,
      item.reference,
      item.workOrderId,
      item.partNumber,
      item.componentName,
      item.unit,
      item.quantity,
      item.inspectedQuantity,
      item.acceptedQuantity,
      item.rejectedQuantity,
      item.inspector,
      item.inspectionDate,
      item.status,
      item.goodsReceiptId || '',
    ])

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) =>
          `"${String(value ?? '').replaceAll('"', '""')}"`,
        ).join(','),
      )
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'aerocore-quality-inspections.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const updateSelectedInspection = (
    changes: Partial<InspectionRecord>,
  ) => {
    setSelectedInspection((current) =>
      current ? { ...current, ...changes } : current,
    )
  }

  return (
    <div className="quality-control-page">
      <div className="quality-page-header">
        <div>
          <div className="quality-eyebrow">AEROCORE / MANUFACTURING</div>
          <div className="quality-title-row">
            <div className="quality-title-icon">
              <ShieldCheck size={25} />
            </div>
            <div>
              <h1>Quality Control</h1>
              <p>Inspection, non-conformance and corrective action management</p>
            </div>
          </div>
        </div>

        <div className="quality-header-actions">
          <button className="quality-outline-btn" onClick={reloadData}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button className="quality-primary-btn" onClick={() => openInspectionForm()}>
            <Plus size={16} /> New Inspection
          </button>
        </div>
      </div>

      <div className="quality-control-banner">
        <ShieldCheck size={19} />
        <div>
          <strong>Quality traceability</strong>
          <p>
            Record inspection results against individual incoming material
            receipts, production work orders and finished components. Passed
            incoming receipts update Inventory with accepted and rejected
            quantities separately.
          </p>
        </div>
      </div>

      <div className="quality-stats-grid">
        <div className="quality-stat-card">
          <div className="quality-stat-icon blue"><ClipboardCheck size={20} /></div>
          <span>Total Inspections</span>
          <strong>{stats.total}</strong>
          <small>All recorded inspections</small>
        </div>
        <div className="quality-stat-card">
          <div className="quality-stat-icon amber"><Activity size={20} /></div>
          <span>Pending / In Progress</span>
          <strong>{stats.pending}</strong>
          <small>Awaiting inspection closure</small>
        </div>
        <div className="quality-stat-card">
          <div className="quality-stat-icon green"><CheckCircle2 size={20} /></div>
          <span>Passed Inspections</span>
          <strong>{stats.passed}</strong>
          <small>Accepted inspection records</small>
        </div>
        <div className="quality-stat-card">
          <div className="quality-stat-icon red"><AlertTriangle size={20} /></div>
          <span>Open NCRs</span>
          <strong>{stats.openNCRs}</strong>
          <small>{stats.closedNCRs} closed reports</small>
        </div>
      </div>

      <div className="quality-tabs">
        {(['Overview', 'Inspections', 'NCR & CAPA'] as Tab[]).map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? 'active' : ''}
            onClick={() => {
              setActiveTab(tab)
              setSearch('')
              setStatusFilter('All Statuses')
            }}
          >
            {tab === 'Overview' && <Activity size={15} />}
            {tab === 'Inspections' && <ClipboardCheck size={15} />}
            {tab === 'NCR & CAPA' && <AlertTriangle size={15} />}
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Overview' && (
        <div className="quality-overview">
          <div className="quality-overview-grid">
            <section className="quality-panel">
              <div className="quality-panel-heading">
                <div>
                  <h2>Inspection Workflow</h2>
                  <p>Choose the inspection stage to create a record.</p>
                </div>
                <FlaskConical size={20} />
              </div>

              <div className="quality-workflow-list">
                {inspectionTypes.map((type, index) => (
                  <button
                    key={type}
                    className="quality-workflow-item"
                    onClick={() => openInspectionForm(type)}
                  >
                    <span className="quality-workflow-number">{index + 1}</span>
                    <span>
                      <strong>{type}</strong>
                      <small>
                        {type === 'Incoming Inspection'
                          ? 'Verify supplier material and bought-out items.'
                          : type === 'In-Process Inspection'
                            ? 'Inspect components during machining and production.'
                            : type === 'Final Inspection'
                              ? 'Verify completed components before dispatch.'
                              : type === 'First Article Inspection'
                                ? 'Record first-off component verification.'
                                : type === 'Dimensional Inspection'
                                  ? 'Record dimensional and drawing compliance.'
                                  : 'Record functional and material testing results.'}
                      </small>
                    </span>
                    <Plus size={17} />
                  </button>
                ))}
              </div>
            </section>

            <section className="quality-panel">
              <div className="quality-panel-heading">
                <div>
                  <h2>Incoming Material Queue</h2>
                  <p>Individual Goods Receipts awaiting incoming quality inspection.</p>
                </div>
                <PackageCheck size={20} />
              </div>

              {incomingCandidates.length === 0 ? (
                <div className="quality-empty">
                  No new Goods Receipts are currently awaiting IQC.
                  Existing IQC records can be opened from the Inspection Register.
                </div>
              ) : (
                <div className="quality-source-list">
                  {incomingCandidates.slice(0, 5).map((receipt) => (
                    <div className="quality-source-item" key={receipt.id}>
                      <div>
                        <strong>{receipt.itemCode}</strong>
                        <span>{receipt.description}</span>
                        <small>
                          GRN: {receipt.id} · {receipt.quantity} {receipt.unitOfMeasure}
                        </small>
                        <small>
                          {receipt.supplierName || 'Supplier not specified'} · {receipt.unit}
                        </small>
                      </div>
                      <button
                        className="quality-small-btn"
                        onClick={() => createFromGoodsReceipt(receipt)}
                      >
                        Create IQC
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="quality-panel quality-panel-wide">
              <div className="quality-panel-heading">
                <div>
                  <h2>Production Inspection Queue</h2>
                  <p>Create in-process or final inspections from production jobs.</p>
                </div>
                <Activity size={20} />
              </div>

              {productionCandidates.length === 0 ? (
                <div className="quality-empty">
                  No production jobs are currently available.
                </div>
              ) : (
                <div className="quality-table-wrap">
                  <table className="quality-table">
                    <thead>
                      <tr>
                        <th>Production Job</th>
                        <th>Part Number</th>
                        <th>Work Order</th>
                        <th>Unit</th>
                        <th>Job Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productionCandidates.slice(0, 8).map((job) => (
                        <tr key={job.id}>
                          <td>{job.id}</td>
                          <td>
                            <strong>{job.partNumber}</strong>
                            <small>{job.componentName}</small>
                          </td>
                          <td>{job.workOrderId}</td>
                          <td>{job.unit}</td>
                          <td>
                            <span className={`quality-status ${statusClass(job.status)}`}>
                              {job.status}
                            </span>
                          </td>
                          <td>
                            <div className="quality-inline-actions">
                              <button
                                onClick={() => createFromProduction(job, 'In-Process Inspection')}
                              >
                                In-Process
                              </button>
                              <button
                                onClick={() => createFromProduction(job, 'Final Inspection')}
                              >
                                Final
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
          </div>

          <section className="quality-panel quality-recent-panel">
            <div className="quality-panel-heading">
              <div>
                <h2>Recent Inspection Records</h2>
                <p>Latest quality activities across all units.</p>
              </div>
              <button
                className="quality-text-btn"
                onClick={() => setActiveTab('Inspections')}
              >
                View all
              </button>
            </div>

            {inspections.length === 0 ? (
              <div className="quality-empty">
                No inspection records yet. Create an inspection to get started.
              </div>
            ) : (
              <div className="quality-table-wrap">
                <table className="quality-table">
                  <thead>
                    <tr>
                      <th>Inspection ID</th>
                      <th>Type</th>
                      <th>Part Number</th>
                      <th>Unit</th>
                      <th>Inspector</th>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inspections.slice(0, 6).map((item) => (
                      <tr key={item.id}>
                        <td>{item.id}</td>
                        <td>{item.type}</td>
                        <td>
                          <strong>{item.partNumber}</strong>
                          <small>{item.componentName}</small>
                        </td>
                        <td>{item.unit}</td>
                        <td>{item.inspector || 'Not assigned'}</td>
                        <td>{item.inspectionDate}</td>
                        <td>
                          <span className={`quality-status ${statusClass(item.status)}`}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'Inspections' && (
        <section className="quality-panel">
          <div className="quality-panel-heading">
            <div>
              <h2>Inspection Register</h2>
              <p>Search, review and update inspection records.</p>
            </div>
            <button className="quality-outline-btn" onClick={exportInspections}>
              <ArrowDownToLine size={15} /> Export CSV
            </button>
          </div>

          <div className="quality-toolbar">
            <div className="quality-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search inspection, part number, component..."
              />
            </div>
            <select value={unitFilter} onChange={(event) => setUnitFilter(event.target.value)}>
              <option>All Units</option>
              {units.map((unit) => <option key={unit}>{unit}</option>)}
            </select>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option>All Statuses</option>
              {inspectionStatuses.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
            <button className="quality-primary-btn" onClick={() => openInspectionForm()}>
              <Plus size={15} /> New
            </button>
          </div>

          <div className="quality-table-wrap">
            <table className="quality-table">
              <thead>
                <tr>
                  <th>Inspection ID</th>
                  <th>Inspection Type</th>
                  <th>Part / Component</th>
                  <th>Reference</th>
                  <th>Unit</th>
                  <th>Inspected</th>
                  <th>Accepted / Rejected</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredInspections.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.type}</td>
                    <td>
                      <strong>{item.partNumber}</strong>
                      <small>{item.componentName}</small>
                    </td>
                    <td>{item.reference || item.workOrderId || '—'}</td>
                    <td>{item.unit}</td>
                    <td>{item.inspectedQuantity} / {item.quantity}</td>
                    <td>{item.acceptedQuantity} / {item.rejectedQuantity}</td>
                    <td>
                      <span className={`quality-status ${statusClass(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="quality-view-btn"
                        onClick={() => setSelectedInspection({ ...item })}
                      >
                        {item.inventoryPosted ? 'View' : 'Edit / View'}
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredInspections.length === 0 && (
                  <tr>
                    <td colSpan={9}>
                      <div className="quality-empty">No matching inspection records found.</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'NCR & CAPA' && (
        <section className="quality-panel">
          <div className="quality-panel-heading">
            <div>
              <h2>Non-Conformance & Corrective Actions</h2>
              <p>Track defects, root causes, containment and preventive actions.</p>
            </div>
            <button className="quality-primary-btn" onClick={() => openNCRForm()}>
              <Plus size={15} /> Create NCR
            </button>
          </div>

          <div className="quality-toolbar">
            <div className="quality-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search NCR, part number or defect..."
              />
            </div>
            <select value={unitFilter} onChange={(event) => setUnitFilter(event.target.value)}>
              <option>All Units</option>
              {units.map((unit) => <option key={unit}>{unit}</option>)}
            </select>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option>All Statuses</option>
              {(['Open', 'Under Investigation', 'Rework', 'Closed'] as NCRStatus[]).map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="quality-table-wrap">
            <table className="quality-table">
              <thead>
                <tr>
                  <th>NCR Number</th>
                  <th>Part Number</th>
                  <th>Defect Description</th>
                  <th>Qty Affected</th>
                  <th>Unit</th>
                  <th>Priority</th>
                  <th>Target Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredNCRs.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>
                      <strong>{item.partNumber}</strong>
                      <small>{item.componentName}</small>
                    </td>
                    <td className="quality-defect-cell">{item.defectDescription}</td>
                    <td>{item.quantityAffected}</td>
                    <td>{item.unit}</td>
                    <td>
                      <span className={`quality-priority ${statusClass(item.priority)}`}>
                        {item.priority}
                      </span>
                    </td>
                    <td>{item.targetDate || '—'}</td>
                    <td>
                      <span className={`quality-status ${statusClass(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="quality-view-btn"
                        onClick={() => setSelectedNCR({ ...item })}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredNCRs.length === 0 && (
                  <tr>
                    <td colSpan={9}>
                      <div className="quality-empty">No NCR records found.</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {showInspectionForm && (
        <div className="quality-modal-backdrop" onClick={() => setShowInspectionForm(false)}>
          <div className="quality-modal" onClick={(event) => event.stopPropagation()}>
            <div className="quality-modal-header">
              <div>
                <h2>Create Inspection Record</h2>
                <p>Enter the inspection details and measured quantities.</p>
              </div>
              <button onClick={() => setShowInspectionForm(false)}><X size={19} /></button>
            </div>

            <div className="quality-form-body">
              {formError && <div className="quality-form-error">{formError}</div>}

              <div className="quality-form-section">
                <h3>Inspection Information</h3>
                <div className="quality-form-grid">
                  <label>
                    Inspection Type *
                    <select
                      value={inspectionForm.type}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, type: event.target.value as InspectionType })}
                    >
                      {inspectionTypes.map((type) => <option key={type}>{type}</option>)}
                    </select>
                  </label>
                  <label>
                    Reference Number
                    <input
                      value={inspectionForm.reference}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, reference: event.target.value })}
                      placeholder="PO / Job / Document reference"
                    />
                  </label>
                  <label>
                    Work Order Number
                    <input
                      value={inspectionForm.workOrderId}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, workOrderId: event.target.value })}
                      placeholder="Work order ID"
                    />
                  </label>
                  <label>
                    Inspection Date *
                    <input
                      type="date"
                      value={inspectionForm.inspectionDate}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, inspectionDate: event.target.value })}
                    />
                  </label>
                  <label>
                    Part Number *
                    <input
                      value={inspectionForm.partNumber}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, partNumber: event.target.value })}
                      placeholder="Enter part number"
                    />
                  </label>
                  <label>
                    Component Name
                    <input
                      value={inspectionForm.componentName}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, componentName: event.target.value })}
                      placeholder="Component description"
                    />
                  </label>
                  <label>
                    Customer
                    <input
                      value={inspectionForm.customer}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, customer: event.target.value })}
                      placeholder="Customer name"
                    />
                  </label>
                  <label>
                    Drawing Revision
                    <input
                      value={inspectionForm.drawingRevision}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, drawingRevision: event.target.value })}
                      placeholder="e.g. Rev A"
                    />
                  </label>
                  <label>
                    Manufacturing Unit *
                    <select
                      value={inspectionForm.unit}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, unit: event.target.value as Unit })}
                    >
                      {units.map((unit) => <option key={unit}>{unit}</option>)}
                    </select>
                  </label>
                  <label>
                    Inspector Name *
                    <input
                      value={inspectionForm.inspector}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, inspector: event.target.value })}
                      placeholder="Assigned inspector"
                    />
                  </label>
                </div>
              </div>

              <div className="quality-form-section">
                <h3>Inspection Quantities</h3>
                <div className="quality-form-grid quality-form-grid-four">
                  <label>
                    Total Quantity *
                    <input
                      type="number"
                      min="1"
                      value={inspectionForm.quantity}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, quantity: event.target.value })}
                    />
                  </label>
                  <label>
                    Inspected Quantity
                    <input
                      type="number"
                      min="0"
                      value={inspectionForm.inspectedQuantity}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, inspectedQuantity: event.target.value })}
                    />
                  </label>
                  <label>
                    Accepted Quantity
                    <input
                      type="number"
                      min="0"
                      value={inspectionForm.acceptedQuantity}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, acceptedQuantity: event.target.value })}
                    />
                  </label>
                  <label>
                    Rejected Quantity
                    <input
                      type="number"
                      min="0"
                      value={inspectionForm.rejectedQuantity}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, rejectedQuantity: event.target.value })}
                    />
                  </label>
                </div>
              </div>

              <div className="quality-form-section">
                <h3>Inspection Findings</h3>
                <div className="quality-form-grid">
                  <label>
                    Inspection Checklist
                    <textarea
                      value={inspectionForm.checklist}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, checklist: event.target.value })}
                      placeholder="Dimensions, material certificate, drawing compliance, visual inspection..."
                    />
                  </label>
                  <label>
                    Findings / Remarks
                    <textarea
                      value={inspectionForm.findings}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, findings: event.target.value })}
                      placeholder="Record inspection observations..."
                    />
                  </label>
                  <label>
                    Inspection Status
                    <select
                      value={inspectionForm.status}
                      onChange={(event) => setInspectionForm({ ...inspectionForm, status: event.target.value as InspectionStatus })}
                    >
                      {inspectionStatuses.map((status) => <option key={status}>{status}</option>)}
                    </select>
                  </label>
                </div>
              </div>
            </div>

            <div className="quality-modal-footer">
              <button className="quality-outline-btn" onClick={() => setShowInspectionForm(false)}>
                Cancel
              </button>
              <button className="quality-primary-btn" onClick={createInspection}>
                <CheckCircle2 size={15} /> Save Inspection
              </button>
            </div>
          </div>
        </div>
      )}

      {showNCRForm && (
        <div className="quality-modal-backdrop" onClick={() => setShowNCRForm(false)}>
          <div className="quality-modal" onClick={(event) => event.stopPropagation()}>
            <div className="quality-modal-header">
              <div>
                <h2>Create Non-Conformance Report</h2>
                <p>Document the defect and assign containment responsibility.</p>
              </div>
              <button onClick={() => setShowNCRForm(false)}><X size={19} /></button>
            </div>

            <div className="quality-form-body">
              {formError && <div className="quality-form-error">{formError}</div>}

              <div className="quality-form-grid">
                <label>
                  Linked Inspection
                  <select
                    value={ncrForm.inspectionId}
                    onChange={(event) => {
                      const inspection = inspections.find((item) => item.id === event.target.value)
                      setNCRForm({
                        ...ncrForm,
                        inspectionId: event.target.value,
                        partNumber: inspection?.partNumber ?? ncrForm.partNumber,
                        componentName: inspection?.componentName ?? ncrForm.componentName,
                        unit: inspection?.unit ?? ncrForm.unit,
                      })
                    }}
                  >
                    <option value="">No linked inspection</option>
                    {inspections.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.id} — {item.partNumber}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Part Number *
                  <input
                    value={ncrForm.partNumber}
                    onChange={(event) => setNCRForm({ ...ncrForm, partNumber: event.target.value })}
                  />
                </label>
                <label>
                  Component Name
                  <input
                    value={ncrForm.componentName}
                    onChange={(event) => setNCRForm({ ...ncrForm, componentName: event.target.value })}
                  />
                </label>
                <label>
                  Manufacturing Unit
                  <select
                    value={ncrForm.unit}
                    onChange={(event) => setNCRForm({ ...ncrForm, unit: event.target.value as Unit })}
                  >
                    {units.map((unit) => <option key={unit}>{unit}</option>)}
                  </select>
                </label>
                <label>
                  Quantity Affected *
                  <input
                    type="number"
                    min="1"
                    value={ncrForm.quantityAffected}
                    onChange={(event) => setNCRForm({ ...ncrForm, quantityAffected: event.target.value })}
                  />
                </label>
                <label>
                  Priority
                  <select
                    value={ncrForm.priority}
                    onChange={(event) => setNCRForm({ ...ncrForm, priority: event.target.value as Priority })}
                  >
                    {(['Low', 'Medium', 'High', 'Critical'] as Priority[]).map((priority) => (
                      <option key={priority}>{priority}</option>
                    ))}
                  </select>
                </label>
                <label className="quality-form-full">
                  Defect Description *
                  <textarea
                    value={ncrForm.defectDescription}
                    onChange={(event) => setNCRForm({ ...ncrForm, defectDescription: event.target.value })}
                    placeholder="Describe the non-conformance and observed condition..."
                  />
                </label>
                <label>
                  Containment Action
                  <textarea
                    value={ncrForm.containmentAction}
                    onChange={(event) => setNCRForm({ ...ncrForm, containmentAction: event.target.value })}
                    placeholder="Immediate action to control affected material..."
                  />
                </label>
                <label>
                  Root Cause
                  <textarea
                    value={ncrForm.rootCause}
                    onChange={(event) => setNCRForm({ ...ncrForm, rootCause: event.target.value })}
                    placeholder="Investigation findings..."
                  />
                </label>
                <label>
                  Corrective Action
                  <textarea
                    value={ncrForm.correctiveAction}
                    onChange={(event) => setNCRForm({ ...ncrForm, correctiveAction: event.target.value })}
                    placeholder="Action to eliminate the identified cause..."
                  />
                </label>
                <label>
                  Preventive Action
                  <textarea
                    value={ncrForm.preventiveAction}
                    onChange={(event) => setNCRForm({ ...ncrForm, preventiveAction: event.target.value })}
                    placeholder="Action to prevent recurrence..."
                  />
                </label>
                <label>
                  Responsible Person *
                  <input
                    value={ncrForm.responsiblePerson}
                    onChange={(event) => setNCRForm({ ...ncrForm, responsiblePerson: event.target.value })}
                    placeholder="Assigned owner"
                  />
                </label>
                <label>
                  Target Closure Date
                  <input
                    type="date"
                    value={ncrForm.targetDate}
                    onChange={(event) => setNCRForm({ ...ncrForm, targetDate: event.target.value })}
                  />
                </label>
              </div>
            </div>

            <div className="quality-modal-footer">
              <button className="quality-outline-btn" onClick={() => setShowNCRForm(false)}>
                Cancel
              </button>
              <button className="quality-primary-btn" onClick={createNCR}>
                <FilePlus2 size={15} /> Save NCR
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedInspection && (
        <div className="quality-modal-backdrop" onClick={() => setSelectedInspection(null)}>
          <div className="quality-modal quality-detail-modal" onClick={(event) => event.stopPropagation()}>
            <div className="quality-modal-header">
              <div>
                <h2>Inspection Details / Results</h2>
                <p>{selectedInspection.id}</p>
              </div>
              <button onClick={() => setSelectedInspection(null)}><X size={19} /></button>
            </div>

            <div className="quality-form-body">
              {selectedInspection.inventoryPosted && (
                <div className="quality-control-banner">
                  <PackageCheck size={18} />
                  <div>
                    <strong>Inventory posting completed</strong>
                    <p>This incoming inspection is locked because its receipt has already been posted to Inventory.</p>
                  </div>
                </div>
              )}

              <div className="quality-detail-grid">
                <div><span>Inspection Type</span><strong>{selectedInspection.type}</strong></div>
                <div><span>Part Number</span><strong>{selectedInspection.partNumber}</strong></div>
                <div><span>Component</span><strong>{selectedInspection.componentName || '—'}</strong></div>
                <div><span>Work Order</span><strong>{selectedInspection.workOrderId || '—'}</strong></div>
                <div><span>Reference</span><strong>{selectedInspection.reference || '—'}</strong></div>
                <div><span>Goods Receipt</span><strong>{selectedInspection.goodsReceiptId || 'Not linked'}</strong></div>
                <div><span>Material Grade</span><strong>{selectedInspection.materialGrade || '—'}</strong></div>
                <div><span>Specification</span><strong>{selectedInspection.specification || '—'}</strong></div>
                <div><span>Unit</span><strong>{selectedInspection.unit}</strong></div>
                <div>
                  <span>Inventory Posting</span>
                  <strong>
                    {selectedInspection.goodsReceiptId
                      ? selectedInspection.inventoryPosted ? 'Posted' : 'Not Posted'
                      : 'Not applicable'}
                  </strong>
                </div>
              </div>

              <div className="quality-form-section">
                <h3>Inspection Assignment</h3>
                <div className="quality-form-grid">
                  <label>
                    Inspector Name *
                    <input
                      disabled={Boolean(selectedInspection.inventoryPosted)}
                      value={selectedInspection.inspector}
                      onChange={(event) => updateSelectedInspection({ inspector: event.target.value })}
                      placeholder="Enter inspector name"
                    />
                  </label>
                  <label>
                    Inspection Date *
                    <input
                      type="date"
                      disabled={Boolean(selectedInspection.inventoryPosted)}
                      value={selectedInspection.inspectionDate}
                      onChange={(event) => updateSelectedInspection({ inspectionDate: event.target.value })}
                    />
                  </label>
                  <label>
                    Drawing Revision
                    <input
                      disabled={Boolean(selectedInspection.inventoryPosted)}
                      value={selectedInspection.drawingRevision}
                      onChange={(event) => updateSelectedInspection({ drawingRevision: event.target.value })}
                    />
                  </label>
                  <label>
                    Part Number *
                    <input
                      disabled={Boolean(selectedInspection.inventoryPosted)}
                      value={selectedInspection.partNumber}
                      onChange={(event) => updateSelectedInspection({ partNumber: event.target.value })}
                    />
                  </label>
                </div>
              </div>

              <div className="quality-form-section">
                <h3>Inspection Quantities</h3>
                <p>
                  Total receipt / job quantity: <strong>{selectedInspection.quantity}</strong>
                  {selectedInspection.goodsReceiptId && ' · This quantity is fixed from the Goods Receipt.'}
                </p>
                <div className="quality-form-grid quality-form-grid-four">
                  <label>
                    Total Quantity
                    <input
                      type="number"
                      min="1"
                      disabled={Boolean(selectedInspection.goodsReceiptId) || Boolean(selectedInspection.inventoryPosted)}
                      value={selectedInspection.quantity}
                      onChange={(event) => updateSelectedInspection({ quantity: Number(event.target.value) })}
                    />
                  </label>
                  <label>
                    Inspected Quantity *
                    <input
                      type="number"
                      min="0"
                      max={selectedInspection.quantity}
                      disabled={Boolean(selectedInspection.inventoryPosted)}
                      value={selectedInspection.inspectedQuantity}
                      onChange={(event) => updateSelectedInspection({ inspectedQuantity: Number(event.target.value) })}
                    />
                  </label>
                  <label>
                    Accepted Quantity *
                    <input
                      type="number"
                      min="0"
                      max={selectedInspection.quantity}
                      disabled={Boolean(selectedInspection.inventoryPosted)}
                      value={selectedInspection.acceptedQuantity}
                      onChange={(event) => updateSelectedInspection({ acceptedQuantity: Number(event.target.value) })}
                    />
                  </label>
                  <label>
                    Rejected Quantity *
                    <input
                      type="number"
                      min="0"
                      max={selectedInspection.quantity}
                      disabled={Boolean(selectedInspection.inventoryPosted)}
                      value={selectedInspection.rejectedQuantity}
                      onChange={(event) => updateSelectedInspection({ rejectedQuantity: Number(event.target.value) })}
                    />
                  </label>
                </div>
                <div className="quality-ncr-summary">
                  <strong>
                    Remaining to inspect: {Math.max(0, selectedInspection.quantity - selectedInspection.inspectedQuantity)}
                  </strong>
                  <span>
                    Accepted + Rejected: {selectedInspection.acceptedQuantity + selectedInspection.rejectedQuantity}
                    {' / '}
                    {selectedInspection.inspectedQuantity}
                  </span>
                </div>
              </div>

              <div className="quality-form-section">
                <h3>Inspection Checklist & Findings</h3>
                <div className="quality-form-grid">
                  <label>
                    Inspection Checklist
                    <textarea
                      disabled={Boolean(selectedInspection.inventoryPosted)}
                      value={selectedInspection.checklist}
                      onChange={(event) => updateSelectedInspection({ checklist: event.target.value })}
                      placeholder="Material certificate, grade, dimensions, visual inspection..."
                    />
                  </label>
                  <label>
                    Findings / Remarks
                    <textarea
                      disabled={Boolean(selectedInspection.inventoryPosted)}
                      value={selectedInspection.findings}
                      onChange={(event) => updateSelectedInspection({ findings: event.target.value })}
                      placeholder="Enter inspection observations and defect details..."
                    />
                  </label>
                  <label>
                    Inspection Status
                    <select
                      disabled={Boolean(selectedInspection.inventoryPosted)}
                      value={selectedInspection.status}
                      onChange={(event) => updateSelectedInspection({ status: event.target.value as InspectionStatus })}
                    >
                      {inspectionStatuses.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              {selectedInspection.goodsReceiptId && !selectedInspection.inventoryPosted && (
                <div className="quality-control-banner">
                  <PackageCheck size={18} />
                  <div>
                    <strong>Incoming stock disposition rules</strong>
                    <p>
                      To pass this IQC, inspected quantity must equal the Goods
                      Receipt quantity. Every unit must be classified as accepted
                      or rejected. Accepted stock becomes usable; rejected stock
                      is tracked separately and excluded from usable inventory.
                      Failed or pending inspections do not post stock.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="quality-modal-footer quality-detail-footer">
              <button
                className="quality-outline-btn"
                onClick={() => openNCRForm(selectedInspection)}
              >
                <AlertTriangle size={15} /> Create NCR
              </button>
              <button
                className="quality-outline-btn"
                onClick={() => setSelectedInspection(null)}
              >
                Cancel
              </button>
              {!selectedInspection.inventoryPosted && (
                <button className="quality-primary-btn" onClick={saveInspectionChanges}>
                  <CheckCircle2 size={15} /> Save Inspection
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedNCR && (
        <div className="quality-modal-backdrop" onClick={() => setSelectedNCR(null)}>
          <div className="quality-modal" onClick={(event) => event.stopPropagation()}>
            <div className="quality-modal-header">
              <div>
                <h2>NCR / CAPA Management</h2>
                <p>{selectedNCR.id} · {selectedNCR.partNumber}</p>
              </div>
              <button onClick={() => setSelectedNCR(null)}><X size={19} /></button>
            </div>

            <div className="quality-form-body">
              <div className="quality-ncr-summary">
                <strong>{selectedNCR.defectDescription}</strong>
                <span>{selectedNCR.quantityAffected} affected · {selectedNCR.priority} priority · {selectedNCR.unit}</span>
              </div>

              <div className="quality-form-grid">
                <label className="quality-form-full">
                  Root Cause *
                  <textarea
                    value={selectedNCR.rootCause}
                    onChange={(event) => setSelectedNCR({ ...selectedNCR, rootCause: event.target.value })}
                  />
                </label>
                <label className="quality-form-full">
                  Containment Action *
                  <textarea
                    value={selectedNCR.containmentAction}
                    onChange={(event) => setSelectedNCR({ ...selectedNCR, containmentAction: event.target.value })}
                  />
                </label>
                <label>
                  Corrective Action *
                  <textarea
                    value={selectedNCR.correctiveAction}
                    onChange={(event) => setSelectedNCR({ ...selectedNCR, correctiveAction: event.target.value })}
                  />
                </label>
                <label>
                  Preventive Action *
                  <textarea
                    value={selectedNCR.preventiveAction}
                    onChange={(event) => setSelectedNCR({ ...selectedNCR, preventiveAction: event.target.value })}
                  />
                </label>
                <label>
                  Responsible Person *
                  <input
                    value={selectedNCR.responsiblePerson}
                    onChange={(event) => setSelectedNCR({ ...selectedNCR, responsiblePerson: event.target.value })}
                  />
                </label>
                <label>
                  Target Closure Date *
                  <input
                    type="date"
                    value={selectedNCR.targetDate}
                    onChange={(event) => setSelectedNCR({ ...selectedNCR, targetDate: event.target.value })}
                  />
                </label>
                <label>
                  NCR Status
                  <select
                    value={selectedNCR.status}
                    onChange={(event) => setSelectedNCR({ ...selectedNCR, status: event.target.value as NCRStatus })}
                  >
                    {(['Open', 'Under Investigation', 'Rework', 'Closed'] as NCRStatus[]).map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="quality-modal-footer">
              <button className="quality-outline-btn" onClick={() => setSelectedNCR(null)}>
                Cancel
              </button>
              <button className="quality-primary-btn" onClick={saveNCRChanges}>
                <CheckCircle2 size={15} /> Save Actions
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="quality-toast">{toast}</div>}
    </div>
  )
}
