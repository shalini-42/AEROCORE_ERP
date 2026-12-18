
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from 'lucide-react'

import './DialogProvider.css'

export type DialogType = 'success' | 'error' | 'warning' | 'info'

interface MessageOptions {
  type: DialogType
  title: string
  message: string
  buttonText?: string
}

interface ConfirmOptions {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
}

interface DialogContextValue {
  showMessage: (options: MessageOptions) => void
  confirm: (options: ConfirmOptions) => Promise<boolean>
}

type ActiveDialog =
  | { mode: 'message'; options: MessageOptions }
  | { mode: 'confirm'; options: ConfirmOptions }
  | null

const DialogContext = createContext<DialogContextValue | null>(null)

export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<ActiveDialog>(null)

  const resolver = useRef<((result: boolean) => void) | null>(null)

  const showMessage = useCallback((options: MessageOptions) => {
    resolver.current = null
    setDialog({ mode: 'message', options })
  }, [])

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
      setDialog({ mode: 'confirm', options })
    })
  }, [])

  const closeDialog = useCallback((result = false) => {
    const resolve = resolver.current
    resolver.current = null
    setDialog(null)
    resolve?.(result)
  }, [])

  useEffect(() => {
    if (!dialog) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeDialog(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [dialog, closeDialog])

  const contextValue: DialogContextValue = {
    showMessage,
    confirm,
  }

  const isConfirm = dialog?.mode === 'confirm'
  const type = dialog?.mode === 'message'
    ? dialog.options.type
    : 'warning'

  const Icon =
    type === 'success'
      ? CheckCircle2
      : type === 'error'
        ? AlertCircle
        : type === 'warning'
          ? AlertTriangle
          : Info

  return (
    <DialogContext.Provider value={contextValue}>
      {children}

      {dialog && (
        <div
          className="ac-dialog-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDialog(false)
            }
          }}
        >
          <section
            className={`ac-dialog ac-dialog--${type}`}
            role={isConfirm ? 'alertdialog' : 'dialog'}
            aria-modal="true"
            aria-labelledby="ac-dialog-title"
            aria-describedby="ac-dialog-message"
          >
            <button
              className="ac-dialog-close"
              type="button"
              aria-label="Close dialog"
              onClick={() => closeDialog(false)}
            >
              <X size={19} />
            </button>

            <div className="ac-dialog-icon">
              <Icon size={29} strokeWidth={2} />
            </div>

            <h2 id="ac-dialog-title">
              {dialog.options.title}
            </h2>

            <p id="ac-dialog-message">
              {dialog.options.message}
            </p>

            <div className="ac-dialog-actions">
              {isConfirm ? (
                <>
                  <button
                    type="button"
                    className="ac-dialog-button ac-dialog-cancel"
                    onClick={() => closeDialog(false)}
                  >
                    {dialog.options.cancelText || 'Cancel'}
                  </button>

                  <button
                    type="button"
                    className={`ac-dialog-button ${
                      dialog.options.danger
                        ? 'ac-dialog-danger'
                        : 'ac-dialog-primary'
                    }`}
                    onClick={() => closeDialog(true)}
                  >
                    {dialog.options.confirmText || 'Confirm'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  autoFocus
                  className="ac-dialog-button ac-dialog-primary"
                  onClick={() => closeDialog(false)}
                >
                  {dialog.options.buttonText || 'Understood'}
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </DialogContext.Provider>
  )
}

export function useDialog() {
  const context = useContext(DialogContext)

  if (!context) {
    throw new Error('useDialog must be used inside DialogProvider')
  }

  return context
}
