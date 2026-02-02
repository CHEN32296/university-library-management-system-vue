<template>
  <div class="admin-container">
    <!-- 导航栏 -->
    <AdminNavbar />
    
    <!-- 用户管理内容 -->
    <section class="admin-content">
      <div class="container">
        <h2>用户管理</h2>
        
        <!-- 搜索和筛选 -->
        <div class="search-filter">
          <div class="filter-form">
            <select v-model="filter.role" class="filter-select">
              <option value="all">所有角色</option>
              <option value="student">学生</option>
              <option value="teacher">教职工</option>
              <option value="admin">管理员</option>
            </select>
            
            <select v-model="filter.status" class="filter-select">
              <option value="all">所有状态</option>
              <option value="active">活跃</option>
              <option value="inactive">禁用</option>
            </select>
            
            <input 
              type="text" 
              v-model="filter.keyword" 
              placeholder="搜索用户名或真实姓名"
              class="search-input"
            >
            
            <button class="search-btn" @click="fetchUsers">搜索</button>
            
            <button class="add-btn" @click="showAddDialog = true">添加用户</button>
            
            <button class="message-btn" @click="showMessageDialog = true">群发消息</button>
          </div>
        </div>
        
        <!-- 用户列表 -->
        <div class="users-table-container">
          <table class="users-table">
            <thead>
              <tr>
                <th style="width: 90px;">ID</th>
                <th style="width: 130px;">用户名</th>
                <th style="width: 100px;">真实姓名</th>
                <th style="width: 100px;">角色</th>
                <th style="width: 140px;">学号/教职工号</th>
                <th>邮箱</th>
                <th style="width: 130px;">手机号</th>
                <th style="width: 180px;">注册时间</th>
                <th style="width: 90px;">状态</th>
                <th style="width: 180px;">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in users" :key="user.id" class="table-row">
                <td class="id-cell">{{ user.id.substring(0, 8) }}...</td>
                <td>{{ user.username }}</td>
                <td>{{ user.realName }}</td>
                <td>
                  <span class="role-badge" :class="user.role">
                    {{ user.role === 'student' ? '学生' : user.role === 'teacher' ? '教职工' : '管理员' }}
                  </span>
                </td>
                <td>{{ getStudentOrTeacherId(user) }}</td>
                <td>{{ user.email || '-' }}</td>
                <td>{{ user.phone || '-' }}</td>
                <td>{{ new Date(user.createdAt).toLocaleString() }}</td>
                <td>
                  <span class="status-badge" :class="user.status">
                    {{ user.status === 'active' ? '活跃' : '禁用' }}
                  </span>
                </td>
                <td class="action-buttons">
                  <button 
                    class="action-btn edit-btn" 
                    @click="openEditDialog(user)"
                  >
                    编辑
                  </button>
                  <button 
                    class="action-btn status-btn" 
                    :class="user.status === 'active' ? 'disable-btn' : 'enable-btn'"
                    @click="showStatusConfirmModal(user.id, user.status, user.username)"
                  >
                    {{ user.status === 'active' ? '禁用' : '启用' }}
                  </button>
                  <button 
                    class="action-btn reset-btn" 
                    @click="showResetPasswordConfirmModal(user.id, user.username)"
                  >
                    重置密码
                  </button>
                  <button 
                    class="action-btn delete-btn" 
                    @click="showDeleteUserConfirmModal(user.id, user.username, user.role)"
                  >
                    删除
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
          
          <!-- 加载状态 -->
          <div v-if="loading" class="loading">加载中...</div>
          
          <!-- 空数据提示 -->
        <div v-else-if="users.length === 0" class="empty">暂无用户数据</div>
      </div>
      
      <!-- 编辑用户弹窗 -->
      <div v-if="showEditDialog" class="dialog-overlay">
        <div class="dialog-content">
          <div class="dialog-header">
            <h3>编辑用户信息</h3>
            <button class="close-btn" @click="closeEditDialog">×</button>
          </div>
          <div class="dialog-body">
            <form class="edit-user-form">
              <div class="form-grid">
                <div class="form-item">
                  <label for="edit-username">用户名</label>
                  <input type="text" id="edit-username" v-model="editForm.username" disabled>
                </div>
                <div class="form-item">
                  <label for="edit-realName">真实姓名</label>
                  <input type="text" id="edit-realName" v-model="editForm.realName" required>
                </div>
                <div class="form-item">
                  <label for="edit-email">邮箱</label>
                  <input type="email" id="edit-email" v-model="editForm.email">
                </div>
                <div class="form-item">
                  <label for="edit-phone">手机号</label>
                  <input type="tel" id="edit-phone" v-model="editForm.phone">
                </div>
                <div class="form-item">
                  <label for="edit-role">角色</label>
                  <select id="edit-role" v-model="editForm.role">
                    <option value="student">学生</option>
                    <option value="teacher">教职工</option>
                    <option value="admin">管理员</option>
                  </select>
                </div>
                <div class="form-item">
                  <label for="edit-status">状态</label>
                  <select id="edit-status" v-model="editForm.status">
                    <option value="active">活跃</option>
                    <option value="inactive">禁用</option>
                  </select>
                </div>
              </div>
            </form>
          </div>
          <div class="dialog-footer">
            <button class="cancel-btn" @click="closeEditDialog">取消</button>
            <button class="save-btn" @click="saveUser" :disabled="saving">保存</button>
          </div>
        </div>
      </div>
      
      <!-- 添加用户弹窗 -->
      <div v-if="showAddDialog" class="dialog-overlay">
        <div class="dialog-content">
          <div class="dialog-header">
            <h3>添加用户</h3>
            <button class="close-btn" @click="closeAddDialog">×</button>
          </div>
          <div class="dialog-body">
            <form class="edit-user-form">
              <div class="form-grid">
                <div class="form-item">
                  <label for="add-username">用户名 *</label>
                  <input type="text" id="add-username" v-model="addForm.username" required>
                </div>
                <div class="form-item">
                  <label for="add-password">密码 *</label>
                  <input type="password" id="add-password" v-model="addForm.password" required>
                </div>
                <div class="form-item">
                  <label for="add-realName">真实姓名 *</label>
                  <input type="text" id="add-realName" v-model="addForm.realName" required>
                </div>
                <div class="form-item">
                  <label for="add-email">邮箱</label>
                  <input type="email" id="add-email" v-model="addForm.email">
                </div>
                <div class="form-item">
                  <label for="add-phone">手机号</label>
                  <input type="tel" id="add-phone" v-model="addForm.phone">
                </div>
                <div class="form-item">
                  <label for="add-role">角色 *</label>
                  <select id="add-role" v-model="addForm.role" required>
                    <option value="student">学生</option>
                    <option value="teacher">教职工</option>
                    <option value="admin">管理员</option>
                  </select>
                </div>
                <div class="form-item" v-if="addForm.role === 'student'">
                  <label for="add-studentId">学号</label>
                  <input type="text" id="add-studentId" v-model="addForm.studentId">
                </div>
                <div class="form-item" v-if="addForm.role === 'teacher'">
                  <label for="add-teacherId">教职工号</label>
                  <input type="text" id="add-teacherId" v-model="addForm.teacherId">
                </div>
                <div class="form-item">
                  <label for="add-status">状态</label>
                  <select id="add-status" v-model="addForm.status">
                    <option value="active">活跃</option>
                    <option value="inactive">禁用</option>
                  </select>
                </div>
              </div>
            </form>
          </div>
          <div class="dialog-footer">
            <button class="cancel-btn" @click="closeAddDialog">取消</button>
            <button class="save-btn" @click="handleAddUser" :disabled="adding">添加用户</button>
          </div>
        </div>
      </div>
        
        <!-- 分页 -->
        <div class="pagination" v-if="!loading && users.length > 0">
          <button class="page-btn" :disabled="currentPage === 1" @click="changePage(currentPage - 1)">上一页</button>
          <span class="page-info">{{ currentPage }} / {{ totalPages }}</span>
          <button class="page-btn" :disabled="currentPage === totalPages" @click="changePage(currentPage + 1)">下一页</button>
        </div>
      </div>
    </section>
    
    <!-- 页脚 -->
    <Footer />
    
    <!-- 群发消息模态框 -->
    <div class="dialog-overlay" v-if="showMessageDialog">
      <div class="dialog-content">
        <div class="dialog-header">
          <h3>群发消息</h3>
          <button class="close-btn" @click="closeMessageDialog">×</button>
        </div>
        <div class="dialog-body">
          <form class="message-form">
            <div class="form-item">
              <label for="message-title">消息标题 *</label>
              <input 
                type="text" 
                id="message-title" 
                v-model="messageForm.title" 
                required 
                placeholder="请输入消息标题"
              >
            </div>
            <div class="form-item">
              <label for="message-content">消息内容 *</label>
              <textarea 
                id="message-content" 
                v-model="messageForm.content" 
                rows="5" 
                required 
                placeholder="请输入消息内容"
              ></textarea>
            </div>
            <div class="form-item">
              <label for="message-audience">发送对象</label>
              <select id="message-audience" v-model="messageForm.audience">
                <option value="all">所有用户</option>
                <option value="student">仅学生</option>
                <option value="teacher">仅教职工</option>
              </select>
            </div>
          </form>
        </div>
        <div class="dialog-footer">
          <button class="cancel-btn" @click="closeMessageDialog">取消</button>
          <button class="save-btn" @click="sendMessage" :disabled="sendingMessage">发送</button>
        </div>
      </div>
    </div>
    
    <!-- 确认模态框 -->
    <div class="dialog-overlay" v-if="showConfirmModal">
      <div class="dialog-content">
        <div class="dialog-header">
          <h3>{{ confirmModalConfig.title }}</h3>
          <button class="close-btn" @click="closeConfirmModal">×</button>
        </div>
        <div class="dialog-body">
          <p>{{ confirmModalConfig.message }}</p>
        </div>
        <div class="dialog-footer">
          <button class="cancel-btn" @click="closeConfirmModal">取消</button>
          <button class="save-btn" @click="confirmAction" :disabled="confirmLoading">确认</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import AdminNavbar from '../../components/AdminNavbar.vue';
import Footer from '../../components/Footer.vue';
import { getUsers, updateUserStatus, resetUserPassword, deleteUser, addUser, updateUser, sendMassMessage } from '../../api/adminApi';

// 用户列表数据
const users = ref([]);
const loading = ref(false);
const currentPage = ref(1);
const totalPages = ref(1);

// 筛选条件
const filter = ref({
  role: 'all',
  status: 'all',
  keyword: ''
});

// 编辑用户弹窗状态
const showEditDialog = ref(false);
const showAddDialog = ref(false);
const saving = ref(false);
const adding = ref(false);

// 编辑用户表单
const editForm = ref({
  id: '',
  username: '',
  realName: '',
  email: '',
  phone: '',
  role: 'student',
  status: 'active'
});

// 添加用户表单
const addForm = ref({
  username: '',
  password: '',
  realName: '',
  email: '',
  phone: '',
  role: 'student',
  studentId: '',
  teacherId: '',
  status: 'active'
});

// 当前编辑的用户ID
const editingUserId = ref('');

// 群发消息模态框状态
const showMessageDialog = ref(false);
const sendingMessage = ref(false);
const messageForm = ref({
  title: '',
  content: '',
  audience: 'all'
});

// 确认模态框状态
const showConfirmModal = ref(false);
const confirmLoading = ref(false);
const confirmModalConfig = ref({
  title: '',
  message: '',
  action: '',
  params: {}
});

// 获取用户列表
const fetchUsers = async () => {
  try {
    loading.value = true;
    const params = {
      page: currentPage.value,
      limit: 10
    };
    
    if (filter.value.role !== 'all') {
      params.role = filter.value.role;
    }
    
    if (filter.value.status !== 'all') {
      params.status = filter.value.status;
    }
    
    // 如果有搜索关键词，传递给后端
    if (filter.value.keyword) {
      params.keyword = filter.value.keyword;
    }
    
    const response = await getUsers(params);
    users.value = response.users || [];
    totalPages.value = response.pages || 1;
  } catch (error) {
    console.error('获取用户列表失败:', error);
    // 使用模拟数据
    users.value = [
      {
        id: '1',
        username: 'student1',
        realName: '张三',
        role: 'student',
        email: 'zhangsan@example.com',
        phone: '13800138000',
        createdAt: new Date().toISOString(),
        status: 'active'
      },
      {
        id: '2',
        username: 'teacher1',
        realName: '李四',
        role: 'teacher',
        email: 'lisi@example.com',
        phone: '13900139000',
        createdAt: new Date().toISOString(),
        status: 'active'
      }
    ];
  } finally {
    loading.value = false;
  }
};

// 打开编辑用户弹窗
const openEditDialog = (user) => {
  editForm.value = {
    ...user
  };
  editingUserId.value = user.id;
  showEditDialog.value = true;
};

// 关闭编辑用户弹窗
const closeEditDialog = () => {
  showEditDialog.value = false;
  editingUserId.value = '';
};

// 关闭添加用户弹窗
const closeAddDialog = () => {
  showAddDialog.value = false;
  // 重置添加表单
  addForm.value = {
    username: '',
    password: '',
    realName: '',
    email: '',
    phone: '',
    role: 'student',
    studentId: '',
    teacherId: '',
    status: 'active'
  };
};

// 添加用户
const handleAddUser = async () => {
  try {
    // 验证必填字段
    if (!addForm.value.username || !addForm.value.password || !addForm.value.realName || !addForm.value.role) {
      alert('用户名、密码、真实姓名和角色为必填字段');
      return;
    }
    
    adding.value = true;
    // 调用API添加用户
    await addUser(addForm.value);
    
    closeAddDialog();
    
    // 重新从服务器获取最新的用户列表
    await fetchUsers();
    
    alert('用户添加成功');
  } catch (error) {
    console.error('添加用户失败:', error);
    alert('添加用户失败，请稍后重试');
  } finally {
    adding.value = false;
  }
};

// 显示删除用户确认模态框
const showDeleteUserConfirmModal = (userId, username, role) => {
  confirmModalConfig.value = {
    title: '确认删除用户',
    message: `确定要删除用户 ${username} 吗？`,
    action: 'delete',
    params: { userId, username, role }
  };
  showConfirmModal.value = true;
};

// 显示重置密码确认模态框
const showResetPasswordConfirmModal = (userId, username) => {
  confirmModalConfig.value = {
    title: '确认重置密码',
    message: `确定要将用户 ${username} 的密码重置为 123456 吗？`,
    action: 'resetPassword',
    params: { userId, username }
  };
  showConfirmModal.value = true;
};

// 显示状态切换确认模态框
const showStatusConfirmModal = (userId, currentStatus, username) => {
  const action = currentStatus === 'active' ? '禁用' : '启用';
  confirmModalConfig.value = {
    title: `确认${action}用户`,
    message: `确定要${action}用户 ${username} 吗？`,
    action: 'toggleStatus',
    params: { userId, currentStatus, username }
  };
  showConfirmModal.value = true;
};

// 关闭确认模态框
const closeConfirmModal = () => {
  showConfirmModal.value = false;
  confirmModalConfig.value = {
    title: '',
    message: '',
    action: '',
    params: {}
  };
};

// 确认操作
const confirmAction = async () => {
  try {
    confirmLoading.value = true;
    const { action, params } = confirmModalConfig.value;
    
    switch (action) {
      case 'delete':
        await handleDeleteUser(params);
        break;
      case 'resetPassword':
        await handleResetPassword(params);
        break;
      case 'toggleStatus':
        await handleToggleStatus(params);
        break;
    }
    
    closeConfirmModal();
  } catch (error) {
    console.error('操作失败:', error);
    alert(`操作失败: ${error.message || '未知错误'}`);
  } finally {
    confirmLoading.value = false;
  }
};

// 处理删除用户
const handleDeleteUser = async ({ userId, username, role }) => {
  if (role === 'admin') {
    const adminUsers = users.value.filter(u => u.role === 'admin');
    if (adminUsers.length <= 1) {
      alert('不能删除最后一个管理员');
      return;
    }
  }
  
  const result = await deleteUser(userId);
  // 从本地列表中移除用户
  users.value = users.value.filter(user => user.id !== userId);
  alert('用户删除成功');
};

// 处理重置密码
const handleResetPassword = async ({ userId, username }) => {
  await resetUserPassword(userId);
  alert('用户密码已成功重置为 123456');
};

// 处理切换状态
const handleToggleStatus = async ({ userId, currentStatus, username }) => {
  const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
  await updateUserStatus(userId, newStatus);
  // 更新本地用户状态
  const user = users.value.find(u => u.id === userId);
  if (user) {
    user.status = newStatus;
  }
  alert(`用户已${newStatus === 'active' ? '启用' : '禁用'}`);
};

// 保存用户信息
const saveUser = async () => {
  try {
    saving.value = true;
    // 调用API更新用户信息
    await updateUser(editForm.value.id, editForm.value);
    
    // 更新本地用户数据
    const index = users.value.findIndex(u => u.id === editForm.value.id);
    if (index !== -1) {
      users.value[index] = { ...editForm.value };
    }
    
    closeEditDialog();
    alert('用户信息更新成功');
  } catch (error) {
    console.error('更新用户信息失败:', error);
    alert('更新用户信息失败，请稍后重试');
  } finally {
    saving.value = false;
  }
};

// 获取学生ID或教师ID
const getStudentOrTeacherId = (user) => {
  if (user.role === 'student') {
    return user.studentId || '-';
  } else if (user.role === 'teacher') {
    return user.teacherId || '-';
  }
  return '-';
};

// 切换页码
const changePage = (page) => {
  currentPage.value = page;
  fetchUsers();
};

// 关闭消息对话框
const closeMessageDialog = () => {
  showMessageDialog.value = false;
  messageForm.value = {
    title: '',
    content: '',
    audience: 'all'
  };
};

// 发送消息
const sendMessage = async () => {
  if (!messageForm.value.title.trim() || !messageForm.value.content.trim()) {
    alert('请填写消息标题和内容');
    return;
  }
  
  try {
    sendingMessage.value = true;
    console.log('发送消息数据:', messageForm.value);
    // 调用后端API发送消息
    const response = await sendMassMessage(messageForm.value);
    console.log('发送消息响应:', response);
    alert(response.message || '消息发送成功');
    closeMessageDialog();
  } catch (error) {
    console.error('发送消息失败:', error);
    console.error('错误详情:', {
      message: error.message,
      response: error.response,
      config: error.config
    });
    alert(error.response?.data?.message || '发送消息失败，请稍后重试');
  } finally {
    sendingMessage.value = false;
  }
};

onMounted(() => {
  fetchUsers();
});
</script>

<style scoped>
.admin-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.admin-content {
  flex: 1;
  padding: 20px;
  background-color: #f5f7fa;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.admin-content h2 {
  font-size: 28px;
  color: #303133;
  margin-bottom: 30px;
  font-weight: 600;
  padding-bottom: 15px;
  border-bottom: 2px solid #67c23a;
  display: flex;
  align-items: center;
  gap: 10px;
}

.admin-content h2::before {
  content: '';
  width: 8px;
  height: 28px;
  background-color: #67c23a;
  border-radius: 4px;
}

/* 搜索筛选 */
.search-filter {
  background-color: white;
  padding: 25px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  margin-bottom: 25px;
  transition: box-shadow 0.3s;
}

.search-filter:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.filter-form {
  display: flex;
  gap: 18px;
  align-items: center;
  flex-wrap: wrap;
}

.filter-select, .search-input {
  padding: 12px 15px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  font-size: 14px;
  min-width: 160px;
  transition: all 0.3s;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.filter-select:focus, .search-input:focus {
  outline: none;
  border-color: #67c23a;
  box-shadow: 0 0 0 3px rgba(103, 194, 58, 0.1);
  transform: translateY(-1px);
}

.search-input {
  flex: 1;
  min-width: 220px;
}

.search-btn {
  padding: 12px 24px;
  background-color: #67c23a;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(103, 194, 58, 0.3);
  white-space: nowrap;
}

.search-btn:hover {
  background-color: #85ce61;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(103, 194, 58, 0.4);
}

.search-btn:active {
  transform: translateY(0);
}

/* 添加用户按钮 */
.add-btn {
  padding: 12px 24px;
  background-color: #409eff;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.3);
  white-space: nowrap;
}

.add-btn:hover {
  background-color: #66b1ff;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.4);
}

.add-btn:active {
  transform: translateY(0);
}

/* 消息按钮 */
.message-btn {
  padding: 12px 24px;
  background-color: #e6a23c;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(230, 162, 60, 0.3);
  white-space: nowrap;
}

.message-btn:hover {
  background-color: #ebb563;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(230, 162, 60, 0.4);
}

.message-btn:active {
  transform: translateY(0);
}

/* 用户列表 */
.users-table-container {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  overflow-x: auto;
  margin-bottom: 25px;
  transition: box-shadow 0.3s;
}

.users-table-container:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.users-table {
  width: 100%;
  border-collapse: collapse;
}

.users-table th, .users-table td {
  padding: 15px;
  text-align: left;
  border-bottom: 1px solid #ebeef5;
  transition: all 0.3s;
}

.users-table th {
  background-color: #fafafa;
  font-weight: 600;
  color: #303133;
  font-size: 14px;
  position: sticky;
  top: 0;
  z-index: 10;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.users-table td {
  color: #606266;
  font-size: 14px;
  vertical-align: middle;
}

/* 表格行悬停效果 */
.table-row {
  transition: all 0.3s;
  cursor: pointer;
}

.table-row:hover {
  background-color: #f0f9eb;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 角色标签 */
.role-badge {
  padding: 6px 14px;
  border-radius: 15px;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.3s;
  border: 1px solid transparent;
  white-space: nowrap;
  display: inline-block;
  min-width: 50px;
  text-align: center;
  line-height: 1.4;
}

.role-badge.student {
  background-color: #e8f5e8;
  color: #67c23a;
  border-color: #c3e6cb;
}

.role-badge.teacher {
  background-color: #e3f2fd;
  color: #409eff;
  border-color: #bbdefb;
}

.role-badge.admin {
  background-color: #fce4ec;
  color: #f56c6c;
  border-color: #f8bbd0;
}

/* 状态标签 */
.status-badge {
  padding: 6px 14px;
  border-radius: 15px;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.3s;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  min-width: 50px;
  justify-content: center;
  line-height: 1.4;
}

.status-badge::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.5; }
  100% { opacity: 1; }
}

.status-badge.active {
  background-color: #f0f9eb;
  color: #67c23a;
  border-color: #c3e6cb;
}

.status-badge.active::before {
  background-color: #67c23a;
}

.status-badge.inactive {
  background-color: #fef0f0;
  color: #f56c6c;
  border-color: #f8d7da;
}

.status-badge.inactive::before {
  background-color: #f56c6c;
  animation: none;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.edit-btn, .status-btn, .reset-btn {
  padding: 7px 14px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.3s;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  white-space: nowrap;
}

.edit-btn {
  background-color: #ecf5ff;
  color: #409eff;
  border: 1px solid #90caf9;
}

.edit-btn:hover {
  background-color: #409eff;
  color: white;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(64, 158, 255, 0.3);
}

.status-btn {
  border: 1px solid transparent;
}

.disable-btn {
  background-color: #fef0f0;
  color: #f56c6c;
  border-color: #fbc4c4;
}

.disable-btn:hover {
  background-color: #f56c6c;
  color: white;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(245, 108, 108, 0.3);
}

.enable-btn {
  background-color: #ecf5ff;
  color: #409eff;
  border-color: #90caf9;
}

.enable-btn:hover {
  background-color: #409eff;
  color: white;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(64, 158, 255, 0.3);
}

.reset-btn {
  background-color: #f5f7fa;
  color: #606266;
  border: 1px solid #dcdfe6;
}

.reset-btn:hover {
  background-color: #e4e7ed;
  color: #303133;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

/* 删除按钮 */
.delete-btn {
  background-color: #fef0f0;
  color: #f56c6c;
  border: 1px solid #fbc4c4;
}

.delete-btn:hover {
  background-color: #f56c6c;
  color: white;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(245, 108, 108, 0.3);
}

/* 分页 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
  margin-top: 30px;
  padding: 20px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.page-btn {
  padding: 10px 20px;
  background-color: #67c23a;
  border: 1px solid #67c23a;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  color: white;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(103, 194, 58, 0.3);
  min-width: 80px;
}

.page-btn:hover:not(:disabled) {
  background-color: #85ce61;
  border-color: #85ce61;
  color: white;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(103, 194, 58, 0.4);
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.page-info {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
  min-width: 80px;
  text-align: center;
}

/* 加载状态 */
.loading, .empty {
  text-align: center;
  padding: 60px 20px;
  color: #909399;
  font-size: 16px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  margin: 25px 0;
}

.loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.loading::before {
  content: '';
  width: 20px;
  height: 20px;
  border: 2px solid #67c23a;
  border-top: 2px solid transparent;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 深色模式 */
.dark-mode .admin-content {
  background-color: #2c2c2c;
}

.dark-mode .admin-content h2 {
  color: #ffffff;
}

.dark-mode .search-filter {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .filter-select, .dark-mode .search-input {
  background-color: #4a4a4a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .filter-select::placeholder, .dark-mode .search-input::placeholder {
  color: #909399;
}

.dark-mode .users-table-container {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .users-table th {
  background-color: #4a4a4a;
  color: #ffffff;
}

.dark-mode .users-table td {
  color: #c0c4cc;
  border-bottom-color: #4a4a4a;
}

.dark-mode .status-badge.active {
  background-color: #2b3a23;
  color: #85ce61;
}

.dark-mode .status-badge.inactive {
  background-color: #3a2323;
  color: #f56c6c;
}

.dark-mode .page-btn {
  background-color: #67c23a;
  border-color: #67c23a;
  color: white;
}

.dark-mode .page-btn:hover:not(:disabled) {
  background-color: #85ce61;
  border-color: #85ce61;
  color: white;
}

.dark-mode .reset-btn {
  background-color: #4a4a4a;
  color: #c0c4cc;
  border-color: #5a5a5a;
}

.dark-mode .reset-btn:hover {
  background-color: #5a5a5a;
}

/* 编辑用户弹窗样式 */
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.dialog-content {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
  width: 90%;
  max-width: 600px;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #e0e0e0;
}

.dialog-header h3 {
  margin: 0;
  font-size: 20px;
  color: #303133;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #909399;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.3s;
}

.close-btn:hover {
  background-color: #f5f7fa;
  color: #606266;
}

.dialog-body {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
}

.edit-user-form {
  width: 100%;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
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

.form-item input,
.form-item select {
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 14px;
  outline: none;
}

.form-item input:focus,
.form-item select:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.form-item input:disabled {
  background-color: #f5f7fa;
  color: #909399;
  cursor: not-allowed;
}

.dialog-footer {
  padding: 20px;
  border-top: 1px solid #e0e0e0;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.cancel-btn,
.save-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s;
}

.cancel-btn {
  background-color: #f5f7fa;
  color: #606266;
  border: 1px solid #dcdfe6;
}

.cancel-btn:hover {
  background-color: #e4e7ed;
}

.save-btn {
  background-color: #409eff;
  color: white;
}

.save-btn:hover:not(:disabled) {
  background-color: #66b1ff;
}

.save-btn:disabled {
  background-color: #c6e2ff;
  cursor: not-allowed;
}

/* 深色模式下的弹窗样式 */
.dark-mode .dialog-content {
  background-color: #3a3a3a;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
}

.dark-mode .dialog-header {
  border-bottom-color: #4a4a4a;
}

.dark-mode .dialog-header h3 {
  color: #ffffff;
}

.dark-mode .close-btn {
  color: #c0c4cc;
}

.dark-mode .close-btn:hover {
  background-color: #4a4a4a;
  color: #ffffff;
}

.dark-mode .form-item label {
  color: #c0c4cc;
}

.dark-mode .form-item input,
.dark-mode .form-item select {
  background-color: #4a4a4a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .form-item input:focus,
.dark-mode .form-item select:focus {
  border-color: #66b1ff;
  box-shadow: 0 0 0 2px rgba(102, 177, 255, 0.2);
}

.dark-mode .form-item input:disabled {
  background-color: #5a5a5a;
  color: #909399;
}

.dark-mode .dialog-footer {
  border-top-color: #4a4a4a;
}

.dark-mode .cancel-btn {
  background-color: #4a4a4a;
  color: #c0c4cc;
  border-color: #5a5a5a;
}

.dark-mode .cancel-btn:hover {
  background-color: #5a5a5a;
}

.dark-mode .save-btn {
  background-color: #66b1ff;
}

.dark-mode .save-btn:hover:not(:disabled) {
  background-color: #8cc3ff;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .container {
    max-width: 100%;
  }
}

@media (max-width: 768px) {
  .admin-content {
    padding: 15px;
  }
  
  .filter-form {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-select, .search-input {
    min-width: auto;
  }
  
  .users-table {
    font-size: 12px;
  }
  
  .users-table th, .users-table td {
    padding: 8px;
  }
  
  .dialog-content {
    width: 95%;
    margin: 20px;
  }
  
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>