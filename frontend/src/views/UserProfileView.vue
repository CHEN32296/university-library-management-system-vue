<template>
  <div class="profile-container">
    <!-- 导航栏 -->
    <Navbar />
    
    <!-- 个人中心内容 -->
    <section class="profile-section">
      <div class="container">
        <h2>个人中心</h2>
        
        <!-- 个人信息卡片 -->
        <div class="profile-card">
          <h3>基本信息</h3>
          <div class="profile-info">
            <div class="info-item">
              <span class="info-label">用户名:</span>
              <span class="info-value">{{ user.username }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">真实姓名:</span>
              <span class="info-value">{{ user.realName }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">角色:</span>
              <span class="info-value">{{ roleText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">邮箱:</span>
              <span class="info-value">{{ user.email || '未设置' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">手机号:</span>
              <span class="info-value">{{ user.phone || '未设置' }}</span>
            </div>
          </div>
          <div class="profile-actions">
              <button class="edit-btn" @click="isEditing = true">编辑信息</button>
              <button class="password-btn" @click="showChangePassword = true">修改密码</button>
              <button class="message-btn" @click="toggleMessageHistory">消息历史</button>
            </div>
        </div>
        
        <!-- 编辑信息表单 -->
        <div class="edit-form-card" v-if="isEditing">
          <h3>编辑个人信息</h3>
          <form @submit.prevent="handleUpdateProfile">
            <div class="form-grid">
              <div class="form-item">
                <label for="email">邮箱</label>
                <input type="email" id="email" v-model="editForm.email">
              </div>
              <div class="form-item">
                <label for="phone">手机号</label>
                <input type="tel" id="phone" v-model="editForm.phone">
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="save-btn" :disabled="loading">保存</button>
              <button type="button" class="cancel-btn" @click="isEditing = false">取消</button>
            </div>
          </form>
        </div>
        
        <!-- 修改密码表单 -->
        <div class="password-form-card" v-if="showChangePassword">
          <h3>修改密码</h3>
          <form @submit.prevent="handleChangePassword">
            <div class="form-grid">
              <div class="form-item">
                <label for="oldPassword">旧密码</label>
                <input type="password" id="oldPassword" v-model="passwordForm.oldPassword" required minlength="6">
              </div>
              <div class="form-item">
                <label for="newPassword">新密码</label>
                <input type="password" id="newPassword" v-model="passwordForm.newPassword" required minlength="6">
              </div>
              <div class="form-item">
                <label for="confirmPassword">确认新密码</label>
                <input type="password" id="confirmPassword" v-model="passwordForm.confirmPassword" required minlength="6">
                <div class="error-message" v-if="passwordForm.newPassword && passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword">
                  两次输入的密码不一致
                </div>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="save-btn" :disabled="loading || (passwordForm.newPassword && passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword)">保存</button>
              <button type="button" class="cancel-btn" @click="showChangePassword = false">取消</button>
            </div>
          </form>
        </div>
        
        <!-- 消息历史 -->
        <div class="message-history-card" v-if="showMessageHistory">
          <h3>消息历史</h3>
          <div v-if="messagesLoading" class="loading">
            <p>加载中...</p>
          </div>
          <div v-else-if="messages.length === 0" class="empty-message">
            <p>暂无消息</p>
          </div>
          <div v-else class="message-list">
            <div class="message-item" v-for="message in messages" :key="message.id">
              <div class="message-header">
                <h4 class="message-title">{{ message.title }}</h4>
                <span class="message-time">{{ new Date(message.createdAt).toLocaleString() }}</span>
              </div>
              <div class="message-body">
                <p>{{ message.content }}</p>
              </div>
              <div class="message-footer">
                <span class="message-status" :class="{ 'read': message.isRead }">
                  {{ message.isRead ? '已读' : '未读' }}
                </span>
                <button v-if="!message.isRead" class="read-btn" @click="handleMarkMessageAsRead(message.id)">
                  标记为已读
                </button>
              </div>
            </div>
          </div>
          <div class="message-actions">
            <button class="close-btn" @click="showMessageHistory = false">关闭</button>
          </div>
        </div>
      </div>
    </section>
    
    <!-- 页脚 -->
    <footer class="footer">
      <div class="container">
        <p>&copy; 2026 大学图书馆管理系统. All rights reserved.</p>
      </div>
    </footer>
    
    <!-- 二次确认模态框 -->
    <Modal 
      v-if="showConfirmModal" 
      :title="confirmModal.title" 
      :show="showConfirmModal" 
      @close="closeConfirmModal" 
      @cancel="closeConfirmModal"
      @confirm="confirmAction"
      size="small"
    >
      <p>{{ confirmModal.message }}</p>
    </Modal>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import Navbar from '../components/Navbar.vue';
import Modal from '../components/Modal.vue';
import { getCurrentUser, updateUserProfile, changePassword, getMessageHistory, markMessageAsRead } from '../api/userApi';


// 用户信息
const user = ref({
  username: '',
  realName: '',
  email: '',
  phone: '',
  role: ''
});

const loading = ref(false);

// 编辑状态
const isEditing = ref(false);
const showChangePassword = ref(false);
const showMessageHistory = ref(false);

// 二次确认模态框状态
const showConfirmModal = ref(false);
const confirmModal = ref({
  title: '',
  message: '',
  action: null,
  params: null
});

// 显示二次确认模态框
const showConfirm = (title, message, action, params) => {
  confirmModal.value = {
    title,
    message,
    action,
    params
  };
  showConfirmModal.value = true;
};

// 关闭二次确认模态框
const closeConfirmModal = () => {
  showConfirmModal.value = false;
  confirmModal.value = {
    title: '',
    message: '',
    action: null,
    params: null
  };
};

// 确认操作
const confirmAction = async () => {
  if (confirmModal.value.action) {
    await confirmModal.value.action(confirmModal.value.params);
  }
  closeConfirmModal();
};

// 编辑表单
const editForm = reactive({
  email: '',
  phone: '',
  college: ''
});

// 密码修改表单
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
});

// 消息历史
const messages = ref([]);
const messagesLoading = ref(false);

// 获取消息历史
const fetchMessageHistory = async () => {
  messagesLoading.value = true;
  try {
    // 从后端获取消息历史
    const response = await getMessageHistory();
    messages.value = response.messages || [];
  } catch (error) {
    console.error('获取消息历史失败:', error);
    messages.value = [];
    alert('获取消息历史失败，请稍后重试');
  } finally {
    messagesLoading.value = false;
  }
};

// 切换消息历史显示
const toggleMessageHistory = () => {
  showMessageHistory.value = !showMessageHistory.value;
  if (showMessageHistory.value) {
    fetchMessageHistory();
  }
};

// 标记消息为已读
const handleMarkMessageAsRead = async (messageId) => {
  const message = messages.value.find(msg => msg.id === messageId);
  if (message) {
    try {
      await markMessageAsRead(messageId);
      message.isRead = true;
      message.readAt = new Date();
    } catch (error) {
      console.error('标记消息已读失败:', error);
      alert('标记消息已读失败，请稍后重试');
    }
  }
};



// 角色文本映射
const roleText = computed(() => {
  const roleMap = {
    student: '学生',
    teacher: '教职工',
    admin: '管理员'
  };
  return roleMap[user.value.role] || '未知角色';
});

// 获取当前用户信息
const fetchCurrentUser = async () => {
  try {
    loading.value = true;
    const response = await getCurrentUser();
    // 处理不同格式的API响应
    user.value = response.user || response || {};
    
    // 初始化编辑表单
    editForm.email = user.value.email || '';
    editForm.phone = user.value.phone || '';
    editForm.college = user.value.college || '';
  } catch (error) {
    console.error('获取用户信息失败:', error);
    // 使用模拟数据
    user.value = {
      username: 'student1',
      realName: '张三',
      email: 'zhangsan@example.com',
      phone: '13800138000',
      role: 'student',
      college: '信息工程学院'
    };
    
    editForm.email = user.value.email || '';
    editForm.phone = user.value.phone || '';
    editForm.college = user.value.college || '';
  } finally {
    loading.value = false;
  }
};

// 更新个人信息
const handleUpdateProfile = async () => {
  try {
    loading.value = true;
    await updateUserProfile(editForm);
    await fetchCurrentUser();
    isEditing.value = false;
    alert('个人信息更新成功');
  } catch (error) {
    console.error('更新个人信息失败:', error);
    alert('更新个人信息失败，请稍后重试');
  } finally {
    loading.value = false;
  }
};



// 修改密码
const handleChangePassword = async () => {
  // 验证密码
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    if (window.showModal) {
      window.showModal('错误', '两次输入的密码不一致');
    } else {
      alert('两次输入的密码不一致');
    }
    return;
  }
  
  if (passwordForm.newPassword.length < 6) {
    if (window.showModal) {
      window.showModal('错误', '新密码长度至少为6位');
    } else {
      alert('新密码长度至少为6位');
    }
    return;
  }
  
  // 显示二次确认
  showConfirm(
    '修改密码确认',
    '您确定要修改密码吗？修改后需要使用新密码登录。',
    async () => {
      try {
        loading.value = true;
        
        await changePassword(passwordForm.oldPassword, passwordForm.newPassword);
        showChangePassword.value = false;
        
        if (window.showModal) {
          window.showModal('成功', '密码修改成功，请使用新密码登录');
        } else {
          alert('密码修改成功，请使用新密码登录');
        }
        
        // 清空密码表单
        passwordForm.oldPassword = '';
        passwordForm.newPassword = '';
        passwordForm.confirmPassword = '';
      } catch (error) {
        console.error('修改密码失败:', error);
        const errorMsg = error.response?.data?.message || '修改密码失败，旧密码错误或其他原因';
        if (window.showModal) {
          window.showModal('错误', errorMsg);
        } else {
          alert(errorMsg);
        }
      } finally {
        loading.value = false;
      }
    }
  );
};

// 初始化
onMounted(() => {
  fetchCurrentUser();
});
</script>

<style scoped>
.profile-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.profile-section {
  padding: 30px 0;
  flex: 1;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.profile-section h2 {
  font-size: 28px;
  color: #303133;
  margin-bottom: 30px;
}

/* 个人信息卡片 */
.profile-card, .edit-form-card, .password-form-card {
  background-color: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.profile-card h3, .edit-form-card h3, .password-form-card h3 {
  font-size: 20px;
  color: #303133;
  margin-bottom: 20px;
}

.profile-info {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.info-label {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.info-value {
  font-size: 16px;
  color: #303133;
}

.profile-actions {
  display: flex;
  gap: 15px;
}

.edit-btn, .password-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.edit-btn {
  background-color: #409eff;
  color: white;
}

.edit-btn:hover {
  background-color: #66b1ff;
}

.password-btn {
  background-color: #67c23a;
  color: white;
}

.password-btn:hover {
  background-color: #85ce61;
}

/* 表单样式 */
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-item label {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.form-item input {
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 14px;
  outline: none;
}

.form-item input:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.form-actions {
  display: flex;
  gap: 15px;
}

.save-btn, .cancel-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.save-btn {
  background-color: #67c23a;
  color: white;
}

.save-btn:hover:not(:disabled) {
  background-color: #85ce61;
}

.save-btn:disabled {
  background-color: #c0e6b2;
  cursor: not-allowed;
}

.cancel-btn {
  background-color: #909399;
  color: white;
}

.cancel-btn:hover {
  background-color: #a6a9ad;
}

.error-message {
  color: #f56c6c;
  font-size: 12px;
  margin-top: 5px;
}

/* 页脚 */
.footer {
  background-color: #303133;
  color: white;
  padding: 30px 0;
  margin-top: auto;
  text-align: center;
}

.footer p {
  margin: 0;
  opacity: 0.8;
}

/* 深色模式 */
.dark-mode .profile-card,
.dark-mode .edit-form-card,
.dark-mode .password-form-card {
  background-color: #2c2c2c;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .profile-section h2,
.dark-mode .profile-card h3,
.dark-mode .edit-form-card h3,
.dark-mode .password-form-card h3 {
  color: #ffffff;
}

.dark-mode .info-label,
.dark-mode .form-item label {
  color: #c0c4cc;
}

.dark-mode .info-value {
  color: #ffffff;
}

.dark-mode .form-item input {
  background-color: #3a3a3a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .form-item input:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.dark-mode .edit-btn {
  background-color: #66b1ff;
}

.dark-mode .edit-btn:hover {
  background-color: #8cc3ff;
}

.dark-mode .password-btn {
  background-color: #85ce61;
}

.dark-mode .password-btn:hover {
  background-color: #a0e778;
}

.dark-mode .save-btn {
  background-color: #85ce61;
}

.dark-mode .save-btn:hover:not(:disabled) {
  background-color: #a0e778;
}

.dark-mode .cancel-btn {
  background-color: #a6a9ad;
}

.dark-mode .cancel-btn:hover {
  background-color: #c0c4cc;
}

/* 消息历史样式 */
.message-history-card {
  background-color: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.message-history-card h3 {
  font-size: 20px;
  color: #303133;
  margin-bottom: 20px;
}

.loading, .empty-message {
  padding: 40px 0;
  text-align: center;
  color: #606266;
}

.message-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.message-item {
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 20px;
  transition: all 0.3s ease;
}

.message-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.message-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.message-time {
  font-size: 12px;
  color: #909399;
}

.message-body {
  margin-bottom: 12px;
  line-height: 1.6;
  color: #606266;
}

.message-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.message-status {
  font-size: 12px;
  padding: 4px 12px;
  border-radius: 12px;
  background-color: #ecf5ff;
  color: #409eff;
}

.message-status.read {
  background-color: #f0f9eb;
  color: #67c23a;
}

.read-btn {
  padding: 6px 14px;
  background-color: #67c23a;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.read-btn:hover {
  background-color: #85ce61;
}

.message-actions {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.close-btn {
  padding: 10px 20px;
  background-color: #909399;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.close-btn:hover {
  background-color: #a6a9ad;
}

.message-btn {
  padding: 10px 20px;
  background-color: #e6a23c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.message-btn:hover {
  background-color: #ebb563;
}

/* 深色模式 - 消息历史 */
.dark-mode .message-history-card {
  background-color: #2c2c2c;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .message-history-card h3 {
  color: #ffffff;
}

.dark-mode .loading, .dark-mode .empty-message {
  color: #c0c4cc;
}

.dark-mode .message-item {
  border-color: #4a4a4a;
}

.dark-mode .message-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
}

.dark-mode .message-title {
  color: #ffffff;
}

.dark-mode .message-time {
  color: #909399;
}

.dark-mode .message-body {
  color: #c0c4cc;
}

.dark-mode .message-status {
  background-color: #3a3a3a;
  color: #66b1ff;
}

.dark-mode .message-status.read {
  background-color: #3a3a3a;
  color: #85ce61;
}

.dark-mode .read-btn {
  background-color: #85ce61;
}

.dark-mode .read-btn:hover {
  background-color: #a0e778;
}

.dark-mode .close-btn {
  background-color: #a6a9ad;
}

.dark-mode .close-btn:hover {
  background-color: #c0c4cc;
}

.dark-mode .message-btn {
  background-color: #ebb563;
}

.dark-mode .message-btn:hover {
  background-color: #f0c883;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .profile-section {
    padding: 20px 0;
  }
  
  .profile-card, .edit-form-card, .password-form-card, .message-history-card {
    padding: 20px;
  }
  
  .profile-info {
    grid-template-columns: 1fr;
    gap: 15px;
  }
  
  .form-grid {
    grid-template-columns: 1fr;
    gap: 15px;
  }
  
  .profile-actions {
    flex-direction: column;
  }
  
  .form-actions {
    flex-direction: column;
  }
  
  .message-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
  
  .message-footer {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}

@media (max-width: 480px) {
  .profile-section h2 {
    font-size: 24px;
  }
  
  .profile-card, .edit-form-card, .password-form-card {
    padding: 15px;
  }
}
</style>