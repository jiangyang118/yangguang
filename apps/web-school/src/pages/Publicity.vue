<template>
  <div>
    <h3>公示报表</h3>
    <el-input v-model="title" placeholder="报表标题" style="max-width:300px" />
    <el-select v-model="format" style="width:120px;margin-left:8px">
      <el-option label="PDF" value="PDF" />
      <el-option label="Excel" value="XLSX" />
    </el-select>
    <el-button type="primary" style="margin-left:8px" @click="generate" v-permission="'school.publicity.reports.create'">生成</el-button>
    <div v-if="report">
      <p>状态：{{ report.status }}</p>
      <p v-if="report.attachment">下载：<a :href="report.attachment.url" target="_blank">{{ report.attachment.name }}</a></p>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import api from '../store/auth';
const title = ref('每周公示报表');
const format = ref<'PDF' | 'XLSX'>('PDF');
const report = ref<any>(null);
const generate = async () => {
  const { data } = await api.post('/v1/school/publicity/reports', { title: title.value, format: format.value });
  report.value = data.data;
  const id = report.value.id;
  const timer = setInterval(async () => {
    const res = await api.get(`/v1/school/publicity/reports/${id}`);
    report.value = res.data.data;
    if (report.value?.status === 'DONE') clearInterval(timer);
  }, 1000);
};
</script>
