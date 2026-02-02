<template>
  <nav class="admin-navbar">
    <div class="container">
      <div class="navbar-content">
        <!-- Logo和标题 -->
        <div class="navbar-brand">
          <h1>图书馆管理系统</h1>
        </div>
        
        <!-- 导航菜单 -->
        <div class="navbar-menu">
          <ul class="menu-list">
            <li class="menu-item">
              <router-link to="/admin" :class="{ 'active': $route.path === '/admin' }">
                <span class="menu-icon">📊</span>
                <span class="menu-text">仪表盘</span>
              </router-link>
            </li>
            <li class="menu-item">
              <router-link to="/admin/users" :class="{ 'active': $route.path === '/admin/users' }">
                <span class="menu-icon">👥</span>
                <span class="menu-text">用户管理</span>
              </router-link>
            </li>
            <li class="menu-item">
              <router-link to="/admin/books" :class="{ 'active': $route.path === '/admin/books' }">
                <span class="menu-icon">📚</span>
                <span class="menu-text">图书管理</span>
              </router-link>
            </li>
            <li class="menu-item">
              <router-link to="/admin/borrow-records" :class="{ 'active': $route.path === '/admin/borrow-records' }">
                <span class="menu-icon">📋</span>
                <span class="menu-text">借阅记录</span>
              </router-link>
            </li>
            <li class="menu-item">
              <router-link to="/admin/statistics" :class="{ 'active': $route.path === '/admin/statistics' }">
                <span class="menu-icon">📈</span>
                <span class="menu-text">统计分析</span>
              </router-link>
            </li>
            <li class="menu-item">
              <router-link to="/admin/seats" :class="{ 'active': $route.path === '/admin/seats' }">
                <span class="menu-icon">🪑</span>
                <span class="menu-text">座位管理</span>
              </router-link>
            </li>
            <li class="menu-item">
              <router-link to="/admin/seat-reservations" :class="{ 'active': $route.path === '/admin/seat-reservations' }">
                <span class="menu-icon">📋</span>
                <span class="menu-text">预约管理</span>
              </router-link>
            </li>
          </ul>
        </div>
        
        <!-- 右侧功能区 -->
        <div class="navbar-right">
          <!-- 深色模式切换 -->
          <button class="mode-toggle" @click="toggleDarkMode" title="切换主题">
            {{ darkMode ? '🌞' : '🌙' }}
          </button>
          
          <!-- 退出登录 -->
          <button class="logout-btn" @click="handleLogout">
            <span class="menu-icon">🚪</span>
            <span class="menu-text">退出登录</span>
          </button>
        </div>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const darkMode = ref(false);

// 切换深色模式
const toggleDarkMode = () => {
  darkMode.value = !darkMode.value;
  document.documentElement.classList.toggle('dark-mode', darkMode.value);
  localStorage.setItem('theme', darkMode.value ? 'dark' : 'light');
};

// 退出登录
const handleLogout = () => {
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  sessionStorage.removeItem('role');
  router.push('/login');
};

// 初始化主题
onMounted(() => {
  const savedTheme = localStorage.getItem('theme');
  darkMode.value = savedTheme === 'dark' || 
    (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark-mode', darkMode.value);
});
</script>

<style scoped>
.admin-navbar {
  background-color: #409eff;
  color: white;
  padding: 20px 0;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 20px;
}

.navbar-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: nowrap;
  white-space: nowrap;
  width: 100%;
}

.navbar-brand h1 {
  font-size: 22px;
  margin: 0;
  font-weight: 600;
  white-space: nowrap;
}

.navbar-menu {
  flex: 1;
  margin: 0 16px;
  min-width: 0;
  display: flex;
  justify-content: center;
}

.menu-list {
  display: flex;
  gap: 10px;
  list-style: none;
  margin: 0;
  padding: 0;
  flex-wrap: nowrap;
  justify-content: center;
  overflow-x: visible;
  width: 100%;
}

.menu-item {
  flex-shrink: 1;
  flex-grow: 0;
}

.menu-item a {
  display: flex;
  align-items: center;
  gap: 8px;
  color: white;
  text-decoration: none;
  padding: 10px 16px;
  border-radius: 6px;
  transition: all 0.3s;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  min-width: 80px;
  justify-content: center;
}

.menu-item a:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.menu-item a.active {
  background-color: #67c23a;
  color: white;
  font-weight: 600;
}

.menu-icon {
  font-size: 16px;
  min-width: 20px;
  text-align: center;
}

.menu-text {
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
}

.navbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.mode-toggle, .logout-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  background-color: rgba(255, 255, 255, 0.1);
  color: white;
  border: none;
  padding: 12px 20px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s;
  white-space: nowrap;
}

.mode-toggle:hover, .logout-btn:hover {
  background-color: rgba(255, 255, 255, 0.2);
}

.mode-toggle {
  padding: 10px;
  font-size: 16px;
}

/* 深色模式 */
.dark-mode .admin-navbar {
  background-color: #3a8ee6;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

/* 响应式设计 */
@media (max-width: 992px) {
  .navbar-menu {
    margin: 0 20px;
  }
  
  .menu-list {
    gap: 10px;
  }
  
  .menu-item a {
    padding: 8px 12px;
  }
  
  .menu-text {
    font-size: 13px;
  }
}

@media (max-width: 768px) {
  .navbar-content {
    flex-wrap: wrap;
    gap: 15px;
  }
  
  .navbar-menu {
    order: 3;
    margin: 0;
    width: 100%;
    overflow-x: auto;
  }
  
  .menu-list {
    min-width: 600px;
  }
  
  .navbar-brand h1 {
    font-size: 20px;
  }
}

@media (max-width: 480px) {
  .container {
    padding: 0 10px;
  }
  
  .navbar-brand h1 {
    font-size: 18px;
  }
  
  .menu-item a {
    padding: 6px 10px;
  }
  
  .menu-icon {
    font-size: 16px;
  }
  
  .menu-text {
    display: none;
  }
}
</style>