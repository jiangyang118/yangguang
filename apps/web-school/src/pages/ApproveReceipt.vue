<template>
  <div>
    <h3>入库单审核</h3>
    <el-input v-model="receiptId" placeholder="输入种子入库单ID，留空自动"></el-input>
    <el-button type="primary" v-permission="'school.inventory.receipts.approve'" @click="approve">审核并自动记账</el-button>
    <div v-if="voucher">已生成凭证：{{ voucher.id }}，行数：{{ voucher.lines?.length }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import api from '../store/auth';
const receiptId = ref('');
const voucher = ref<any>(null);
const approve = async () => {
  const id = receiptId.value || (await guessReceipt());
  const { data } = await api.post(`/v1/school/inventory/receipts/${id}/approve`);
  voucher.value = data.data;
};
const guessReceipt = async () => {
  // For demo, server seeds one receipt; fetch by simple admin-only endpoint is not present; so require manual seed ID in README.
  return prompt('请输入入库单ID（seed 里有日志）：') || '';
};
</script>
