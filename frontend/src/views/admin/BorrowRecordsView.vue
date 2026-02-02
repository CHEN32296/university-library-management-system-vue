<template>
  <div class="admin-container">
    <!-- 导航栏 -->
    <AdminNavbar />
    
    <!-- 借阅记录管理内容 -->
    <section class="admin-content">
      <div class="container">
        <h2>借阅记录管理</h2>
        
        <!-- 搜索和筛选 -->
        <div class="search-filter">
          <div class="filter-form">
            <select v-model="filter.status" class="filter-select">
              <option value="">所有状态</option>
              <option value="borrowed">借阅中</option>
              <option value="returned">已归还</option>
              <option value="overdue">已逾期</option>
              <option value="renewed">已续借</option>
              <option value="returning">等待管理员确认</option>
              <option value="unreturned">未归还</option>
            </select>
            
            <input 
              type="text" 
              v-model="filter.keyword" 
              placeholder="搜索用户名或图书名"
              class="search-input"
            >
            
            <button class="search-btn" @click="fetchBorrowRecords">搜索</button>
          </div>
        </div>
        
        <!-- 借阅记录列表 -->
        <div class="records-table-container">
          <table class="records-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>用户</th>
                <th>图书</th>
                <th>借阅日期</th>
                <th>应还日期</th>
                <th>归还日期</th>
                <th>续借次数</th>
                <th>逾期费用</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in borrowRecords" :key="record.id">
                <td>{{ record.id }}</td>
                <td>{{ record.user.username }} ({{ record.user.realName }})</td>
                <td>{{ record.book.title }} ({{ record.book.isbn }})</td>
                <td>{{ new Date(record.borrowDate).toLocaleDateString() }}</td>
                <td>{{ new Date(record.dueDate).toLocaleDateString() }}</td>
                <td>{{ record.returnDate ? new Date(record.returnDate).toLocaleDateString() : '-' }}</td>
                <td>{{ record.renewCount }}</td>
                <td>{{ record.lateFee }} 元</td>
                <td>
                  <span class="status-badge" :class="record.status">
                    {{ getStatusText(record.status) }}
                  </span>
                </td>
                <td>
                  <button 
                    v-if="record.status === 'borrowed' || record.status === 'overdue' || record.status === 'renewed'"
                    class="return-btn"
                    @click="showReturnConfirm(record.id)"
                  >
                    标记已归还
                  </button>
                  <button 
                    v-if="record.status === 'borrowed' || record.status === 'overdue' || record.status === 'renewed'"
                    class="unreturned-btn"
                    @click="showUnreturnedModalForm(record.id)"
                  >
                    标记未归还
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
          
          <!-- 加载状态 -->
          <div v-if="loading" class="loading">加载中...</div>
          
          <!-- 空数据提示 -->
          <div v-else-if="borrowRecords.length === 0" class="empty">暂无借阅记录</div>
        </div>
        
        <!-- 分页 -->
        <div class="pagination" v-if="!loading && borrowRecords.length > 0">
          <button class="page-btn" :disabled="currentPage === 1" @click="changePage(currentPage - 1)">上一页</button>
          <span class="page-info">{{ currentPage }} / {{ totalPages }}</span>
          <button class="page-btn" :disabled="currentPage === totalPages" @click="changePage(currentPage + 1)">下一页</button>
        </div>
      </div>
    </section>
    
    <!-- 页脚 -->
    <Footer />
    
    <!-- 未归还模态框 -->
    <div class="modal" v-if="showUnreturnedModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>标记未归还</h3>
          <button class="close-btn" @click="showUnreturnedModal = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="confirmUnreturned">
            <div class="form-item">
              <label for="unreturnedNote">未归还原因 *</label>
              <textarea 
                id="unreturnedNote" 
                v-model="unreturnedNote" 
                rows="4" 
                placeholder="请输入未归还原因" 
                required 
                class="form-textarea"
              ></textarea>
            </div>
            <div class="form-actions">
              <button type="submit" class="submit-btn">提交</button>
              <button type="button" class="cancel-btn" @click="showUnreturnedModal = false">取消</button>
            </div>
          </form>
        </div>
      </div>
    </div>
    
    <!-- 归还确认模态框 -->
    <div class="modal" v-if="showReturnConfirmModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>确认归还</h3>
          <button class="close-btn" @click="showReturnConfirmModal = false">&times;</button>
        </div>
        <div class="modal-body">
          <p class="confirm-message">确定要标记这本图书为已归还吗？</p>
          <div class="form-actions">
            <button class="submit-btn" @click="confirmReturn">确定</button>
            <button class="cancel-btn" @click="showReturnConfirmModal = false">取消</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import AdminNavbar from '../../components/AdminNavbar.vue';
import Footer from '../../components/Footer.vue';
import { getBorrowRecords, confirmReturnBook, markAsUnreturned } from '../../api/adminApi';

// 借阅记录数据
const borrowRecords = ref([]);
const loading = ref(false);
const currentPage = ref(1);
const totalPages = ref(1);

// 筛选条件
const filter = ref({
  status: '',
  keyword: ''
});

// 模态框状态
const showUnreturnedModal = ref(false);
const showReturnConfirmModal = ref(false);
const unreturnedNote = ref('');
const currentRecordId = ref(null);

// 获取借阅记录
const fetchBorrowRecords = async () => {
  try {
    loading.value = true;
    const params = {
      page: currentPage.value,
      limit: 10
    };
    
    if (filter.value.status) {
      params.status = filter.value.status;
    }
    
    if (filter.value.keyword) {
      // 后端需要支持关键词搜索
      // params.keyword = filter.value.keyword;
    }
    
    const response = await getBorrowRecords(params);
    borrowRecords.value = response.records || [];
    totalPages.value = response.pages || 1;
  } catch (error) {
    console.error('获取借阅记录失败:', error);
    // 使用模拟数据
    borrowRecords.value = [
      {
        id: '1',
        user: { username: 'student1', realName: '张三' },
        book: { title: 'JavaScript高级程序设计', isbn: '9787115546081' },
        borrowDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        dueDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
        returnDate: null,
        renewCount: 0,
        lateFee: 0,
        status: 'borrowed'
      }
    ];
  } finally {
    loading.value = false;
  }
};

// 获取状态文本
const getStatusText = (status) => {
  const statusMap = {
    borrowed: '借阅中',
    returned: '已归还',
    overdue: '已逾期',
    renewed: '已续借',
    returning: '等待管理员确认',
    unreturned: '未归还'
  };
  return statusMap[status] || status;
};

// 显示未归还模态框
const showUnreturnedModalForm = (recordId) => {
  currentRecordId.value = recordId;
  unreturnedNote.value = '';
  showUnreturnedModal.value = true;
};

// 显示归还确认模态框
const showReturnConfirm = (recordId) => {
  currentRecordId.value = recordId;
  showReturnConfirmModal.value = true;
};

// 确认归还
const confirmReturn = async () => {
  try {
    await confirmReturnBook(currentRecordId.value);
    if (window.showModal) {
      window.showModal('成功', '图书已标记为已归还');
    } else {
      alert('图书已标记为已归还');
    }
    
    // 立即更新本地数据，确保状态立即反映
    const updatedRecordIndex = borrowRecords.value.findIndex(record => record.id === currentRecordId.value);
    if (updatedRecordIndex !== -1) {
      // 从本地数组中移除已归还的记录
      borrowRecords.value.splice(updatedRecordIndex, 1);
    }
    
    showReturnConfirmModal.value = false;
    // 触发全局事件，通知其他页面刷新数据
    window.dispatchEvent(new CustomEvent('booksUpdated'));
  } catch (error) {
    console.error('标记已归还失败:', error);
    const errorMsg = error.response?.data?.message || '标记已归还失败，请稍后重试';
    if (window.showModal) {
      window.showModal('错误', errorMsg);
    } else {
      alert(errorMsg);
    }
  }
};

// 标记未归还
const confirmUnreturned = async () => {
  if (!unreturnedNote.value.trim()) {
    if (window.showModal) {
      window.showModal('提示', '请输入未归还原因');
    } else {
      alert('请输入未归还原因');
    }
    return;
  }
  
  try {
    // 调用后端API来标记未归还
    await markAsUnreturned(currentRecordId.value, { note: unreturnedNote.value });
    if (window.showModal) {
      window.showModal('成功', '图书已标记为未归还');
    } else {
      alert('图书已标记为未归还');
    }
    showUnreturnedModal.value = false;
    unreturnedNote.value = '';
    fetchBorrowRecords();
    // 触发全局事件，通知其他页面刷新数据
    window.dispatchEvent(new CustomEvent('booksUpdated'));
  } catch (error) {
    console.error('标记未归还失败:', error);
    const errorMsg = error.response?.data?.message || '标记未归还失败，请稍后重试';
    if (window.showModal) {
      window.showModal('错误', errorMsg);
    } else {
      alert(errorMsg);
    }
  }
};

// 切换页码
const changePage = (page) => {
  currentPage.value = page;
  fetchBorrowRecords();
};

onMounted(() => {
  fetchBorrowRecords();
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
}

/* 搜索筛选 */
.search-filter {
  background-color: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

.filter-form {
  display: flex;
  gap: 15px;
  align-items: center;
  flex-wrap: wrap;
}

.filter-select, .search-input {
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 14px;
  min-width: 150px;
}

.search-input {
  flex: 1;
  min-width: 200px;
}

.search-btn {
  padding: 10px 20px;
  background-color: #409eff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.search-btn:hover {
  background-color: #66b1ff;
}

/* 借阅记录列表 */
.records-table-container {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  overflow-x: auto;
  margin-bottom: 20px;
}

.records-table {
  width: 100%;
  border-collapse: collapse;
}

.records-table th, .records-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid #ebeef5;
}

.records-table th {
  background-color: #f5f7fa;
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}

.records-table td {
  color: #606266;
  font-size: 14px;
}

/* 状态标签 */
.status-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  display: inline-block;
}

.status-badge.borrowed {
  background-color: #ecf5ff;
  color: #409eff;
}

.status-badge.returned {
  background-color: #f0f9eb;
  color: #67c23a;
}

.status-badge.overdue {
  background-color: #fef0f0;
  color: #f56c6c;
}

.status-badge.renewed {
  background-color: #f9f0ff;
  color: #909399;
}

.status-badge.returning {
  background-color: #fff3cd;
  color: #e6a23c;
}

.status-badge.unreturned {
  background-color: #fef0f0;
  color: #f56c6c;
  font-weight: bold;
}

/* 操作按钮 */
.return-btn {
  padding: 6px 12px;
  background-color: #67c23a;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.3s;
  margin-right: 8px;
  min-width: 80px;
  text-align: center;
}

.return-btn:hover {
  background-color: #85ce61;
}

.unreturned-btn {
  padding: 6px 12px;
  background-color: #f56c6c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.3s;
  min-width: 80px;
  text-align: center;
}

.unreturned-btn:hover {
  background-color: #f78989;
}

/* 分页 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
  margin-top: 20px;
}

.page-btn {
  padding: 8px 16px;
  background-color: #67c23a;
  border: 1px solid #67c23a;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  color: white;
  transition: all 0.3s;
}

.page-btn:hover:not(:disabled) {
  background-color: #85ce61;
  border-color: #85ce61;
  color: white;
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 未归还模态框样式 */
.modal {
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
  padding: 20px;
}

.modal-content {
  background-color: white;
  border-radius: 8px;
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #ebeef5;
}

.modal-header h3 {
  font-size: 20px;
  color: #303133;
  margin: 0;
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

.modal-body {
  padding: 20px;
}

.form-item {
  margin-bottom: 20px;
}

.form-item label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #303133;
}

.form-textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 14px;
  color: #606266;
  resize: vertical;
  min-height: 100px;
}

.form-textarea:focus {
  outline: none;
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
}

.submit-btn, .cancel-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s;
}

.submit-btn {
  background-color: #67c23a;
  color: white;
}

.submit-btn:hover:not(:disabled) {
  background-color: #85ce61;
}

.cancel-btn {
  background-color: #f5f7fa;
  color: #606266;
  border: 1px solid #dcdfe6;
}

.cancel-btn:hover {
  background-color: #ecf5ff;
  border-color: #c6e2ff;
  color: #409eff;
}

/* 深色模式下的模态框样式 */
.dark-mode .modal-content {
  background-color: #3a3a3a;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
}

.dark-mode .modal-header {
  border-bottom-color: #4a4a4a;
}

.dark-mode .modal-header h3 {
  color: #ffffff;
}

.dark-mode .form-item label {
  color: #c0c4cc;
}

.dark-mode .form-textarea {
  background-color: #4a4a4a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .form-textarea:focus {
  border-color: #66b1ff;
  box-shadow: 0 0 0 2px rgba(102, 177, 255, 0.2);
}

.dark-mode .submit-btn {
  background-color: #85ce61;
}

.dark-mode .submit-btn:hover:not(:disabled) {
  background-color: #a0e778;
}

.dark-mode .cancel-btn {
  background-color: #4a4a4a;
  color: #c0c4cc;
  border-color: #5a5a5a;
}

.dark-mode .cancel-btn:hover {
  background-color: #5a5a5a;
  border-color: #66b1ff;
  color: #66b1ff;
}

/* 加载状态 */
.loading, .empty {
  text-align: center;
  padding: 50px;
  color: #909399;
  font-size: 16px;
}

.dark-mode .status-badge.unreturned {
  background-color: #3a1e1e;
  color: #f56c6c;
  font-weight: bold;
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

.dark-mode .records-table-container {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .records-table th {
  background-color: #4a4a4a;
  color: #ffffff;
}

.dark-mode .records-table td {
  color: #c0c4cc;
  border-bottom-color: #4a4a4a;
}

.dark-mode .status-badge.borrowed {
  background-color: #1e3a5f;
  color: #66b1ff;
}

.dark-mode .status-badge.returned {
  background-color: #1e3a23;
  color: #85ce61;
}

.dark-mode .status-badge.overdue {
  background-color: #3a1e1e;
  color: #f56c6c;
}

.dark-mode .status-badge.renewed {
  background-color: #2e1e3a;
  color: #c0c4cc;
}

.dark-mode .status-badge.returning {
  background-color: #3a321e;
  color: #e6a23c;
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
  
  .records-table {
    font-size: 12px;
  }
  
  .records-table th, .records-table td {
    padding: 8px;
  }
}
</style>