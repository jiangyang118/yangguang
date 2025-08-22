import { createRouter, createWebHistory } from 'vue-router';
import Login from './pages/Login.vue';
import Home from './pages/Home.vue';
import OrderCreate from './pages/OrderCreate.vue';
import ApproveReceipt from './pages/ApproveReceipt.vue';
import InventoryImportExport from './pages/InventoryImportExport.vue';
import Publicity from './pages/Publicity.vue';
import { useAuthStore } from './store/auth';

const router = createRouter({
  history: createWebHistory('/school/'),
  routes: [
    { path: '/login', component: Login },
    { path: '/', component: Home },
    { path: '/procurement/order', component: OrderCreate },
    { path: '/inventory/approve', component: ApproveReceipt },
    { path: '/inventory/import-export', component: InventoryImportExport },
    { path: '/publicity', component: Publicity },
  ],
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.path !== '/login' && !auth.token) return '/login';
});

export default router;
