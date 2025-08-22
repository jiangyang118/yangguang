<template>
  <div>
    <h3>采购下单</h3>
    <el-form :model="form" label-width="100px">
      <el-form-item label="供应商">
        <el-input v-model="form.supplierId" placeholder="示例填 sup-v1"></el-input>
      </el-form-item>
      <el-form-item label="商品">
        <el-input v-model="keyword" placeholder="搜索公库"></el-input>
        <el-button @click="search">搜索</el-button>
        <el-table :data="items" height="200" @row-click="addLine">
          <el-table-column prop="code" label="编码" width="120" />
          <el-table-column prop="name" label="名称" />
        </el-table>
      </el-form-item>
      <el-form-item label="订单明细">
        <el-table :data="form.lines" style="width:100%">
          <el-table-column prop="itemId" label="商品ID" />
          <el-table-column label="数量">
            <template #default="{row}"><el-input-number v-model="row.quantity" :min="1" /></template>
          </el-table-column>
          <el-table-column label="单价">
            <template #default="{row}"><el-input-number v-model="row.unitPrice" :min="0" :step="1" /></template>
          </el-table-column>
        </el-table>
      </el-form-item>
      <el-button type="primary" v-permission="'school.procurement.orders.create'" @click="submit">提交订单</el-button>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import api from '../store/auth';
const form = reactive({ supplierId: 'sup-v1', lines: [] as any[] });
const items = ref<any[]>([]);
const keyword = ref('');
const search = async () => {
  const { data } = await api.get('/v1/school/procurement/items', { params: { source: 'pool', keyword: keyword.value } });
  items.value = data.data || [];
};
const addLine = (row: any) => {
  form.lines.push({ itemId: row.id, quantity: 1, unitPrice: 100 });
};
const submit = async () => {
  const { data } = await api.post('/v1/school/procurement/orders', form);
  ElMessage.success('已创建订单 ' + data.data.id);
};
</script>
