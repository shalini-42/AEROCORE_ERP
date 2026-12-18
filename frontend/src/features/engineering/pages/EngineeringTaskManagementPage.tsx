
import { useMemo, useState } from 'react'
import {
  ClipboardCheck,
  Plus,
  Search,
  Eye,
  Pencil,
  X,
  Save,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Factory,
  Settings,
  FileCheck,
  Wrench,
  Code2,
  ShieldCheck,
  RefreshCw,
  LockKeyhole,
  CalendarDays,
  User,
  Package,
} from 'lucide-react'
import './EngineeringTaskManagementPage.css'
import { useDialog } from '../../../components/dialogs/DialogProvider'

type Unit = 'Peenya' | 'Hebbal' | 'Devanahalli'
type Priority = 'Low' | 'Normal' | 'High' | 'Critical'

type TaskStatus =
  | 'In Progress'
  | 'Ready for Release'
  | 'Released'
  | 'On Hold'

type WorkOrderStatus =
  | 'Draft'
  | 'Engineering Review'
  | 'Material Verification'
  | 'Ready for Release'
  | 'Released'
  | 'On Hold'
  | 'Completed'
  | 'Cancelled'

type ModalMode = 'create' | 'edit' | 'view' | null

interface WorkOrder {
  id: string
  customer: string
  customerPONumber: string
  partNumber: string
  componentName: string
  drawingRevision: string
  plannedQuantity: number
  unit: Unit
  priority: Priority
  status: WorkOrderStatus
  targetCompletionDate: string
}

interface EngineeringTask {
  id: string
  workOrderId: string
  customer: string
  customerPONumber: string
  partNumber: string
  componentName: string
  drawingRevision: string
  plannedQuantity: number
  unit: Unit
  priority: Priority
  assignedEngineer: string
  department: string
  dueDate: string
  processPlan: string
  qualityPlan: string
  cncProgramNumber: string
  cncProgramStatus: 'Not Started' | 'In Progress' | 'Verified'
  toolingRequired: string
  toolingStatus: 'Not Started' | 'In Progress' | 'Ready'
  processPlanVerified: boolean
  qualityPlanVerified: boolean
  cncProgramVerified: boolean
  toolingVerified: boolean
  engineeringRemarks: string
  status: TaskStatus
  createdAt: string
  releasedAt?: string
}

interface TaskForm {
  assignedEngineer: string
  department: string
  dueDate: string
  processPlan: string
  qualityPlan: string
  cncProgramNumber: string
  cncProgramStatus: EngineeringTask['cncProgramStatus']
  toolingRequired: string
  toolingStatus: EngineeringTask['toolingStatus']
  processPlanVerified: boolean
  qualityPlanVerified: boolean
  cncProgramVerified: boolean
  toolingVerified: boolean
  engineeringRemarks: string
  status: TaskStatus
}

const WORK_ORDER_STORAGE_KEY = 'aerocore_work_orders'
const TASK_STORAGE_KEY = 'aerocore_engineering_tasks'

const emptyForm: TaskForm = {
  assignedEngineer: '',
  department: 'Process Engineering',
  dueDate: '',
  processPlan: '',
  qualityPlan: '',
  cncProgramNumber: '',
  cncProgramStatus: 'Not Started',
  toolingRequired: '',
  toolingStatus: 'Not Started',
  processPlanVerified: false,
  qualityPlanVerified: false,
  cncProgramVerified: false,
  toolingVerified: false,
  engineeringRemarks: '',
  status: 'In Progress',
}

const readStorage = <T,>(key: string, fallback: T): T => {
  try {
    const stored = localStorage.getItem(key)
    return stored ? (JSON.parse(stored) as T) : fallback
  } catch {
    return fallback
  }
}

const writeTasks = (tasks: EngineeringTask[]) => {
  localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(tasks))
}

const createTaskId = () => {
  const date = new Date()
  const year = date.getFullYear()
  const random = Math.floor(1000 + Math.random() * 9000)
  return `AERO-ENG-${year}-${random}`
}

const formatDate = (date?: string) => {
  if (!date) return '—'

  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const getStatusClass = (status: TaskStatus) => {
  switch (status) {
    case 'In Progress':
      return 'status-progress'
    case 'Ready for Release':
      return 'status-ready'
    case 'Released':
      return 'status-released'
    case 'On Hold':
      return 'status-hold'
    default:
      return ''
  }
}

const getPriorityClass = (priority: Priority) => {
  switch (priority) {
    case 'Critical':
      return 'priority-critical'
    case 'High':
      return 'priority-high'
    case 'Normal':
      return 'priority-normal'
    case 'Low':
      return 'priority-low'
    default:
      return ''
  }
}

const getInitialForm = (task?: EngineeringTask): TaskForm => {
  if (!task) return { ...emptyForm }

  return {
    assignedEngineer: task.assignedEngineer,
    department: task.department,
    dueDate: task.dueDate,
    processPlan: task.processPlan,
    qualityPlan: task.qualityPlan,
    cncProgramNumber: task.cncProgramNumber,
    cncProgramStatus: task.cncProgramStatus,
    toolingRequired: task.toolingRequired,
    toolingStatus: task.toolingStatus,
    processPlanVerified: task.processPlanVerified,
    qualityPlanVerified: task.qualityPlanVerified,
    cncProgramVerified: task.cncProgramVerified,
    toolingVerified: task.toolingVerified,
    engineeringRemarks: task.engineeringRemarks,
    status: task.status,
  }
}

export function EngineeringTaskManagementPage() {
  const [workOrders] = useState<WorkOrder[]>(() =>
    readStorage<WorkOrder[]>(WORK_ORDER_STORAGE_KEY, []),
  )
  const { showMessage, confirm } = useDialog()
  const [tasks, setTasks] = useState<EngineeringTask[]>(() =>
    readStorage<EngineeringTask[]>(TASK_STORAGE_KEY, []),
  )

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [unitFilter, setUnitFilter] = useState('All')
  const [modalMode, setModalMode] = useState<ModalMode>(null)
  const [selectedTask, setSelectedTask] = useState<EngineeringTask | null>(null)
  const [selectedWorkOrder, setSelectedWorkOrder] = useState<WorkOrder | null>(
    null,
  )
  const [form, setForm] = useState<TaskForm>({ ...emptyForm })

  const eligibleWorkOrders = useMemo(() => {
    return workOrders.filter(
      (order) =>
        order.status === 'Released' &&
        !tasks.some((task) => task.workOrderId === order.id),
    )
  }, [workOrders, tasks])

  const filteredTasks = useMemo(() => {
  const search = searchTerm.trim().toLowerCase()

  return tasks.filter((task) => {
    const searchableFields = [
      task.id,
      task.workOrderId,
      task.customer,
      task.customerPONumber,
      task.partNumber,
      task.componentName,
      task.assignedEngineer,
      task.department,
      task.unit,
    ]

    const matchesSearch =
      !search ||
      searchableFields.some((value) =>
        String(value ?? '').toLowerCase().includes(search),
      )

    const matchesStatus =
      statusFilter === 'All' || task.status === statusFilter

    const matchesUnit =
      unitFilter === 'All' || task.unit === unitFilter

    return matchesSearch && matchesStatus && matchesUnit
  })
}, [tasks, searchTerm, statusFilter, unitFilter])

  const statistics = useMemo(
    () => ({
      total: tasks.length,
      inProgress: tasks.filter((task) => task.status === 'In Progress').length,
      ready: tasks.filter((task) => task.status === 'Ready for Release').length,
      released: tasks.filter((task) => task.status === 'Released').length,
      onHold: tasks.filter((task) => task.status === 'On Hold').length,
    }),
    [tasks],
  )

  const updateForm = <K extends keyof TaskForm>(
    field: K,
    value: TaskForm[K],
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

   const openCreateModal = () => {
    if (eligibleWorkOrders.length === 0) {
      showMessage({
        type: 'warning',
        title: 'No Released Work Orders',
        message:
          'No released Work Orders are available for Engineering Task creation.',
      })
      return
    }

    setSelectedTask(null)
    setSelectedWorkOrder(null)
    setForm({ ...emptyForm })
    setModalMode('create')
  }

  const openEditModal = (task: EngineeringTask) => {
    if (task.status === 'Released') {
      showMessage({
        type: 'warning',
        title: 'Editing Restricted',
        message: 'Released engineering tasks cannot be edited.',
      })
      return
    }

    setSelectedTask(task)
    setSelectedWorkOrder(null)
    setForm(getInitialForm(task))
    setModalMode('edit')
  }

  const openViewModal = (task: EngineeringTask) => {
    setSelectedTask(task)
    setSelectedWorkOrder(null)
    setForm(getInitialForm(task))
    setModalMode('view')
  }

  const closeModal = () => {
    setModalMode(null)
    setSelectedTask(null)
    setSelectedWorkOrder(null)
    setForm({ ...emptyForm })
  }

  const saveTask = () => {
    if (modalMode === 'create') {
      if (!selectedWorkOrder) {
        showMessage({
          type: 'warning',
          title: 'Work Order Required',
          message: 'Please select a released Work Order.',
        })
        return
      }

      if (!form.assignedEngineer.trim()) {
        showMessage({
          type: 'warning',
          title: 'Engineer Required',
          message: 'Please enter the assigned engineer.',
        })
        return
      }

      if (!form.dueDate) {
        showMessage({
          type: 'warning',
          title: 'Due Date Required',
          message: 'Please select an engineering due date.',
        })
        return
      }

      const newTask: EngineeringTask = {
        ...form,
        id: createTaskId(),
        workOrderId: selectedWorkOrder.id,
        customer: selectedWorkOrder.customer,
        customerPONumber: selectedWorkOrder.customerPONumber,
        partNumber: selectedWorkOrder.partNumber,
        componentName: selectedWorkOrder.componentName,
        drawingRevision: selectedWorkOrder.drawingRevision,
        plannedQuantity: selectedWorkOrder.plannedQuantity,
        unit: selectedWorkOrder.unit,
        priority: selectedWorkOrder.priority,
        createdAt: new Date().toISOString(),
        status: 'In Progress',
      }

      const updated: EngineeringTask[] = [newTask, ...tasks]
      setTasks(updated)
      writeTasks(updated)
      closeModal()
      return
    }

    if (!selectedTask || modalMode !== 'edit') return
    if (selectedTask.status === 'Released') return

    if (!form.assignedEngineer.trim() || !form.dueDate) {
      showMessage({
        type: 'warning',
        title: 'Required Information Missing',
        message: 'Assigned engineer and due date are required.',
      })
      return
    }

    const engineeringReady =
      Boolean(form.processPlan.trim()) &&
      Boolean(form.qualityPlan.trim()) &&
      form.processPlanVerified &&
      form.qualityPlanVerified &&
      Boolean(form.cncProgramNumber.trim()) &&
      form.cncProgramStatus === 'Verified' &&
      form.cncProgramVerified &&
      Boolean(form.toolingRequired.trim()) &&
      form.toolingStatus === 'Ready' &&
      form.toolingVerified

    const nextStatus: TaskStatus =
      form.status === 'On Hold'
        ? 'On Hold'
        : engineeringReady
          ? 'Ready for Release'
          : 'In Progress'

    const updated: EngineeringTask[] = tasks.map((task) =>
      task.id === selectedTask.id
        ? {
            ...task,
            ...form,
            status: nextStatus,
          }
        : task,
    )

    setTasks(updated)
    writeTasks(updated)
    closeModal()
  }

  const releaseTask = async (task: EngineeringTask) => {
    if (task.status === 'Released') {
      showMessage({
        type: 'warning',
        title: 'Already Released',
        message: 'This engineering task has already been released.',
      })
      return
    }

    if (!task.assignedEngineer.trim() || !task.dueDate) {
      showMessage({
        type: 'warning',
        title: 'Required Information Missing',
        message:
          'Assigned engineer and due date are required before release.',
      })
      return
    }

    if (!task.processPlan.trim() || !task.qualityPlan.trim()) {
      showMessage({
        type: 'warning',
        title: 'Engineering Plans Required',
        message:
          'Manufacturing process plan and quality plan are required.',
      })
      return
    }

    if (!task.processPlanVerified || !task.qualityPlanVerified) {
      showMessage({
        type: 'warning',
        title: 'Verification Required',
        message: 'Process plan and quality plan must be verified.',
      })
      return
    }

    if (
      !task.cncProgramNumber.trim() ||
      task.cncProgramStatus !== 'Verified' ||
      !task.cncProgramVerified
    ) {
      showMessage({
        type: 'warning',
        title: 'CNC Program Not Approved',
        message: 'CNC program must be entered, verified and approved.',
      })
      return
    }

    if (
      !task.toolingRequired.trim() ||
      task.toolingStatus !== 'Ready' ||
      !task.toolingVerified
    ) {
      showMessage({
        type: 'warning',
        title: 'Tooling Not Ready',
        message:
          'Tooling requirements must be entered and marked Ready.',
      })
      return
    }

    const confirmed = await confirm({
      title: 'Release Engineering Task?',
      message: `Release engineering task ${task.id}? Once released, this task cannot be edited or deleted.`,
      confirmText: 'Release Task',
      cancelText: 'Cancel',
    })

    if (!confirmed) return

    const updated: EngineeringTask[] = tasks.map((item) =>
      item.id === task.id
        ? {
            ...item,
            status: 'Released',
            releasedAt: new Date().toISOString(),
          }
        : item,
    )

    setTasks(updated)
    writeTasks(updated)
    closeModal()

    showMessage({
      type: 'success',
      title: 'Engineering Task Released',
      message: `Engineering task ${task.id} has been successfully released.`,
    })
  }

  const deleteTask = async (task: EngineeringTask) => {
    if (task.status === 'Released') {
      showMessage({
        type: 'warning',
        title: 'Deletion Restricted',
        message: 'Released engineering tasks cannot be deleted.',
      })
      return
    }

    const confirmed = await confirm({
      title: 'Delete Engineering Task?',
      message: `Are you sure you want to delete engineering task ${task.id}? This action cannot be undone.`,
      confirmText: 'Delete Task',
      cancelText: 'Keep Task',
      danger: true,
    })

    if (!confirmed) return

    const updated = tasks.filter((item) => item.id !== task.id)

    setTasks(updated)
    writeTasks(updated)
    closeModal()

    showMessage({
      type: 'success',
      title: 'Task Deleted',
      message: `Engineering task ${task.id} has been deleted.`,
    })
  }
  const handleWorkOrderChange = (workOrderId: string) => {
    const order = eligibleWorkOrders.find((item) => item.id === workOrderId)
    setSelectedWorkOrder(order ?? null)
  }

  const completedChecklist = [
    form.processPlanVerified,
    form.qualityPlanVerified,
    form.cncProgramVerified,
    form.toolingVerified,
  ].filter(Boolean).length

  const isReadOnly = modalMode === 'view'
  const isReleased = selectedTask?.status === 'Released'

  return (
    <div className="engineering-tasks-page">
      <div className="engineering-tasks-header">
        <div className="engineering-tasks-heading">
          <div className="engineering-tasks-title-icon">
            <ClipboardCheck size={24} />
          </div>

          <div>
            <h1>Engineering Task Management</h1>
            <p>
              Manage engineering planning, process documentation, CNC
              programming and tooling readiness.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="engineering-primary-btn"
          onClick={openCreateModal}
        >
          <Plus size={17} />
          Create Engineering Task
        </button>
      </div>

      <div className="engineering-task-stats">
        <div className="engineering-stat-card">
          <div className="engineering-stat-icon stat-blue">
            <ClipboardCheck size={21} />
          </div>
          <div>
            <span>Total Tasks</span>
            <strong>{statistics.total}</strong>
          </div>
        </div>

        <div className="engineering-stat-card">
          <div className="engineering-stat-icon stat-orange">
            <Clock3 size={21} />
          </div>
          <div>
            <span>In Progress</span>
            <strong>{statistics.inProgress}</strong>
          </div>
        </div>

        <div className="engineering-stat-card">
          <div className="engineering-stat-icon stat-green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Ready for Release</span>
            <strong>{statistics.ready}</strong>
          </div>
        </div>

        <div className="engineering-stat-card">
          <div className="engineering-stat-icon stat-purple">
            <FileCheck size={21} />
          </div>
          <div>
            <span>Released</span>
            <strong>{statistics.released}</strong>
          </div>
        </div>

        <div className="engineering-stat-card">
          <div className="engineering-stat-icon stat-red">
            <AlertCircle size={21} />
          </div>
          <div>
            <span>On Hold</span>
            <strong>{statistics.onHold}</strong>
          </div>
        </div>
      </div>

      <div className="engineering-task-workflow-note">
        <div className="workflow-note-icon">
          <RefreshCw size={19} />
        </div>
        <div>
          <strong>Engineering workflow</strong>
          <p>
            Tasks can be created only from released Work Orders. Engineering
            release confirms technical readiness; it does not issue or allocate
            production material.
          </p>
        </div>
      </div>

      <div className="engineering-task-toolbar">
        <div className="engineering-task-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search task, work order, customer, part number or engineer..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter by task status"
        >
          <option value="All">All Statuses</option>
          <option value="In Progress">In Progress</option>
          <option value="Ready for Release">Ready for Release</option>
          <option value="Released">Released</option>
          <option value="On Hold">On Hold</option>
        </select>

        <select
          value={unitFilter}
          onChange={(event) => setUnitFilter(event.target.value)}
          aria-label="Filter by unit"
        >
          <option value="All">All Units</option>
          <option value="Peenya">Peenya</option>
          <option value="Hebbal">Hebbal</option>
          <option value="Devanahalli">Devanahalli</option>
        </select>
      </div>

      <div className="engineering-task-table-card">
        <div className="engineering-task-table-heading">
          <div>
            <h2>Engineering Tasks</h2>
            <p>
              {filteredTasks.length} task
              {filteredTasks.length === 1 ? '' : 's'} found
            </p>
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="engineering-task-empty">
            <div className="engineering-empty-icon">
              <ClipboardCheck size={30} />
            </div>
            <h3>No Engineering Tasks Found</h3>
            <p>
              Create a task from a released Work Order to begin engineering
              planning.
            </p>
            {tasks.length === 0 && (
              <button
                type="button"
                className="engineering-primary-btn"
                onClick={openCreateModal}
              >
                <Plus size={16} />
                Create First Task
              </button>
            )}
          </div>
        ) : (
          <div className="engineering-task-table-scroll">
            <table className="engineering-task-table">
              <thead>
                <tr>
                  <th>Task ID</th>
                  <th>Work Order</th>
                  <th>Customer / Part</th>
                  <th>Assigned Engineer</th>
                  <th>Unit</th>
                  <th>Priority</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredTasks.map((task) => (
                  <tr key={task.id}>
                    <td>
                      <strong className="engineering-task-id">
                        {task.id}
                      </strong>
                    </td>

                    <td>
                      <span className="engineering-table-primary">
                        {task.workOrderId}
                      </span>
                      <small>{task.customerPONumber}</small>
                    </td>

                    <td>
                      <span className="engineering-table-primary">
                        {task.partNumber}
                      </span>
                      <small>{task.componentName}</small>
                    </td>

                    <td>{task.assignedEngineer}</td>
                    <td>{task.unit}</td>

                    <td>
                      <span
                        className={`engineering-priority ${getPriorityClass(task.priority)}`}
                      >
                        {task.priority}
                      </span>
                    </td>

                    <td>{formatDate(task.dueDate)}</td>

                    <td>
                      <span
                        className={`engineering-status ${getStatusClass(task.status)}`}
                      >
                        {task.status}
                      </span>
                    </td>

                    <td>
                      <div className="engineering-task-actions">
                        <button
                          type="button"
                          title="View task"
                          aria-label={`View ${task.id}`}
                          onClick={() => openViewModal(task)}
                        >
                          <Eye size={17} />
                        </button>

                        {task.status !== 'Released' && (
                          <button
                            type="button"
                            title="Edit task"
                            aria-label={`Edit ${task.id}`}
                            onClick={() => openEditModal(task)}
                          >
                            <Pencil size={17} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalMode && (
        <div
          className="engineering-task-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal()
          }}
        >
          <div
            className="engineering-task-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="engineering-task-modal-title"
          >
            <div className="engineering-task-modal-header">
              <div>
                <h2 id="engineering-task-modal-title">
                  {modalMode === 'create'
                    ? 'Create Engineering Task'
                    : modalMode === 'edit'
                      ? 'Edit Engineering Task'
                      : 'Engineering Task Details'}
                </h2>
                <p>
                  {modalMode === 'create'
                    ? 'Create an engineering task from a released Work Order.'
                    : selectedTask?.id}
                </p>
              </div>

              <button
                type="button"
                className="engineering-modal-close"
                onClick={closeModal}
                aria-label="Close modal"
              >
                <X size={21} />
              </button>
            </div>

            <div className="engineering-task-modal-body">
              {modalMode === 'create' && (
                <section className="engineering-form-section">
                  <div className="engineering-form-section-title">
                    <Package size={18} />
                    <h3>Work Order Selection</h3>
                  </div>

                  <label className="engineering-form-field">
                    <span>Select Released Work Order *</span>
                    <select
                      value={selectedWorkOrder?.id ?? ''}
                      onChange={(event) =>
                        handleWorkOrderChange(event.target.value)
                      }
                    >
                      <option value="">Select a Work Order</option>
                      {eligibleWorkOrders.map((order) => (
                        <option key={order.id} value={order.id}>
                          {order.id} — {order.partNumber} — {order.customer}
                        </option>
                      ))}
                    </select>
                  </label>

                  {selectedWorkOrder && (
                    <div className="engineering-selected-work-order">
                      <div>
                        <span>Customer</span>
                        <strong>{selectedWorkOrder.customer}</strong>
                      </div>
                      <div>
                        <span>Part Number</span>
                        <strong>{selectedWorkOrder.partNumber}</strong>
                      </div>
                      <div>
                        <span>Component</span>
                        <strong>{selectedWorkOrder.componentName}</strong>
                      </div>
                      <div>
                        <span>Drawing Revision</span>
                        <strong>{selectedWorkOrder.drawingRevision}</strong>
                      </div>
                      <div>
                        <span>Planned Quantity</span>
                        <strong>{selectedWorkOrder.plannedQuantity}</strong>
                      </div>
                      <div>
                        <span>Manufacturing Unit</span>
                        <strong>{selectedWorkOrder.unit}</strong>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {modalMode !== 'create' && selectedTask && (
                <section className="engineering-form-section">
                  <div className="engineering-form-section-title">
                    <Package size={18} />
                    <h3>Work Order Information</h3>
                  </div>

                  <div className="engineering-selected-work-order">
                    <div>
                      <span>Work Order</span>
                      <strong>{selectedTask.workOrderId}</strong>
                    </div>
                    <div>
                      <span>Customer PO</span>
                      <strong>{selectedTask.customerPONumber}</strong>
                    </div>
                    <div>
                      <span>Customer</span>
                      <strong>{selectedTask.customer}</strong>
                    </div>
                    <div>
                      <span>Part Number</span>
                      <strong>{selectedTask.partNumber}</strong>
                    </div>
                    <div>
                      <span>Component</span>
                      <strong>{selectedTask.componentName}</strong>
                    </div>
                    <div>
                      <span>Drawing Revision</span>
                      <strong>{selectedTask.drawingRevision}</strong>
                    </div>
                    <div>
                      <span>Planned Quantity</span>
                      <strong>{selectedTask.plannedQuantity}</strong>
                    </div>
                    <div>
                      <span>Unit</span>
                      <strong>{selectedTask.unit}</strong>
                    </div>
                  </div>
                </section>
              )}

              <section className="engineering-form-section">
                <div className="engineering-form-section-title">
                  <User size={18} />
                  <h3>Engineering Assignment</h3>
                </div>

                <div className="engineering-form-grid">
                  <label className="engineering-form-field">
                    <span>Assigned Engineer *</span>
                    <input
                      type="text"
                      value={form.assignedEngineer}
                      disabled={isReadOnly || isReleased}
                      placeholder="Enter engineer name"
                      onChange={(event) =>
                        updateForm('assignedEngineer', event.target.value)
                      }
                    />
                  </label>

                  <label className="engineering-form-field">
                    <span>Engineering Department *</span>
                    <select
                      value={form.department}
                      disabled={isReadOnly || isReleased}
                      onChange={(event) =>
                        updateForm('department', event.target.value)
                      }
                    >
                      <option>Process Engineering</option>
                      <option>Design Engineering</option>
                      <option>Manufacturing Engineering</option>
                      <option>CNC Programming</option>
                      <option>Tooling Engineering</option>
                      <option>Quality Engineering</option>
                    </select>
                  </label>

                  <label className="engineering-form-field">
                    <span>Engineering Due Date *</span>
                    <input
                      type="date"
                      value={form.dueDate}
                      disabled={isReadOnly || isReleased}
                      onChange={(event) =>
                        updateForm('dueDate', event.target.value)
                      }
                    />
                  </label>
                </div>
              </section>

              <section className="engineering-form-section">
                <div className="engineering-form-section-title">
                  <Settings size={18} />
                  <h3>Process Planning</h3>
                </div>

                <label className="engineering-form-field">
                  <span>Manufacturing Process Plan</span>
                  <textarea
                    rows={3}
                    value={form.processPlan}
                    disabled={isReadOnly || isReleased}
                    placeholder="Describe the planned manufacturing sequence, operations and process parameters..."
                    onChange={(event) =>
                      updateForm('processPlan', event.target.value)
                    }
                  />
                </label>

                <label className="engineering-check-row">
                  <input
                    type="checkbox"
                    checked={form.processPlanVerified}
                    disabled={isReadOnly || isReleased}
                    onChange={(event) =>
                      updateForm('processPlanVerified', event.target.checked)
                    }
                  />
                  <span>Process plan reviewed and verified</span>
                </label>
              </section>

              <section className="engineering-form-section">
                <div className="engineering-form-section-title">
                  <ShieldCheck size={18} />
                  <h3>Quality Planning</h3>
                </div>

                <label className="engineering-form-field">
                  <span>Quality / Inspection Plan</span>
                  <textarea
                    rows={3}
                    value={form.qualityPlan}
                    disabled={isReadOnly || isReleased}
                    placeholder="Describe inspection stages, critical dimensions, instruments and acceptance criteria..."
                    onChange={(event) =>
                      updateForm('qualityPlan', event.target.value)
                    }
                  />
                </label>

                <label className="engineering-check-row">
                  <input
                    type="checkbox"
                    checked={form.qualityPlanVerified}
                    disabled={isReadOnly || isReleased}
                    onChange={(event) =>
                      updateForm('qualityPlanVerified', event.target.checked)
                    }
                  />
                  <span>Quality plan reviewed and verified</span>
                </label>
              </section>

              <section className="engineering-form-section">
                <div className="engineering-form-section-title">
                  <Code2 size={18} />
                  <h3>CNC Programming</h3>
                </div>

                <div className="engineering-form-grid">
                  <label className="engineering-form-field">
                    <span>CNC Program Number</span>
                    <input
                      type="text"
                      value={form.cncProgramNumber}
                      disabled={isReadOnly || isReleased}
                      placeholder="Enter program number"
                      onChange={(event) =>
                        updateForm('cncProgramNumber', event.target.value)
                      }
                    />
                  </label>

                  <label className="engineering-form-field">
                    <span>Program Status</span>
                    <select
                      value={form.cncProgramStatus}
                      disabled={isReadOnly || isReleased}
                      onChange={(event) => {
                        const value =
                          event.target.value as EngineeringTask['cncProgramStatus']

                        setForm((previous) => ({
                          ...previous,
                          cncProgramStatus: value,
                          cncProgramVerified: value === 'Verified',
                        }))
                      }}
                    >
                      <option value="Not Started">Not Started</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Verified">Verified</option>
                    </select>
                  </label>
                </div>

                <label className="engineering-check-row">
                  <input
                    type="checkbox"
                    checked={form.cncProgramVerified}
                    disabled={isReadOnly || isReleased}
                    onChange={(event) =>
                      updateForm('cncProgramVerified', event.target.checked)
                    }
                  />
                  <span>CNC program verified and approved</span>
                </label>
              </section>

              <section className="engineering-form-section">
                <div className="engineering-form-section-title">
                  <Wrench size={18} />
                  <h3>Tooling Preparation</h3>
                </div>

                <div className="engineering-form-grid">
                  <label className="engineering-form-field">
                    <span>Tooling Requirements</span>
                    <textarea
                      rows={3}
                      value={form.toolingRequired}
                      disabled={isReadOnly || isReleased}
                      placeholder="List fixtures, jigs, cutting tools and special tooling..."
                      onChange={(event) =>
                        updateForm('toolingRequired', event.target.value)
                      }
                    />
                  </label>

                  <label className="engineering-form-field">
                    <span>Tooling Status</span>
                    <select
                      value={form.toolingStatus}
                      disabled={isReadOnly || isReleased}
                      onChange={(event) => {
                        const value =
                          event.target.value as EngineeringTask['toolingStatus']

                        setForm((previous) => ({
                          ...previous,
                          toolingStatus: value,
                          toolingVerified: value === 'Ready',
                        }))
                      }}
                    >
                      <option value="Not Started">Not Started</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Ready">Ready</option>
                    </select>
                  </label>
                </div>

                <label className="engineering-check-row">
                  <input
                    type="checkbox"
                    checked={form.toolingVerified}
                    disabled={isReadOnly || isReleased}
                    onChange={(event) =>
                      updateForm('toolingVerified', event.target.checked)
                    }
                  />
                  <span>Required tooling prepared and verified</span>
                </label>
              </section>

              <section className="engineering-form-section">
                <div className="engineering-form-section-title">
                  <FileCheck size={18} />
                  <h3>Engineering Release Checklist</h3>
                </div>

                <div className="engineering-checklist-progress">
                  <div>
                    <strong>{completedChecklist} of 4 verified</strong>
                    <span>Release readiness</span>
                  </div>
                  <div className="engineering-checklist-track">
                    <div
                      className="engineering-checklist-fill"
                      style={{ width: `${(completedChecklist / 4) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="engineering-release-checklist">
                  <div className={form.processPlanVerified ? 'checked' : ''}>
                    {form.processPlanVerified ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <Clock3 size={18} />
                    )}
                    <span>Process plan verified</span>
                  </div>

                  <div className={form.qualityPlanVerified ? 'checked' : ''}>
                    {form.qualityPlanVerified ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <Clock3 size={18} />
                    )}
                    <span>Quality plan verified</span>
                  </div>

                  <div className={form.cncProgramVerified ? 'checked' : ''}>
                    {form.cncProgramVerified ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <Clock3 size={18} />
                    )}
                    <span>CNC program verified</span>
                  </div>

                  <div className={form.toolingVerified ? 'checked' : ''}>
                    {form.toolingVerified ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <Clock3 size={18} />
                    )}
                    <span>Tooling verified</span>
                  </div>
                </div>
              </section>

              <section className="engineering-form-section">
                <div className="engineering-form-section-title">
                  <FileCheck size={18} />
                  <h3>Remarks</h3>
                </div>

                <label className="engineering-form-field">
                  <span>Engineering Remarks</span>
                  <textarea
                    rows={3}
                    value={form.engineeringRemarks}
                    disabled={isReadOnly || isReleased}
                    placeholder="Enter engineering observations, pending actions or special instructions..."
                    onChange={(event) =>
                      updateForm('engineeringRemarks', event.target.value)
                    }
                  />
                </label>
              </section>

              {selectedTask?.releasedAt && (
                <div className="engineering-released-information">
                  <LockKeyhole size={18} />
                  <div>
                    <strong>Engineering Task Released</strong>
                    <span>
                      {new Date(selectedTask.releasedAt).toLocaleString(
                        'en-IN',
                      )}
                    </span>
                  </div>
                </div>
              )}

              {isReleased && (
                <div className="engineering-task-workflow-note">
                  <AlertCircle size={19} />
                  <div>
                    <strong>Production material is not allocated here.</strong>
                    <p>
                      Material availability verification and shortage-based
                      Purchase Requisition processing belong to the Inventory
                      and Procurement workflow.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="engineering-task-modal-footer">
              {modalMode === 'view' ? (
                <button
                  type="button"
                  className="engineering-secondary-btn"
                  onClick={closeModal}
                >
                  Close
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="engineering-secondary-btn"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>

                  {modalMode === 'edit' && selectedTask && (
                    <button
                      type="button"
                      className="engineering-danger-btn"
                      onClick={() => deleteTask(selectedTask)}
                    >
                      Delete Task
                    </button>
                  )}

                  <button
                    type="button"
                    className="engineering-primary-btn"
                    onClick={saveTask}
                    disabled={isReleased}
                  >
                    <Save size={16} />
                    {modalMode === 'create' ? 'Create Task' : 'Save Changes'}
                  </button>

                  {modalMode === 'edit' &&
                    selectedTask &&
                    selectedTask.status !== 'Released' && (
                      <button
                        type="button"
                        className="engineering-release-btn"
                        onClick={() => {
                          const updatedTask: EngineeringTask = {
                            ...selectedTask,
                            ...form,
                          }
                          releaseTask(updatedTask)
                        }}
                      >
                        <CheckCircle2 size={16} />
                        Release Engineering
                      </button>
                    )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="engineering-task-footer-note">
        <Factory size={16} />
        <span>
          AEROCORE ERP · Engineering Task Management · Frontend demonstration
        </span>
        <CalendarDays size={15} />
      </div>
    </div>
  )
}
