<template>
  <div class="register-container">
    <div class="register-card">
      <h2>大学图书馆管理系统</h2>
      <h3>用户注册</h3>
      <form @submit.prevent="handleRegister">
        <!-- 用户名由学号或教职工号自动生成 -->
        <div class="form-group">
          <label for="role">身份</label>
          <select id="role" v-model="formData.role" required>
            <option value="">请选择身份</option>
            <option value="student">学生</option>
            <option value="teacher">教职工</option>
          </select>
        </div>
        <div class="form-group">
          <label for="studentId">{{ formData.role === 'student' ? '学号' : '教职工号' }}</label>
          <input 
            type="text" 
            id="studentId" 
            v-model="formData.studentId" 
            :placeholder="formData.role === 'student' ? '请输入学号' : '请输入教职工号'"
            required
          >
        </div>
        <div class="form-group">
          <label for="realName">真实姓名</label>
          <input 
            type="text" 
            id="realName" 
            v-model="formData.realName" 
            placeholder="请输入真实姓名"
            required
          >
        </div>
        <div class="form-group">
          <label for="password">密码</label>
          <input 
            type="password" 
            id="password" 
            v-model="formData.password" 
            placeholder="请输入密码"
            required
            minlength="6"
          >
        </div>
        <div class="form-group">
          <label for="confirmPassword">确认密码</label>
          <input 
            type="password" 
            id="confirmPassword" 
            v-model="confirmPassword" 
            placeholder="请再次输入密码"
            required
            minlength="6"
          >
          <div class="error-message" v-if="formData.password && confirmPassword && formData.password !== confirmPassword">
            两次输入的密码不一致
          </div>
        </div>
        <div class="form-group">
          <label for="email">邮箱</label>
          <input 
            type="email" 
            id="email" 
            v-model="formData.email" 
            placeholder="请输入邮箱"
          >
        </div>
        <div class="form-group">
          <label for="phone">手机号</label>
          <input 
            type="tel" 
            id="phone" 
            v-model="formData.phone" 
            placeholder="请输入手机号"
          >
        </div>
        <div class="form-group">
          <label for="college">学院</label>
          <select id="college" v-model="formData.college" required>
            <option value="">请选择学院</option>
            <option value="化学与材料工程学院">化学与材料工程学院</option>
            <option value="环境与安全工程学院">环境与安全工程学院</option>
            <option value="生命健康学院">生命健康学院</option>
            <option value="智能制造学院">智能制造学院</option>
            <option value="电气与控制工程学院">电气与控制工程学院</option>
            <option value="信息工程学院">信息工程学院</option>
            <option value="经济管理学院">经济管理学院</option>
            <option value="建筑与艺术设计学院">建筑与艺术设计学院</option>
            <option value="马克思主义学院">马克思主义学院</option>
            <option value="国际教育学院">国际教育学院</option>
            <option value="继续教育学院">继续教育学院</option>
            <option value="基础科学部">基础科学部</option>
            <option value="体育工作部">体育工作部</option>
            <option value="图书馆">图书馆</option>
            <option value="机关">机关</option>
          </select>
        </div>
        <div class="error-message" v-if="errorMsg">{{ errorMsg }}</div>
        <button type="submit" class="register-btn" :disabled="loading || (formData.password && confirmPassword && formData.password !== confirmPassword)">
          {{ loading ? '注册中...' : '注册' }}
        </button>
      </form>
      <div class="login-link">
        <span>已有账号？</span>
        <router-link to="/login">立即登录</router-link>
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
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { register } from '../api/userApi';

const router = useRouter();

// 表单数据
const formData = reactive({
  role: '',
  studentId: '',
  realName: '',
  password: '',
  email: '',
  phone: '',
  college: ''
});

const confirmPassword = ref('');
const errorMsg = ref('');
const loading = ref(false);

// 注册处理
const handleRegister = async () => {
  try {
    loading.value = true;
    errorMsg.value = '';
    
    // 验证密码一致性
    if (formData.password !== confirmPassword.value) {
      errorMsg.value = '两次输入的密码不一致';
      return;
    }
    
    // 自动生成用户名：学号或教职工号
    const userData = {
      ...formData,
      username: formData.studentId
    };
    
    // 调用注册API
    await register(userData);
    
    // 注册成功，跳转到登录页
    alert('注册成功，请登录');
    router.push('/login');
  } catch (error) {
    errorMsg.value = error.response?.data?.message || '注册失败，请稍后重试';
    console.error('注册失败:', error);
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.register-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 20px;
}

.register-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  padding: 30px;
  width: 100%;
  max-width: 500px;
}

.register-card h2 {
  text-align: center;
  color: #303133;
  margin-bottom: 10px;
}

.register-card h3 {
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
  text-align: left;
}

.register-btn {
  width: 100%;
  padding: 12px;
  background-color: #67c23a;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.register-btn:hover {
  background-color: #85ce61;
}

.register-btn:disabled {
  background-color: #c0e6b2;
  cursor: not-allowed;
}

.login-link {
  text-align: center;
  margin-top: 20px;
  font-size: 14px;
  color: #606266;
}

.login-link a {
  color: #409eff;
  text-decoration: none;
  margin-left: 5px;
}

.login-link a:hover {
  text-decoration: underline;
}

/* 深色模式 */
.dark-mode .register-container {
  background-color: #1a1a1a;
}

.dark-mode .register-card {
  background-color: #2c2c2c;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .register-card h2 {
  color: #ffffff;
}

.dark-mode .register-card h3 {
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

.dark-mode .login-link {
  color: #c0c4cc;
}

.dark-mode .login-link a {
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

/* 调整容器样式以适应页脚 */
.register-container {
  position: relative;
  padding-bottom: 100px;
}
</style>