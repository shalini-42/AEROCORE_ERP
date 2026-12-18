
import { RouterProvider } from 'react-router-dom'
import { router } from './app/router'
import { DialogProvider } from './components/dialogs/DialogProvider'

function App() {
  return (
    <DialogProvider>
      <RouterProvider router={router} />
    </DialogProvider>
  )
}

export default App
