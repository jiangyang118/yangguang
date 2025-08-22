<template>
  <div style="max-width:360px;margin:64px auto">
    <h2>教育局登录</h2>
    <el-form :model="form">
      <el-form-item label="用户名"><el-input v-model="form.username" /></el-form-item>
      <el-form-item label="密码"><el-input type="password" v-model="form.password" /></el-form-item>
      <el-form-item><el-button type="primary" @click="login">登录</el-button></el-form-item>
    </el-form>
  </div>
</template>
<script setup lang="ts">
import axios from 'axios';
import { reactive } from 'vue';
import { useRouter } from 'vue-router';
const api = axios.create({ baseURL: '/api' });
const router = useRouter();
const form = reactive({ username: 'bureau', password: '123456' });
const login = async () => {
  const { data } = await api.post('/v1/auth/login', form);
  localStorage.setItem('token', data.data.accessToken);
  router.push('/');
};
</script>
