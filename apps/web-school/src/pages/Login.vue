<template>
  <div style="max-width:360px;margin:64px auto">
    <h2>学校端登录</h2>
    <el-form :model="form" label-width="80px" @submit.prevent>
      <el-form-item label="用户名">
        <el-input v-model="form.username"></el-input>
      </el-form-item>
      <el-form-item label="密码">
        <el-input type="password" v-model="form.password"></el-input>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="doLogin">登录</el-button>
      </el-form-item>
      <div>示例：用户名 s1admin 密码 123456</div>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../store/auth';

const router = useRouter();
const auth = useAuthStore();
const form = reactive({ username: 's1admin', password: '123456' });
const doLogin = async () => {
  await auth.login(form.username, form.password);
  router.push('/');
};
</script>

