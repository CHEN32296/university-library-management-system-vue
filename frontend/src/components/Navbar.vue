<template>
  <nav class="navbar">
    <div class="navbar-container">
      <div class="navbar-logo-time">
        <div class="navbar-logo">
          <router-link to="/home">
            <h1>大学图书馆</h1>
          </router-link>
        </div>
        <div class="current-time" v-if="isLoggedIn">
          {{ currentTime }}
        </div>
      </div>
      
      <!-- 导航菜单 -->
      <div class="navbar-menu" :class="{ 'active': isMenuOpen }">
        <!-- 公共导航 -->
        <router-link to="/home" :class="['nav-link', { 'active': $route.path === '/home' }]" @click="isMenuOpen = false">首页</router-link>
        <router-link to="/books" :class="['nav-link', { 'active': $route.path === '/books' }]" @click="isMenuOpen = false">图书检索</router-link>
        
        <!-- 用户导航（登录后显示） -->
        <template v-if="isLoggedIn">
          <!-- 学生/教职工导航 -->
          <template v-if="userRole !== 'admin'">
            <router-link to="/user/current-borrows" :class="['nav-link', { 'active': $route.path === '/user/current-borrows' }]" @click="isMenuOpen = false">当前借阅</router-link>
            <router-link to="/user/borrow-history" :class="['nav-link', { 'active': $route.path === '/user/borrow-history' }]" @click="isMenuOpen = false">借阅历史</router-link>
            <router-link to="/user/reservations" :class="['nav-link', { 'active': $route.path === '/user/reservations' }]" @click="isMenuOpen = false">我的预约</router-link>
            <router-link to="/seat-reservation" :class="['nav-link', { 'active': $route.path === '/seat-reservation' }]" @click="isMenuOpen = false">座位预约</router-link>
            <router-link to="/user/profile" :class="['nav-link', { 'active': $route.path === '/user/profile' }]" @click="isMenuOpen = false">个人中心</router-link>
          </template>
          
          <!-- 管理员导航 -->
          <template v-else>
            <router-link to="/admin" :class="['nav-link', { 'active': $route.path === '/admin' }]" @click="isMenuOpen = false">管理首页</router-link>
            <router-link to="/admin/users" :class="['nav-link', { 'active': $route.path === '/admin/users' }]" @click="isMenuOpen = false">用户管理</router-link>
            <router-link to="/admin/books" :class="['nav-link', { 'active': $route.path === '/admin/books' }]" @click="isMenuOpen = false">图书管理</router-link>
            <router-link to="/admin/statistics" :class="['nav-link', { 'active': $route.path === '/admin/statistics' }]" @click="isMenuOpen = false">数据统计</router-link>
          </template>
          
          <!-- 深色模式切换 -->
          <button class="mode-toggle" @click="toggleDarkMode" title="切换主题">
            {{ darkMode ? '🌞' : '🌙' }}
          </button>
          
          <!-- 退出登录 -->
          <button class="logout-btn" @click="handleLogout(); isMenuOpen = false">退出登录</button>
        </template>
        
        <!-- 未登录导航 -->
        <template v-else>
          <router-link to="/login" class="nav-link" @click="isMenuOpen = false">登录</router-link>
          <router-link to="/register" class="nav-link" @click="isMenuOpen = false">注册</router-link>
        </template>
      </div>
      
      <!-- 移动端菜单按钮 -->
      <button class="menu-btn" @click="toggleMenu">
        <span v-if="!isMenuOpen">☰</span>
        <span v-else>✕</span>
      </button>
    </div>
  </nav>
  
  <!-- 消息通知弹窗 -->
  <MessageNotification 
    :message="currentMessage" 
    :show="showMessageModal" 
    @confirm="handleMessageConfirm"
  />
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import MessageNotification from './MessageNotification.vue';
import { markMessageAsRead, getMessageHistory } from '../api/userApi';

const router = useRouter();
const route = useRoute();

// 菜单状态
const isMenuOpen = ref(false);

// 深色模式
const darkMode = ref(false);

// 实时时间
const currentTime = ref('');

// 用户信息，使用ref存储，避免频繁读取sessionStorage
const userInfo = ref({
  token: sessionStorage.getItem('token'),
  user: null,
  role: sessionStorage.getItem('role')
});

// 消息弹窗状态
const showMessageModal = ref(false);
const currentMessage = ref(null);
const unreadMessages = ref([]);

// 计算属性，缓存计算结果
const isLoggedIn = computed(() => !!userInfo.value.token);
const userRole = computed(() => userInfo.value.role);

// 优化的时间更新函数，只在时间变化时更新
let lastTime = '';
const updateTime = () => {
  const now = new Date();
  const newTime = now.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  
  // 只有当时间真正变化时才更新，减少不必要的渲染
  if (newTime !== lastTime) {
    lastTime = newTime;
    currentTime.value = newTime;
  }
  
  // 使用requestAnimationFrame替代setInterval，更好地与浏览器渲染周期同步
  timeId.value = requestAnimationFrame(updateTime);
};

// 定时器ID
const timeId = ref(null);

// 从sessionStorage加载用户信息
const loadUserInfo = () => {
  userInfo.value = {
    token: sessionStorage.getItem('token'),
    user: JSON.parse(sessionStorage.getItem('user') || 'null'),
    role: sessionStorage.getItem('role')
  };
};

// 深色模式初始化和更新
const updateDarkMode = () => {
  const savedTheme = localStorage.getItem('theme');
  darkMode.value = savedTheme === 'dark' || 
    (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.getElementById('app').classList.toggle('dark-mode', darkMode.value);
};

// 菜单切换
const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value;
};

// 深色模式切换
const toggleDarkMode = () => {
  darkMode.value = !darkMode.value;
  document.getElementById('app').classList.toggle('dark-mode', darkMode.value);
  localStorage.setItem('theme', darkMode.value ? 'dark' : 'light');
};

// 退出登录
const handleLogout = () => {
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  sessionStorage.removeItem('role');
  sessionStorage.removeItem('unreadMessages');
  loadUserInfo(); // 更新本地状态
  router.push('/login');
};

// 检查未读消息
const checkUnreadMessages = async () => {
  try {
    console.log('开始检查未读消息...');
    console.log('当前路由:', route.path);
    console.log('当前会话存储中的所有键:', Object.keys(sessionStorage));
    
    // 首先从API获取最新的未读消息
    try {
      console.log('从API获取最新消息...');
      const response = await getMessageHistory();
      console.log('API返回的消息:', response);
      
      if (response && Array.isArray(response)) {
        // 响应拦截器已经处理了解包，所以response直接是消息数组
        // 过滤出真正的未读消息（isRead为false）
        const unread = response.filter(msg => !msg.isRead);
        console.log('过滤后的未读消息:', unread);
        console.log('未读消息数量:', unread.length);
        
        if (unread.length > 0) {
          console.log('API获取到未读消息，存储到会话存储');
          sessionStorage.setItem('unreadMessages', JSON.stringify(unread));
        } else {
          console.log('API没有返回未读消息，清除会话存储中的未读消息');
          sessionStorage.removeItem('unreadMessages');
        }
      } else if (response && response.messages) {
        // 兼容旧的响应格式
        const unread = response.messages.filter(msg => !msg.isRead);
        console.log('过滤后的未读消息:', unread);
        console.log('未读消息数量:', unread.length);
        
        if (unread.length > 0) {
          console.log('API获取到未读消息，存储到会话存储');
          sessionStorage.setItem('unreadMessages', JSON.stringify(unread));
        } else {
          console.log('API没有返回未读消息，清除会话存储中的未读消息');
          sessionStorage.removeItem('unreadMessages');
        }
      } else {
        console.log('API返回的数据格式错误，清除会话存储中的未读消息');
        sessionStorage.removeItem('unreadMessages');
      }
    } catch (apiError) {
      console.error('API获取消息失败:', apiError);
      // API失败时，保持会话存储中的未读消息不变
      console.log('API获取消息失败，保持会话存储中的未读消息不变');
    }
    
    // 只在首页处理未读消息
    if (route.path === '/home') {
      // 从会话存储读取未读消息
      const storedMessages = sessionStorage.getItem('unreadMessages');
      console.log('会话存储中的未读消息:', storedMessages);
      console.log('未读消息类型:', typeof storedMessages);
      
      if (storedMessages) {
        try {
          const messages = JSON.parse(storedMessages);
          console.log('解析后的未读消息:', messages);
          console.log('解析后的未读消息类型:', typeof messages);
          console.log('是否为数组:', Array.isArray(messages));
          console.log('数组长度:', messages.length);
          
          if (messages && Array.isArray(messages) && messages.length > 0) {
            console.log('有未读消息，准备显示弹窗');
            unreadMessages.value = messages;
            console.log('unreadMessages.value:', unreadMessages.value);
            showNextMessage();
          } else {
            console.log('没有未读消息或消息格式错误');
            showMessageModal.value = false;
            currentMessage.value = null;
            console.log('showMessageModal.value:', showMessageModal.value);
            console.log('currentMessage.value:', currentMessage.value);
          }
        } catch (parseError) {
          console.error('解析未读消息失败:', parseError);
          console.error('错误详情:', parseError.message);
          showMessageModal.value = false;
          currentMessage.value = null;
        }
      } else {
        console.log('会话存储中没有未读消息');
        showMessageModal.value = false;
        currentMessage.value = null;
        console.log('showMessageModal.value:', showMessageModal.value);
        console.log('currentMessage.value:', currentMessage.value);
      }
    } else {
      console.log('不在首页，不显示消息弹窗');
      showMessageModal.value = false;
      currentMessage.value = null;
    }
  } catch (error) {
    console.error('检查未读消息失败:', error);
    console.error('错误详情:', error.message);
    showMessageModal.value = false;
    currentMessage.value = null;
    console.log('showMessageModal.value:', showMessageModal.value);
    console.log('currentMessage.value:', currentMessage.value);
  }
};

// 显示下一条消息
const showNextMessage = () => {
  console.log('开始显示下一条消息...');
  console.log('当前路由:', route.path);
  console.log('未读消息列表长度:', unreadMessages.value.length);
  
  // 只在首页显示消息弹窗
  if (unreadMessages.value.length > 0 && route.path === '/home') {
    console.log('准备显示消息:', unreadMessages.value[0]);
    currentMessage.value = unreadMessages.value[0];
    showMessageModal.value = true;
    console.log('消息弹窗已显示:', showMessageModal.value);
  } else {
    console.log('未读消息列表为空或不在首页，不显示消息弹窗');
    showMessageModal.value = false;
    currentMessage.value = null;
  }
};

// 处理消息确认
const handleMessageConfirm = async () => {
  try {
    console.log('开始处理消息确认...');
    console.log('当前消息:', currentMessage.value);
    
    // 标记消息为已读
    if (currentMessage.value) {
      try {
        await markMessageAsRead(currentMessage.value.id);
        console.log('消息已标记为已读:', currentMessage.value.id);
      } catch (markError) {
        console.error('标记消息为已读失败:', markError);
        // 不影响消息确认流程，继续处理
      }
    }
    
    // 移除已处理的消息
    console.log('移除已处理的消息前，未读消息列表长度:', unreadMessages.value.length);
    unreadMessages.value.shift();
    console.log('移除已处理的消息后，未读消息列表长度:', unreadMessages.value.length);
    
    // 更新会话存储中的未读消息
    if (unreadMessages.value.length > 0) {
      console.log('更新会话存储中的未读消息，剩余消息数量:', unreadMessages.value.length);
      sessionStorage.setItem('unreadMessages', JSON.stringify(unreadMessages.value));
      console.log('会话存储中的未读消息:', sessionStorage.getItem('unreadMessages'));
      // 显示下一条消息（如果有的话）
      setTimeout(showNextMessage, 500);
    } else {
      console.log('所有消息已处理完毕，移除会话存储中的未读消息');
      sessionStorage.removeItem('unreadMessages');
      console.log('会话存储中的未读消息:', sessionStorage.getItem('unreadMessages'));
      showMessageModal.value = false;
      currentMessage.value = null;
      console.log('showMessageModal.value:', showMessageModal.value);
      console.log('currentMessage.value:', currentMessage.value);
    }
  } catch (error) {
    console.error('处理消息确认失败:', error);
    console.error('错误详情:', error.message);
    // 继续处理下一条消息，即使标记失败
    console.log('移除已处理的消息前，未读消息列表长度:', unreadMessages.value.length);
    unreadMessages.value.shift();
    console.log('移除已处理的消息后，未读消息列表长度:', unreadMessages.value.length);
    if (unreadMessages.value.length > 0) {
      console.log('更新会话存储中的未读消息，剩余消息数量:', unreadMessages.value.length);
      sessionStorage.setItem('unreadMessages', JSON.stringify(unreadMessages.value));
      console.log('会话存储中的未读消息:', sessionStorage.getItem('unreadMessages'));
      setTimeout(showNextMessage, 500);
    } else {
      console.log('所有消息已处理完毕，移除会话存储中的未读消息');
      sessionStorage.removeItem('unreadMessages');
      console.log('会话存储中的未读消息:', sessionStorage.getItem('unreadMessages'));
      showMessageModal.value = false;
      currentMessage.value = null;
      console.log('showMessageModal.value:', showMessageModal.value);
      console.log('currentMessage.value:', currentMessage.value);
    }
  }
};

// 监听本地存储变化，当其他组件或标签页修改localStorage时更新
const handleStorageChange = async (event) => {
  if (event.key === 'token' || event.key === 'user' || event.key === 'role') {
    loadUserInfo();
    // 用户登录后检查未读消息
    if (sessionStorage.getItem('token')) {
      setTimeout(async () => {
        await checkUnreadMessages();
      }, 500);
    }
  } else if (event.key === 'theme') {
    updateDarkMode();
  }
};

// 组件挂载
onMounted(async () => {
  // 加载用户信息
  loadUserInfo();
  
  // 初始化深色模式
  updateDarkMode();
  
  // 启动时间更新
  updateTime();
  
  // 检查未读消息
  await checkUnreadMessages();
  
  // 监听存储事件
  window.addEventListener('storage', handleStorageChange);
  
  // 监听系统主题变化
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateDarkMode);
  
  // 添加页面加载完成后的额外检查，确保消息不会被遗漏
  setTimeout(async () => {
    console.log('页面加载完成后再次检查未读消息');
    await checkUnreadMessages();
  }, 1000);
});

// 监听路由变化，当用户导航到首页时检查未读消息
watch(() => route.path, async (newPath) => {
  console.log('路由变化:', newPath);
  if (newPath === '/home') {
    console.log('导航到首页，检查未读消息');
    await checkUnreadMessages();
  }
});

// 组件卸载
onUnmounted(() => {
  // 清除时间更新请求
  if (timeId.value) {
    cancelAnimationFrame(timeId.value);
  }
  
  // 移除事件监听
  window.removeEventListener('storage', handleStorageChange);
  window.matchMedia('(prefers-color-scheme: dark)').removeEventListener('change', updateDarkMode);
});
</script>

<style scoped>
.navbar {
  background-color: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 1000;
  transition: all 0.3s ease;
}

.navbar-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 60px;
}

.navbar-logo-time {
  display: flex;
  align-items: center;
  gap: 48px;
  flex: 1;
  justify-content: flex-start;
}

.navbar-logo h1 {
  font-size: 26px;
  color: #409eff;
  margin: 0;
  font-weight: 600;
  white-space: nowrap;
}

.navbar-logo a {
  text-decoration: none;
}

.current-time {
  font-size: 15px;
  color: #606266;
  font-weight: 500;
  white-space: nowrap;
  padding: 8px 16px;
  background-color: #f5f7fa;
  border-radius: 6px;
  border: 1px solid #ebeef5;
}

.navbar-menu {
  display: flex;
  align-items: center;
  gap: 20px;
  white-space: nowrap;
  flex-shrink: 0;
}

.nav-link {
  color: #606266;
  text-decoration: none;
  font-size: 14px;
  padding: 8px 16px;
  border-radius: 4px;
  transition: all 0.3s ease;
  white-space: nowrap;
}

.nav-link:hover {
  color: #409eff;
  background-color: #ecf5ff;
}

.nav-link.active {
  color: white;
  background-color: #67c23a;
}

.nav-link.active:hover {
  color: white;
  background-color: #85ce61;
}

.mode-toggle {
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  padding: 8px;
  border-radius: 4px;
  transition: all 0.3s ease;
  white-space: nowrap;
}

.mode-toggle:hover {
  background-color: #f0f0f0;
}

.logout-btn {
  background-color: #f56c6c;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  white-space: nowrap;
}

.logout-btn:hover {
  background-color: #f78989;
}

.menu-btn {
  display: none;
  background: none;
  border: none;
  font-size: 28px;
  cursor: pointer;
  color: #606266;
  padding: 8px;
  border-radius: 4px;
  transition: all 0.3s ease;
  z-index: 1001;
}

.menu-btn:hover {
  background-color: #f0f0f0;
}

.dark-mode .menu-btn:hover {
  background-color: #3a3a3a;
}

/* 深色模式 */
.dark-mode .navbar {
  background-color: #2c2c2c;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.dark-mode .navbar-logo h1 {
  color: #66b1ff;
}

.dark-mode .current-time {
  color: #c0c4cc;
}

.dark-mode .nav-link {
  color: #c0c4cc;
}

.dark-mode .nav-link:hover {
  color: #66b1ff;
  background-color: #3a3a3a;
}

.dark-mode .nav-link.active {
  color: white;
  background-color: #67c23a;
}

.dark-mode .nav-link.active:hover {
  color: white;
  background-color: #85ce61;
}

.dark-mode .mode-toggle:hover {
  background-color: #3a3a3a;
}

.dark-mode .logout-btn {
  background-color: #f78989;
}

.dark-mode .logout-btn:hover {
  background-color: #f9a0a0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .navbar-menu {
    position: fixed;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100vh;
    background-color: white;
    flex-direction: column;
    justify-content: flex-start;
    align-items: center;
    gap: 16px;
    padding: 80px 0 20px;
    transition: left 0.3s ease;
    box-shadow: 2px 0 10px rgba(0, 0, 0, 0.2);
    z-index: 1000;
  }
  
  .navbar-menu.active {
    left: 0;
  }
  
  .menu-btn {
    display: block;
  }
  
  .navbar-logo h1 {
    font-size: 20px;
  }
  
  .current-time {
    font-size: 13px;
    padding: 6px 12px;
  }
  
  .nav-link {
    font-size: 16px;
    padding: 12px 20px;
    width: 90%;
    text-align: center;
  }
  
  .mode-toggle {
    font-size: 18px;
    padding: 10px;
  }
  
  .logout-btn {
    padding: 10px 24px;
    font-size: 15px;
  }
  
  .dark-mode .navbar-menu {
    background-color: #2c2c2c;
    box-shadow: 2px 0 10px rgba(0, 0, 0, 0.4);
  }
}
</style>