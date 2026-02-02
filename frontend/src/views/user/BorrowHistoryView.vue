<template>
  <div class="borrow-history-container">
    <!-- 导航栏 -->
    <Navbar />
    
    <!-- 借阅历史内容 -->
    <section class="borrow-section">
      <div class="container">
        <h2>借阅历史</h2>
        
        <!-- 加载状态 -->
        <div v-if="loading" class="loading-state">
          <div class="loading-spinner"></div>
          <p>正在加载借阅记录...</p>
        </div>
        
        <!-- 无结果提示 -->
        <div v-else-if="borrowRecords.length === 0" class="no-results">
          <p>暂无借阅历史记录</p>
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
                    <p>应还日期: {{ new Date(record.dueDate).toLocaleDateString() }}</p>
                    <p>归还日期: {{ record.returnDate ? new Date(record.returnDate).toLocaleDateString() : '未归还' }}</p>
                  </div>
                  <p class="borrow-status" :class="record.status">
                    {{ record.status === 'returned' ? '已归还' : record.status === 'borrowed' ? '借阅中' : record.status === 'overdue' ? '已逾期' : record.status === 'renewed' ? '已续借' : record.status === 'returning' ? '等待管理员确认' : record.status }}
                  </p>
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
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import Navbar from '../../components/Navbar.vue';
import { getBorrowHistory } from '../../api/borrowApi';

// 借阅记录数据
const borrowRecords = ref([]);
const loading = ref(false);

// 获取借阅历史记录
const fetchBorrowHistory = async () => {
  try {
    loading.value = true;
    const response = await getBorrowHistory();
    console.log('获取到的借阅历史响应:', response);
    // 后端返回格式是 {items: [...], pagination: {...}}
    borrowRecords.value = response?.items || [];
    console.log('获取到的借阅历史记录:', borrowRecords.value);
  } catch (error) {
    console.error('获取借阅历史记录失败:', error);
    // 使用模拟数据
    borrowRecords.value = [
      {
        id: 1,
        book: { title: 'JavaScript高级程序设计', author: 'Nicholas C. Zakas', coverImage: '' },
        borrowDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
        dueDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        returnDate: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'returned'
      }
    ];
  } finally {
    loading.value = false;
  }
};

// 初始化
onMounted(() => {
  fetchBorrowHistory();
});
</script>

<style scoped>
.borrow-history-container {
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

.borrow-status {
  font-size: 14px;
  margin-top: 12px;
  font-weight: 500;
  padding: 4px 8px;
  border-radius: 12px;
  display: inline-block;
}

.borrow-status.returned {
  background-color: #ecf5ff;
  color: #409eff;
}

.borrow-status.overdue {
  background-color: #fef0f0;
  color: #f56c6c;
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

.dark-mode .borrow-status.returned {
  background-color: #232a3a;
  color: #66b1ff;
}

.dark-mode .borrow-status.overdue {
  background-color: #3a2323;
  color: #f56c6c;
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
}
</style>