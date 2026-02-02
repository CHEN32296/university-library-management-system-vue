<template>
  <div id="app">
    <router-view />
    <!-- 消息通知组件 -->
    <MessageNotification 
      v-if="currentMessage" 
      :message="currentMessage" 
      :show="showMessage"
      @confirm="handleMessageConfirm"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import MessageNotification from './components/MessageNotification.vue'

// 初始化主题
onMounted(() => {
  const savedTheme = localStorage.getItem('theme')
  const isDark = savedTheme === 'dark' || 
    (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark-mode', isDark)
  
  // 监听主题变化
  window.addEventListener('storage', (e) => {
    if (e.key === 'theme') {
      const isDark = e.newValue === 'dark'
      document.documentElement.classList.toggle('dark-mode', isDark)
    }
  })
  
  // 初始化消息处理
  initializeMessageHandling()
})

// 消息状态管理
const currentMessage = ref(null)
const showMessage = ref(false)

// 初始化消息处理
const initializeMessageHandling = async () => {
  try {
    // 检查是否已登录
    const token = sessionStorage.getItem('token');
    if (!token) return; // 未登录，不获取消息
    
    // 暂时跳过消息处理，避免userApi加载问题
    console.log('暂时跳过消息处理，避免userApi加载问题');
  } catch (error) {
    console.error('获取未读消息失败:', error);
  }
}

// 处理消息确认
const handleMessageConfirm = async () => {
  try {
    // 暂时跳过消息标记，避免userApi加载问题
    console.log('暂时跳过消息标记，避免userApi加载问题');
  } catch (error) {
    console.error('标记消息已读失败:', error);
  } finally {
    showMessage.value = false
    currentMessage.value = null
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  transition: all 0.3s ease;
}

#app {
  min-height: 100vh;
  background-color: #ffffff;
  color: #333333;
}

.dark-mode, .dark-mode #app {
  background-color: #1a1a1a;
  color: #ffffff;
}
</style>