import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './index.css'
import App from './App.vue'
import { createInitialLoader } from './loading/createInitialLoader.js'

const loader = createInitialLoader()
loader.mount()
await loader.waitForReady()

createApp(App).use(ElementPlus).mount('#root')

await loader.leave()
loader.destroy()
