import { createRouter, createWebHistory } from 'vue-router';
import Login from './pages/Login.vue';
import Quotation from './pages/Quotation.vue';

const router = createRouter({
  history: createWebHistory('/supplier/'),
  routes: [
    { path: '/login', component: Login },
    { path: '/', component: Quotation },
  ],
});

export default router;
