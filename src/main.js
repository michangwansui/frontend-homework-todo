import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
// 启动时把本机发布的「我的活动」合并进活动列表，刷新后活动广场仍能看到
import './api/myActivities'
import './styles/tokens.css'
import './styles/base.css'
import './styles/main.css'

createApp(App).use(createPinia()).use(router).mount('#app')
