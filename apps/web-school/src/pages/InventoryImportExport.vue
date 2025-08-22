<template>
  <div>
    <h3>期初库存导入 / 库存导出</h3>
    <el-upload :http-request="upload" :show-file-list="false" accept=".csv">
      <el-button type="primary" v-permission="'school.inventory.import'">导入CSV</el-button>
    </el-upload>
    <el-button style="margin-left:8px" @click="exportCsv('csv')" v-permission="'school.inventory.export'">导出CSV</el-button>
    <el-button @click="exportCsv('xlsx')" v-permission="'school.inventory.export'">导出Excel</el-button>
    <p>CSV 模板列：itemId, quantity, unitCost</p>
  </div>
</template>
<script setup lang="ts">
import api from '../store/auth';
const upload = async (opts: any) => {
  const form = new FormData();
  form.append('file', opts.file);
  await api.post('/v1/school/inventory/import', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  ElMessage.success('导入成功');
  opts.onSuccess?.({}, opts.file);
};
const exportCsv = async (format: string) => {
  const res = await api.get('/v1/school/inventory/stats/export', { params: { format }, responseType: 'blob' });
  const url = URL.createObjectURL(new Blob([res.data]));
  const a = document.createElement('a');
  a.href = url; a.download = format === 'xlsx' ? 'inventory.xlsx' : 'inventory.csv'; a.click();
  URL.revokeObjectURL(url);
};
</script>
