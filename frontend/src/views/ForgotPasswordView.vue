<template>
  <div class="forgot-password-container">
    <div class="forgot-password-card">
      <h2>大学图书馆管理系统</h2>
      <h3>忘记密码</h3>
      <form @submit.prevent="handleForgotPassword">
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
          <label for="username">用户名</label>
          <input 
            type="text" 
            id="username" 
            v-model="formData.username" 
            placeholder="请输入用户名（学号或职工号）"
            required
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
        <div class="form-group">
          <label for="contactMethod">联系方式</label>
          <select id="contactMethod" v-model="formData.contactMethod" required @change="handleContactMethodChange">
            <option value="phone">手机号</option>
            <option value="email">邮箱</option>
          </select>
        </div>
        <div class="form-group">
          <label :for="formData.contactMethod">{{ formData.contactMethod === 'phone' ? '手机号' : '邮箱' }}</label>
          <div class="contact-input-wrapper">
            <input 
              :type="formData.contactMethod === 'email' ? 'email' : 'tel'" 
              :id="formData.contactMethod" 
              v-model="formData.contactValue" 
              :placeholder="formData.contactMethod === 'phone' ? '请输入手机号' : '请输入邮箱'"
              required
            >
            <button 
              type="button" 
              class="send-code-btn" 
              :disabled="countdown > 0" 
              @click="sendVerificationCode"
            >
              {{ countdown > 0 ? `${countdown}s后重新发送` : '发送验证码' }}
            </button>
          </div>
        </div>
        <div class="form-group">
          <label for="verificationCode">验证码</label>
          <input 
            type="text" 
            id="verificationCode" 
            v-model="formData.verificationCode" 
            placeholder="请输入验证码"
            required
          >
        </div>
        <div class="form-group">
          <label for="newPassword">新密码</label>
          <input 
            type="password" 
            id="newPassword" 
            v-model="formData.newPassword" 
            placeholder="请输入新密码"
            required
            minlength="6"
          >
        </div>
        <div class="form-group">
          <label for="confirmPassword">确认新密码</label>
          <input 
            type="password" 
            id="confirmPassword" 
            v-model="formData.confirmPassword" 
            placeholder="请再次输入新密码"
            required
            minlength="6"
          >
          <div class="error-message" v-if="formData.newPassword && formData.confirmPassword && formData.newPassword !== formData.confirmPassword">
            两次输入的密码不一致
          </div>
        </div>
        <div class="error-message" v-if="errorMsg">{{ errorMsg }}</div>
        <button type="submit" class="submit-btn" :disabled="loading || (formData.newPassword && formData.confirmPassword && formData.newPassword !== formData.confirmPassword)">
          {{ loading ? '处理中...' : '重置密码' }}
        </button>
      </form>
      <div class="login-link">
        <span>想起密码了？</span>
        <router-link to="/login">返回登录</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

// 表单数据
const formData = reactive({
  realName: '',
  username: '',
  college: '',
  contactMethod: 'phone', // phone or email
  contactValue: '',
  verificationCode: '',
  newPassword: '',
  confirmPassword: ''
});

const errorMsg = ref('');
const loading = ref(false);
const countdown = ref(0);
const timer = ref(null);

// 切换联系方式处理
const handleContactMethodChange = () => {
  formData.contactValue = '';
  formData.verificationCode = '';
};

// 发送验证码
const sendVerificationCode = async () => {
  try {
    if (!formData.realName || !formData.username || !formData.college || !formData.contactValue) {
      errorMsg.value = '请填写完整信息后再发送验证码';
      return;
    }

    // 模拟发送验证码
    
    // 显示成功提示
    alert('验证码已发送，验证码为：123456（仅用于测试）');
    
    // 开始倒计时
    startCountdown();
  } catch (error) {
    console.error('发送验证码失败:', error);
    errorMsg.value = '发送验证码失败，请稍后重试';
  }
};

// 倒计时功能
const startCountdown = () => {
  countdown.value = 60;
  if (timer.value) clearInterval(timer.value);
  
  timer.value = setInterval(() => {
    countdown.value--;
    if (countdown.value <= 0) {
      clearInterval(timer.value);
      timer.value = null;
    }
  }, 1000);
};

// 忘记密码处理
const handleForgotPassword = async () => {
  try {
    loading.value = true;
    errorMsg.value = '';
    
    // 验证密码一致性
    if (formData.newPassword !== formData.confirmPassword) {
      errorMsg.value = '两次输入的密码不一致';
      return;
    }
    
    // 验证验证码（模拟）
    if (formData.verificationCode !== '123456') {
      errorMsg.value = '验证码错误';
      return;
    }
    
    // 模拟重置密码
    
    // 重置成功，跳转到登录页
    alert('密码重置成功，请使用新密码登录');
    router.push('/login');
  } catch (error) {
    console.error('重置密码失败:', error);
    errorMsg.value = '重置密码失败，请稍后重试';
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.forgot-password-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 20px;
}

.forgot-password-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  padding: 30px;
  width: 100%;
  max-width: 500px;
}

.forgot-password-card h2 {
  text-align: center;
  color: #303133;
  margin-bottom: 10px;
}

.forgot-password-card h3 {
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

.contact-input-wrapper {
  display: flex;
  gap: 10px;
}

.contact-input-wrapper input {
  flex: 1;
}

.send-code-btn {
  padding: 10px 15px;
  background-color: #67c23a;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.3s;
  min-width: 120px;
}

.send-code-btn:hover:not(:disabled) {
  background-color: #85ce61;
}

.send-code-btn:disabled {
  background-color: #c0e6b2;
  cursor: not-allowed;
}

.error-message {
  color: #f56c6c;
  font-size: 12px;
  margin-bottom: 15px;
  text-align: left;
}

.submit-btn {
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

.submit-btn:hover:not(:disabled) {
  background-color: #66b1ff;
}

.submit-btn:disabled {
  background-color: #c6e2ff;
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
.dark-mode .forgot-password-container {
  background-color: #1a1a1a;
}

.dark-mode .forgot-password-card {
  background-color: #2c2c2c;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .forgot-password-card h2 {
  color: #ffffff;
}

.dark-mode .forgot-password-card h3 {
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
</style>