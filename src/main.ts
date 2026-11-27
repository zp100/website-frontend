import { library } from '@fortawesome/fontawesome-svg-core'
import {
    faBars,
    faCircleCheck,
    faCircleChevronRight,
    faDeleteLeft,
    faLightbulb,
    faLock,
    faShuffle,
    faSpinner,
    faTrashCan,
    faXmark,
} from '@fortawesome/free-solid-svg-icons'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'

library.add(
    faBars,
    faCircleCheck,
    faCircleChevronRight,
    faDeleteLeft,
    faLightbulb,
    faLock,
    faShuffle,
    faSpinner,
    faTrashCan,
    faXmark,
)

const app = createApp(App)
app.use(router)
app.mount('#app')
