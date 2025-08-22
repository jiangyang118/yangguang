import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import { useAuthStore } from './store/auth';

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.use(ElementPlus);

// v-permission directive
app.directive('permission', {
  mounted(el, binding) {
    const auth = useAuthStore();
    const need = binding.value as string | string[];
    const ok = Array.isArray(need) ? need.some(p => auth.permissions.includes(p)) : auth.permissions.includes(need);
    if (!ok) el.style.display = 'none';
  }
});

app.mount('#app');

