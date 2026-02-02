<template>
  <div class="current-borrows-container">
    <!-- 导航栏 -->
    <Navbar />
    
    <!-- 当前借阅内容 -->
    <section class="borrow-section">
      <div class="container">
        <h2>当前借阅</h2>
        
        <!-- 加载状态 -->
        <div v-if="loading" class="loading-state">
          <div class="loading-spinner"></div>
          <p>正在加载借阅记录...</p>
        </div>
        
        <!-- 无结果提示 -->
        <div v-else-if="borrowRecords.length === 0" class="no-results">
          <p>暂无当前借阅记录</p>
        </div>
        
        <!-- 借阅记录列表 -->
        <div v-else class="borrow-list">
          <div class="borrow-item" v-for="record in borrowRecords" :key="record.id">
            <div class="borrow-item-content">
              <div class="book-info">
                <div class="book-cover-small">
                  <img 
                    :src="record.book.coverImage || 'https://via.placeholder.com/80x120?text=暂无封面'" 
                    :alt="record.book.title"
                    loading="lazy"
                    decoding="async"
                  >
                </div>
                <div class="book-details">
                  <h4 class="book-title">{{ record.book.title }}</h4>
                  <p class="book-author">{{ record.book.author }}</p>
                  <div class="borrow-dates">
                    <p>借阅日期: {{ new Date(record.borrowDate).toLocaleDateString() }}</p>
                    <p :class="{ 'overdue': record.isOverdue }">应还日期: {{ new Date(record.dueDate).toLocaleDateString() }}</p>
                  </div>
                </div>
              </div>
              <div class="borrow-actions">
                <p class="borrow-status" :class="record.status">
                  {{ record.status === 'borrowed' ? '借阅中' : record.status === 'renewed' ? '已续借' : record.status === 'overdue' ? '已逾期' : record.status === 'returning' ? '等待管理员确认' : record.status === 'unreturned' ? '未归还' : record.status }}
                </p>
                <div v-if="record.status !== 'returning' && record.status !== 'unreturned'" class="action-buttons">
                  <button class="renew-btn" @click="handleRenew(record.id)">续借</button>
                  <button class="return-btn" @click="handleReturn(record.id)">归还</button>
                </div>
                <!-- 未归还状态显示详细信息按钮 -->
                <div v-if="record.status === 'unreturned'" class="action-buttons">
                  <button class="detail-btn" @click="showUnreturnedDetail(record)">查看详情</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    
    <!-- 页脚 -->
    <footer class="footer">
      <div class="container">
        <p>&copy; 2026 大学图书馆管理系统. All rights reserved.</p>
        <p class="custom-footer">信息工程学院——计算机2341班——陈晨</p>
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
    
    <!-- 未归还详情模态框 -->
    <Modal 
      v-if="showUnreturnedModal" 
      title="未归还详情" 
      :show="showUnreturnedModal" 
      @close="showUnreturnedModal = false"
      size="small"
    >
      <div class="unreturned-details">
        <p><strong>图书标题:</strong> {{ unreturnedDetail.book?.title }}</p>
        <p><strong>作者:</strong> {{ unreturnedDetail.book?.author }}</p>
        <p><strong>未归还原因:</strong> {{ unreturnedDetail.note || '无' }}</p>
        <p><strong>标记时间:</strong> {{ unreturnedDetail.updatedAt ? new Date(unreturnedDetail.updatedAt).toLocaleString() : '未知' }}</p>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import Navbar from '../../components/Navbar.vue';
import Modal from '../../components/Modal.vue';
import { getCurrentBorrows, renewBook, returnBook } from '../../api/borrowApi';

// 借阅记录数据
const borrowRecords = ref([]);
const loading = ref(false);

// 二次确认模态框状态
const showConfirmModal = ref(false);
const confirmModal = ref({
  title: '',
  message: '',
  action: null,
  params: null
});

// 未归还详情模态框
const showUnreturnedModal = ref(false);
const unreturnedDetail = ref({});

// 获取当前借阅记录
const fetchCurrentBorrows = async () => {
  try {
    loading.value = true;
    // 清除之前的数据，确保显示加载状态
    borrowRecords.value = [];
    const response = await getCurrentBorrows();
    // 处理API响应 - 注意：响应拦截器已经提取了data部分
    // 所以response直接是 {records: [...]} 格式
    console.log('获取到的完整响应:', response);
    const records = response?.records || [];
    console.log('获取到的借阅记录:', records);
    // 过滤掉已归还的记录（双重保险）
    const filteredRecords = records.filter(record => 
      record.status !== 'returned'
    );
    console.log('过滤后的借阅记录:', filteredRecords);
    borrowRecords.value = filteredRecords;
  } catch (error) {
    console.error('获取当前借阅记录失败:', error);
    // 使用模拟数据
    borrowRecords.value = [
      {
        id: 1,
        book: { title: 'JavaScript高级程序设计', author: 'Nicholas C. Zakas', coverImage: '' },
        borrowDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        dueDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'borrowed',
        isOverdue: false
      }
    ];
  } finally {
    loading.value = false;
  }
};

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

// 监听页面可见性变化，当页面重新获得焦点时刷新数据
const handleVisibilityChange = () => {
  if (document.visibilityState === 'visible') {
    // 页面重新获得焦点时刷新数据
    fetchCurrentBorrows();
  }
};

// 组件挂载时添加监听器
onMounted(() => {
  fetchCurrentBorrows();
  // 添加页面可见性变化监听器
  document.addEventListener('visibilitychange', handleVisibilityChange);
});

// 组件卸载时移除监听器
onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange);
});

// 显示未归还详情
const showUnreturnedDetail = (record) => {
  unreturnedDetail.value = record;
  showUnreturnedModal.value = true;
};

// 续借图书
const handleRenew = async (recordId) => {
  showConfirm(
    '续借确认',
    '您确定要续借这本图书吗？续借后借阅期限将延长7天。',
    async (id) => {
      try {
        const response = await renewBook(id);
        // 显示包含剩余续借次数和新归还时间的提示
        if (response.borrowRecord) {
          const { renewCount, dueDate } = response.borrowRecord;
          // 计算剩余续借次数（假设最大续借次数为2次）
          const maxRenewTimes = 2;
          const remainingRenewTimes = maxRenewTimes - renewCount;
          const dueDateStr = new Date(dueDate).toLocaleDateString();
          alert(`续借成功！\n剩余续借次数: ${remainingRenewTimes}次\n新的归还日期: ${dueDateStr}`);
        } else {
          alert(response.message || '续借成功');
        }
        fetchCurrentBorrows();
      } catch (error) {
        console.error('续借失败:', error);
        alert(error.response?.data?.message || '续借失败，请稍后重试');
      }
    },
    recordId
  );
};

// 归还图书
const handleReturn = async (recordId) => {
  showConfirm(
    '归还确认',
    '确定要归还这本图书吗？归还申请提交后，管理员将进行确认。归还后将不能再续借。',
    async (id) => {
      try {
        const response = await returnBook(id);
        alert('归还申请已成功提交，等待管理员确认');
        // 立即刷新借阅记录列表
        await fetchCurrentBorrows();
      } catch (error) {
        console.error('归还申请提交失败:', error);
        // 显示更详细的错误信息
        let errorMessage = '归还申请提交失败，请稍后重试';
        if (error.response) {
          errorMessage = error.response.data.message || errorMessage;
        } else if (error.request) {
          errorMessage = '网络连接错误，请检查网络';
        } else {
          errorMessage = error.message;
        }
        alert(errorMessage);
      }
    },
    recordId
  );
};
</script>

<style scoped>
.current-borrows-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.borrow-section {
  padding: 30px 0;
  flex: 1;
  background-color: #f5f7fa;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.borrow-section h2 {
  font-size: 28px;
  color: #303133;
  margin-bottom: 30px;
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  color: #606266;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #409eff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 无结果提示 */
.no-results {
  text-align: center;
  padding: 60px 0;
  color: #909399;
  font-size: 16px;
}

/* 借阅记录列表 */
.borrow-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.borrow-item {
  background-color: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  transition: all 0.3s;
}

.borrow-item:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.borrow-item-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.book-info {
  display: flex;
  gap: 20px;
  align-items: flex-start;
  flex: 1;
}

.book-cover-small {
  width: 80px;
  height: 120px;
  overflow: hidden;
  border-radius: 4px;
  flex-shrink: 0;
}

.book-cover-small img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.book-details {
  flex: 1;
  min-width: 0;
}

.book-title {
  font-size: 18px;
  margin-bottom: 8px;
  color: #303133;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.book-author {
  font-size: 14px;
  color: #606266;
  margin-bottom: 12px;
}

.borrow-dates {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 14px;
  color: #909399;
}

.borrow-dates .overdue {
  color: #f56c6c;
  font-weight: 500;
}

.borrow-status {
  font-size: 14px;
  margin-top: 12px;
  font-weight: 500;
  padding: 4px 8px;
  border-radius: 12px;
  display: inline-block;
  color: #67c23a;
  background-color: #f0f9eb;
}

.borrow-status.overdue {
  color: #f56c6c;
  background-color: #fef0f0;
}

.borrow-status.returning {
  color: #e6a23c;
  background-color: #fdf6ec;
}

.borrow-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
  flex-shrink: 0;
}

.action-buttons {
  display: flex;
  gap: 10px;
  margin-top: 5px;
}

.renew-btn {
  padding: 10px 20px;
  background-color: #67c23a;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.renew-btn:hover {
  background-color: #85ce61;
}

.return-btn {
  padding: 10px 20px;
  background-color: #f56c6c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
}

.return-btn:hover {
  background-color: #f78989;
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
  margin: 5px 0;
  opacity: 0.8;
}

/* 深色模式 */
.dark-mode .borrow-section {
  background-color: #2c2c2c;
}

.dark-mode .borrow-section h2 {
  color: #ffffff;
}

.dark-mode .loading-state {
  color: #c0c4cc;
}

.dark-mode .no-results {
  color: #c0c4cc;
}

.dark-mode .borrow-item {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .book-title {
  color: #ffffff;
}

.dark-mode .book-author {
  color: #c0c4cc;
}

.dark-mode .borrow-dates {
  color: #909399;
}

.dark-mode .borrow-dates .overdue {
  color: #f56c6c;
}

.dark-mode .borrow-status {
  color: #85ce61;
  background-color: #2b3a23;
}

.dark-mode .borrow-status.overdue {
  color: #f56c6c;
  background-color: #3a2323;
}

.dark-mode .borrow-status.returning {
  color: #ebb563;
  background-color: #3a3021;
}

.dark-mode .renew-btn {
  background-color: #85ce61;
}

.dark-mode .renew-btn:hover {
  background-color: #a0e778;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .borrow-section {
    padding: 20px 0;
  }
  
  .container {
    padding: 0 15px;
  }
  
  .borrow-item-content {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .book-info {
    width: 100%;
  }
  
  .borrow-actions {
    align-self: flex-end;
  }
}
</style>