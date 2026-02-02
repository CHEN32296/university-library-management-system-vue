import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  // 公共路由
  {
    path: '/',
    name: 'Login',
    component: () => import('../views/LoginView.vue')
  },
  {
    path: '/home',
    name: 'Home',
    component: () => import('../views/HomeView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/login',
    redirect: '/'
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('../views/RegisterView.vue')
  },
  {
    path: '/forgot-password',
    name: 'ForgotPassword',
    component: () => import('../views/ForgotPasswordView.vue')
  },
  {
    path: '/books',
    name: 'Books',
    component: () => import('../views/BooksView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/book/:id',
    name: 'BookDetail',
    component: () => import('../views/BookDetailView.vue'),
    meta: { requiresAuth: true }
  },
  
  // 用户路由
  {
    path: '/user/profile',
    name: 'UserProfile',
    component: () => import('../views/UserProfileView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/user/current-borrows',
    name: 'CurrentBorrows',
    component: () => import('../views/user/CurrentBorrowsView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/user/borrow-history',
    name: 'BorrowHistory',
    component: () => import('../views/user/BorrowHistoryView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/user/reservations',
    name: 'UserReservations',
    component: () => import('../views/user/ReservationsView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/seat-reservation',
    name: 'SeatReservation',
    component: () => import('../views/SeatReservationView.vue'),
    meta: { requiresAuth: true }
  },
  
  // 管理员路由
  {
    path: '/admin',
    name: 'AdminDashboard',
    component: () => import('../views/admin/DashboardView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/admin/users',
    name: 'AdminUsers',
    component: () => import('../views/admin/UsersView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/admin/books',
    name: 'AdminBooks',
    component: () => import('../views/admin/BooksView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/admin/borrow-records',
    name: 'AdminBorrowRecords',
    component: () => import('../views/admin/BorrowRecordsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  { path: '/admin/statistics', name: 'AdminStatistics', component: () => import('../views/admin/StatisticsView.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
  { path: '/admin/seats', name: 'AdminSeats', component: () => import('../views/admin/SeatsView.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
  { path: '/admin/seat-reservations', name: 'AdminSeatReservations', component: () => import('../views/admin/SeatReservationsView.vue'), meta: { requiresAuth: true, requiresAdmin: true } }]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  // 获取存储的认证信息
  const token = sessionStorage.getItem('token')
  const user = sessionStorage.getItem('user') ? JSON.parse(sessionStorage.getItem('user')) : null
  const role = sessionStorage.getItem('role')
  
  // 添加调试日志
  console.log('=== 路由守卫执行 ===')
  console.log('当前路径:', to.path)
  console.log('Token存在:', !!token)
  console.log('User存在:', !!user)
  console.log('Role存在:', !!role)
  console.log('需要认证:', to.matched.some(record => record.meta.requiresAuth))
  console.log('完整路由信息:', to)
  
  // 检查是否需要认证
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin)
  
  // 根路径处理
  if (to.path === '/') {
    // 如果已登录，跳转到对应角色的首页
    if (token && user && role) {
      if (role === 'admin') {
        next({ name: 'AdminDashboard', replace: true })
      } else {
        next({ name: 'Home', replace: true })
      }
    } else {
      // 未登录，直接显示登录页面（根路径本身就是登录页）
      next()
    }
    return
  }
  
  // 公共页面：登录、注册、忘记密码
  if (to.name === 'Login' || to.name === 'Register' || to.name === 'ForgotPassword') {
    // 如果已登录，跳转到对应角色的首页
    if (token && user && role) {
      if (role === 'admin') {
        next({ name: 'AdminDashboard', replace: true })
      } else {
        next({ name: 'Home', replace: true })
      }
    } else {
      next()
    }
  } 
  // 需要认证的页面
  else if (requiresAuth) {
    // 检查是否已登录
    if (!token || !user || !role) {
      // 未登录，跳转到登录页
      next({ name: 'Login', replace: true })
    } 
    // 检查是否需要管理员权限
    else if (requiresAdmin && role !== 'admin') {
      // 普通用户尝试访问管理员页面，跳转到用户首页
      next({ name: 'Home', replace: true })
    } 
    // 认证通过
    else {
      next()
    }
  } 
  // 其他页面，默认重定向到登录页
  else {
    // 未登录用户访问非认证页面，重定向到登录页
    if (!token || !user || !role) {
      next({ name: 'Login', replace: true })
    } else {
      next()
    }
  }
})

export default router