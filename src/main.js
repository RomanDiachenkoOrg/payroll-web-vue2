import Vue from 'vue'
import ElementUI from 'element-ui'
import locale from 'element-ui/lib/locale/lang/en'
import 'element-ui/lib/theme-chalk/index.css'

import App from './App.vue'
import router from './router'
import store from './store'
import filters from './filters'
import './assets/main.css'

Vue.config.productionTip = false

Vue.use(ElementUI, { locale, size: 'small' })
Object.keys(filters).forEach(name => Vue.filter(name, filters[name]))

new Vue({
  router,
  store,
  render: h => h(App)
}).$mount('#app')
