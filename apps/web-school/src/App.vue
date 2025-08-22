<template>
  <el-container style="height:100vh">
    <el-header>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>学校端</div>
        <div>
          <router-link to="/">首页</router-link>
          <router-link to="/procurement/order">采购下单</router-link>
          <router-link to="/inventory/approve">入库审核</router-link>
          <router-link to="/inventory/import-export">导入/导出</router-link>
          <router-link to="/publicity">公示报表</router-link>
        </div>
      </div>
    </el-header>
    <el-main>
      <router-view />
    </el-main>
  </el-container>
</template>

<script setup lang="ts"></script>

<style>
body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial }
a { margin-right: 12px }
</style>
