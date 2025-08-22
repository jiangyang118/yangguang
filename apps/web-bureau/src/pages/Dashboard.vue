<template>
  <div>
    <h2>数据监测驾驶舱</h2>
    <div style="display:flex;gap:16px">
      <el-card>总采购额：{{ data?.totalPurchase || 0 }}</el-card>
      <el-card>就餐人次：{{ data?.dining || 0 }}</el-card>
      <el-card>人均餐费：{{ data?.perCapita?.toFixed(2) || 0 }}</el-card>
    </div>
    <div ref="chartEl" style="width:100%;height:360px;margin-top:16px"></div>
  </div>
</template>
<script setup lang="ts">
import * as echarts from 'echarts';
import { onMounted, ref } from 'vue';
import axios from 'axios';
const chartEl = ref<HTMLDivElement | null>(null);
const data = ref<any>(null);
onMounted(async () => {
  const api = axios.create({ baseURL: '/api' });
  const token = localStorage.getItem('token');
  api.interceptors.request.use(c => { if (token) c.headers = { ...c.headers, Authorization: `Bearer ${token}` }; return c; });
  const res = await api.get('/v1/bureau/analytics/overview');
  data.value = res.data.data;
  const chart = echarts.init(chartEl.value!);
  chart.setOption({
    title: { text: '采购与人均餐费' },
    xAxis: { type: 'category', data: ['采购', '人均'] },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: [data.value.totalPurchase, data.value.perCapita] }]
  });
});
</script>
