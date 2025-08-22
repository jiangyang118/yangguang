<template>
  <div>
    <h3>商品报价</h3>
    <el-form :model="form" label-width="100px">
      <el-form-item label="商品ID"><el-input v-model="form.itemId" placeholder="示例 item-1" /></el-form-item>
      <el-form-item label="报价"><el-input-number v-model="form.price" :min="0" :step="1" /></el-form-item>
      <el-form-item><el-button type="primary" @click="submit">提交</el-button></el-form-item>
    </el-form>
  </div>
</template>
<script setup lang="ts">
import axios from 'axios';
import { reactive } from 'vue';
const api = axios.create({ baseURL: '/api' });
api.interceptors.request.use(c => { const t = localStorage.getItem('token'); if (t) c.headers = { ...c.headers, Authorization: `Bearer ${t}` }; return c; });
const form = reactive({ itemId: 'item-1', price: 99 });
const submit = async () => {
  const { data } = await api.post(`/v1/supplier/quotations/${form.itemId}`, { price: form.price });
  ElMessage.success('已提交报价 ' + data.data.id);
};
</script>
