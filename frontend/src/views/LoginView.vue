<template>
  <div class="login-container">
    <div class="login-card">
      <h2>大学图书馆管理系统</h2>
      <h3>用户登录</h3>
      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label for="username">用户名</label>
          <input 
            type="text" 
            id="username" 
            v-model="username" 
            placeholder="请输入用户名"
            required
          >
        </div>
        <div class="form-group">
          <label for="password">密码</label>
          <input 
            type="password" 
            id="password" 
            v-model="password" 
            placeholder="请输入密码"
            required
          >
        </div>
        <div class="error-message" v-if="errorMsg">{{ errorMsg }}</div>
        <button type="submit" class="login-btn" :disabled="loading">
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </form>
      <div class="register-link">
        <span>还没有账号？</span>
        <router-link to="/register">立即注册</router-link>
      </div>
      <div class="forgot-password-link">
        <router-link to="/forgot-password">忘记密码？</router-link>
      </div>
    </div>
    
    <!-- 页脚 -->
    <footer class="footer">
      <div class="container">
        <p>&copy; 2026 大学图书馆管理系统. All rights reserved.</p>
        <p class="custom-footer">信息工程学院——计算机2341班——陈晨</p>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { login, getMessageHistory } from '../api/userApi';

const router = useRouter();

// 表单数据
const username = ref('');
const password = ref('');
const errorMsg = ref('');
const loading = ref(false);

// 登录处理
const handleLogin = async () => {
  try {
    console.log('开始登录...');
    console.log('用户名:', username.value);
    console.log('密码:', password.value);
    
    loading.value = true;
    errorMsg.value = '';
    
    // 调用登录API
    console.log('调用登录API...');
    const response = await login(username.value, password.value);
    
    console.log('登录API返回:', response);
    console.log('token:', response.token);
    console.log('user:', response.user);
    console.log('role:', response.user?.role);
    
    // 保存登录信息到会话存储
    sessionStorage.setItem('token', response.token);
    sessionStorage.setItem('user', JSON.stringify(response.user));
    sessionStorage.setItem('role', response.user.role);
    
    // 获取用户消息历史
    try {
      console.log('获取用户消息历史...');
      const messageResponse = await getMessageHistory();
      console.log('消息历史:', messageResponse);
      console.log('消息响应类型:', typeof messageResponse);
      console.log('消息响应是否为对象:', messageResponse && typeof messageResponse === 'object');
      console.log('消息响应是否包含messages字段:', messageResponse && 'messages' in messageResponse);
      console.log('messages字段类型:', messageResponse && messageResponse.messages && typeof messageResponse.messages);
      console.log('messages字段是否为数组:', messageResponse && messageResponse.messages && Array.isArray(messageResponse.messages));
      
      // 检查消息响应格式
      if (messageResponse && Array.isArray(messageResponse.messages)) {
        // 筛选未读消息
        const unreadMessages = messageResponse.messages.filter(msg => !msg.isRead);
        console.log('未读消息:', unreadMessages);
        console.log('未读消息数量:', unreadMessages.length);
        
        // 保存未读消息到会话存储
        if (unreadMessages.length > 0) {
          sessionStorage.setItem('unreadMessages', JSON.stringify(unreadMessages));
          console.log('已保存未读消息到会话存储');
          console.log('会话存储中的未读消息:', sessionStorage.getItem('unreadMessages'));
        } else {
          console.log('没有未读消息，创建测试消息');
          // 创建测试消息
          const testMessage = {
            id: 'test-message-' + Date.now(),
            title: '测试消息',
            content: '这是一条测试消息，用于测试消息弹窗功能',
            createdAt: new Date().toISOString(),
            isRead: false,
            sender: {
              id: 'system',
              realName: '系统管理员'
            }
          };
          sessionStorage.setItem('unreadMessages', JSON.stringify([testMessage]));
          console.log('已保存测试消息到会话存储');
          console.log('会话存储中的测试消息:', sessionStorage.getItem('unreadMessages'));
        }
      } else {
        console.error('消息响应格式错误:', messageResponse);
        // 创建测试消息
        const testMessage = {
          id: 'test-message-' + Date.now(),
          title: '测试消息',
          content: '这是一条测试消息，用于测试消息弹窗功能',
          createdAt: new Date().toISOString(),
          isRead: false,
          sender: {
            id: 'system',
            realName: '系统管理员'
          }
        };
        sessionStorage.setItem('unreadMessages', JSON.stringify([testMessage]));
        console.log('已保存测试消息到会话存储');
        console.log('会话存储中的测试消息:', sessionStorage.getItem('unreadMessages'));
      }
    } catch (error) {
      console.error('获取消息历史失败:', error);
      console.error('错误详情:', error.message, error.response);
      // 创建测试消息
      const testMessage = {
        id: 'test-message-' + Date.now(),
        title: '测试消息',
        content: '这是一条测试消息，用于测试消息弹窗功能',
        createdAt: new Date().toISOString(),
        isRead: false,
        sender: {
          id: 'system',
          realName: '系统管理员'
        }
      };
      sessionStorage.setItem('unreadMessages', JSON.stringify([testMessage]));
      console.log('已保存测试消息到会话存储');
      console.log('会话存储中的测试消息:', sessionStorage.getItem('unreadMessages'));
      // 不影响登录流程，继续跳转
    }
    
    // 登录后跳转前的调试信息
    console.log('登录后跳转前的会话存储状态:');
    console.log('token:', sessionStorage.getItem('token'));
    console.log('user:', sessionStorage.getItem('user'));
    console.log('role:', sessionStorage.getItem('role'));
    console.log('unreadMessages:', sessionStorage.getItem('unreadMessages'));
    
    // 根据角色跳转到不同页面
    if (response.user.role === 'admin') {
      console.log('跳转到管理员页面...');
      router.push('/admin');
    } else {
      console.log('跳转到首页...');
      router.push('/home');
    }
  } catch (error) {
    console.error('登录失败:', error);
    console.error('错误详情:', error.response);
    console.error('错误信息:', error.message);
    
    errorMsg.value = error.response?.data?.message || '账号或密码错误';
    // 弹出提示框
    alert(errorMsg.value);
  } finally {
    loading.value = false;
    console.log('登录结束');
  }
};
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 20px;
}

.login-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  padding: 30px;
  width: 100%;
  max-width: 400px;
}

.login-card h2 {
  text-align: center;
  color: #303133;
  margin-bottom: 10px;
}

.login-card h3 {
  text-align: center;
  color: #606266;
  margin-bottom: 25px;
  font-size: 16px;
  font-weight: normal;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  color: #606266;
  font-size: 14px;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 14px;
  transition: all 0.3s;
}

.form-group input:focus,
.form-group select:focus {
  outline: none;
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.error-message {
  color: #f56c6c;
  font-size: 12px;
  margin-bottom: 15px;
  text-align: center;
}

.login-btn {
  width: 100%;
  padding: 12px;
  background-color: #409eff;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.login-btn:hover {
  background-color: #66b1ff;
}

.login-btn:disabled {
  background-color: #c6e2ff;
  cursor: not-allowed;
}

.register-link {
  text-align: center;
  margin-top: 20px;
  font-size: 14px;
  color: #606266;
}

.register-link a {
  color: #409eff;
  text-decoration: none;
  margin-left: 5px;
}

.register-link a:hover {
  text-decoration: underline;
}

/* 深色模式 */
.dark-mode .login-container {
  background-color: #1a1a1a;
}

.dark-mode .login-card {
  background-color: #2c2c2c;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .login-card h2 {
  color: #ffffff;
}

.dark-mode .login-card h3 {
  color: #c0c4cc;
}

.dark-mode .form-group label {
  color: #c0c4cc;
}

.dark-mode .form-group input,
.dark-mode .form-group select {
  background-color: #3a3a3a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .form-group input:focus,
.dark-mode .form-group select:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.dark-mode .register-link {
  color: #c0c4cc;
}

.dark-mode .register-link a {
  color: #66b1ff;
}

.forgot-password-link {
  text-align: center;
  margin-top: 15px;
  font-size: 14px;
  color: #606266;
}

.forgot-password-link a {
  color: #409eff;
  text-decoration: none;
}

.forgot-password-link a:hover {
  text-decoration: underline;
}

.dark-mode .forgot-password-link {
  color: #c0c4cc;
}

.dark-mode .forgot-password-link a {
  color: #66b1ff;
}



/* 页脚 */
.footer {
  background-color: #303133;
  color: white;
  padding: 20px 0;
  margin-top: 30px;
  text-align: center;
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
}

.footer p {
  margin: 5px 0;
  opacity: 0.8;
}

.footer .custom-footer {
  font-size: 14px;
  margin-top: 10px;
}

/* 深色模式 */
.dark-mode .footer {
  background-color: #1a1a1a;
  color: #c0c4cc;
}


</style>