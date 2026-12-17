import React from 'react'
import ReactDOM from 'react-dom/client'
import { installIpcShim } from './utils/ipc-shim'
import { installNativeDrop } from './utils/nativeDrop'
import { installClientHardening } from './utils/hardenClient'
import { loadLanguage } from './i18n'

async function boot() {
  installClientHardening()
  await Promise.all([installIpcShim(), loadLanguage()])
  const [{ default: App }, { default: FolderPickerHost }] = await Promise.all([import('./App.tsx'), import('./components/FolderPickerHost')])
  void installNativeDrop()

  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <FolderPickerHost>
        <App />
      </FolderPickerHost>
    </React.StrictMode>,
  )

  window.ipcRenderer.on('main-process-message', (_event, message) => {
    console.log(message)
  })
}

void boot()
