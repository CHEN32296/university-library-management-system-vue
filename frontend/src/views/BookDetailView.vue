<template>
  <div class="book-detail-container">
    <!-- 导航栏 -->
    <Navbar />
    
    <!-- 图书详情区域 -->
    <section class="book-detail-section">
      <div class="container">
        <div v-if="loading" class="loading">加载中...</div>
        <div v-else-if="error" class="error">{{ error }}</div>
        <div v-else class="book-detail-content">
          <!-- 图书基本信息 -->
          <div class="book-basic-info">
            <div class="book-cover-large">
              <ResponsiveImage
                :src="book.coverImage || '/book-covers/book1.jpg'"
                :alt="book.title"
                width="250"
                height="350"
                rounded
                loading="lazy"
                decoding="async"
              />
            </div>
            <div class="book-info-detail">
              <h2 class="book-title-large">{{ book.title }}</h2>
              <p class="book-author-large">{{ book.author }}</p>
              <div class="book-meta-large">
                <div class="meta-item">
                  <span class="meta-label">ISBN:</span>
                  <span class="meta-value">{{ book.isbn }}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">出版社:</span>
                  <span class="meta-value">{{ book.publisher || '未知出版社' }}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">出版年份:</span>
                  <span class="meta-value">{{ book.publishYear || '未知年份' }}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">分类:</span>
                  <span class="meta-value">{{ book.category?.name || '未分类' }}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">语言:</span>
                  <span class="meta-value">{{ book.language || '中文' }}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">页数:</span>
                  <span class="meta-value">{{ book.pages || '未知' }}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">定价:</span>
                  <span class="meta-value">{{ book.price ? `￥${book.price}` : '未知' }}</span>
                </div>
              </div>
              <div class="book-status-large">
                <div class="status-item">
                  <span class="status-label">总馆藏:</span>
                  <span class="status-value">{{ book.totalCopies }} 本</span>
                </div>
                <div class="status-item">
                  <span class="status-label">可借数量:</span>
                  <span class="status-value available" :class="{ 'available': book.availableCopies > 0 }">
                    {{ book.availableCopies }} 本
                  </span>
                </div>
              </div>
              <div class="book-actions">
                <button 
                  class="borrow-btn" 
                  :disabled="book.availableCopies <= 0 || !isLoggedIn"
                  @click="handleBorrow"
                >
                  {{ book.availableCopies > 0 ? '立即借阅' : '已借完' }}
                </button>
                <button 
                  class="reserve-btn" 
                  :disabled="!isLoggedIn"
                  @click="showReserveModal"
                >
                  预约图书
                </button>
              </div>
            </div>
          </div>
          
          <!-- 图书简介 -->
          <div class="book-description">
            <h3>内容简介</h3>
            <p>{{ book.description || '暂无简介' }}</p>
          </div>
          
          <!-- 借阅规则 -->
          <div class="borrow-rules">
            <h3>借阅规则</h3>
            <ul>
              <li>借阅期限: 30天</li>
              <li>续借次数: 限1次</li>
              <li>逾期费用: 0.5元/天</li>
              <li>借阅上限: 5本</li>
            </ul>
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
    
    <!-- 预约时间选择模态框 -->
    <Modal 
      v-if="showReserveModalValue" 
      title="预约图书" 
      :show="showReserveModalValue" 
      @close="showReserveModalValue = false"
      @cancel="showReserveModalValue = false"
      @confirm="handleReserve"
      size="small"
    >
      <div class="reserve-form">
        <p>请选择预约时间（可预约未来一周内的时间）:</p>
        <input 
          type="date" 
          v-model="reserveDate" 
          :min="minReserveDate" 
          :max="maxReserveDate" 
          class="reserve-date-input"
          required
        />
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Navbar from '../components/Navbar.vue';
import Modal from '../components/Modal.vue';
import ResponsiveImage from '../components/ResponsiveImage.vue';
import { getBookDetail } from '../api/bookApi';
import { borrowBook, reserveBook } from '../api/borrowApi';

const route = useRoute();
const router = useRouter();

// 图书数据
const book = ref({});
const loading = ref(true);
const error = ref('');

// 从会话存储获取用户信息
const isLoggedIn = computed(() => {
  return !!sessionStorage.getItem('token');
});

// 二次确认模态框状态
const showConfirmModal = ref(false);
const confirmModal = ref({
  title: '',
  message: '',
  action: null,
  params: null
});

// 预约模态框状态
const showReserveModalValue = ref(false);
const reserveDate = ref('');

// 计算可预约的日期范围（今天起一周内）
const today = new Date();
const oneWeekLater = new Date();
oneWeekLater.setDate(today.getDate() + 7);

const minReserveDate = computed(() => {
  return today.toISOString().split('T')[0];
});

const maxReserveDate = computed(() => {
  return oneWeekLater.toISOString().split('T')[0];
});

// 获取图书详情
const fetchBookDetail = async () => {
  try {
    loading.value = true;
    error.value = '';
    
    const bookId = route.params.id;
    const response = await getBookDetail(bookId);
    
    // 处理不同格式的API响应
    book.value = response.book || response || {};
  } catch (err) {
    console.error('获取图书详情失败:', err);
    error.value = '获取图书详情失败，请稍后重试';
    // 使用模拟数据
    book.value = {
      id: route.params.id,
      title: 'JavaScript高级程序设计',
      author: 'Nicholas C. Zakas',
      isbn: '9787115546081',
      publisher: '人民邮电出版社',
      publishYear: 2020,
      coverImage: '',
      description: '本书是JavaScript领域的经典著作，全面介绍了JavaScript语言核心、DOM、BOM、事件、Canvas、Web Workers、TypeScript等内容，是学习JavaScript的权威指南。',
      totalCopies: 5,
      availableCopies: 3,
      category: { id: '1', name: '计算机科学' },
      language: '中文',
      pages: 934,
      price: 139.00
    };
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

// 显示预约模态框
const showReserveModal = () => {
  // 默认选择今天
  reserveDate.value = minReserveDate.value;
  showReserveModalValue.value = true;
};

// 借阅图书
const handleBorrow = async () => {
  if (!isLoggedIn.value) {
    alert('请先登录');
    router.push('/login');
    return;
  }
  
  showConfirm(
    '借阅确认',
    `您确定要借阅《${book.value.title}》吗？\n\n借阅期限: 30天\n逾期费用: 0.5元/天`,
    async () => {
      try {
        const response = await borrowBook(book.value.id);
        alert(response.message || '借阅成功');
        // 更新图书可借数量
        book.value.availableCopies -= 1;
      } catch (error) {
        console.error('借阅失败:', error);
        alert(error.response?.data?.message || error.message || '借阅失败，请稍后重试');
      }
    }
  );
};

// 预约图书
const handleReserve = async () => {
  if (!isLoggedIn.value) {
    alert('请先登录');
    router.push('/login');
    return;
  }
  
  if (!reserveDate.value) {
    alert('请选择预约时间');
    return;
  }
  
  // 二次确认
  showConfirm(
    '预约确认',
    `您确定要预约《${book.value.title}》吗？\n\n预约时间: ${new Date(reserveDate.value).toLocaleDateString()}`,
    async () => {
      try {
        const response = await reserveBook(book.value.id, { reserveDate: reserveDate.value });
        
        // 根据可借数量显示不同的消息
        if (book.value.availableCopies === 0) {
          // 显示系统消息通知弹窗
          if (window.showModal) {
            window.showModal('预约成功', '一旦此书有余量我们会第一时间提醒您');
          } else {
            alert('预约成功，一旦此书有余量我们会第一时间提醒您');
          }
        } else {
          // 显示普通成功消息
          if (window.showModal) {
            window.showModal('预约成功', '图书预约成功');
          } else {
            alert('图书预约成功');
          }
        }
        
        showReserveModalValue.value = false;
      } catch (error) {
        console.error('预约失败:', error);
        const errorMsg = error.response?.data?.message || error.message || '预约失败，请稍后重试';
        if (window.showModal) {
          window.showModal('预约失败', errorMsg);
        } else {
          alert(errorMsg);
        }
      }
    }
  );
};

// 初始化
onMounted(() => {
  fetchBookDetail();
});
</script>

<style scoped>
.book-detail-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 图书详情区域 */
.book-detail-section {
  padding: 30px 0;
  flex: 1;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.loading,
.error {
  text-align: center;
  padding: 50px;
  font-size: 18px;
}

.error {
  color: #f56c6c;
}

/* 基本信息 */
.book-basic-info {
  display: flex;
  gap: 40px;
  margin-bottom: 40px;
  background-color: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.book-cover-large {
  width: 250px;
  height: 350px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f7fa;
  border-radius: 4px;
  flex-shrink: 0;
}

.book-cover-large img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.book-info-detail {
  flex: 1;
}

.book-title-large {
  font-size: 28px;
  margin-bottom: 10px;
  color: #303133;
}

.book-author-large {
  font-size: 18px;
  color: #606266;
  margin-bottom: 20px;
}

.book-meta-large {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 15px;
  margin-bottom: 20px;
}

.meta-item {
  display: flex;
  gap: 8px;
}

.meta-label {
  font-weight: 500;
  color: #606266;
  font-size: 14px;
  min-width: 60px;
}

.meta-value {
  color: #303133;
  font-size: 14px;
}

.book-status-large {
  display: flex;
  gap: 30px;
  margin-bottom: 30px;
}

.status-item {
  display: flex;
  gap: 8px;
  align-items: center;
}

.status-label {
  font-weight: 500;
  color: #606266;
  font-size: 16px;
}

.status-value {
  font-size: 18px;
  font-weight: 600;
}

.status-value.available {
  color: #67c23a;
}

.status-value:not(.available) {
  color: #f56c6c;
}

/* 操作按钮 */
.book-actions {
  display: flex;
  gap: 15px;
}

.borrow-btn,
.reserve-btn {
  padding: 15px 30px;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.borrow-btn {
  background-color: #409eff;
  color: white;
}

.borrow-btn:hover:not(:disabled) {
  background-color: #66b1ff;
}

.borrow-btn:disabled {
  background-color: #c6e2ff;
  cursor: not-allowed;
}

.reserve-btn {
  background-color: #67c23a;
  color: white;
}

.reserve-btn:hover:not(:disabled) {
  background-color: #85ce61;
}

.reserve-btn:disabled {
  background-color: #c0e6b2;
  cursor: not-allowed;
}

/* 图书简介 */
.book-description {
  background-color: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.book-description h3 {
  font-size: 20px;
  margin-bottom: 15px;
  color: #303133;
}

.book-description p {
  line-height: 1.8;
  color: #606266;
}

/* 借阅规则 */
.borrow-rules {
  background-color: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.borrow-rules h3 {
  font-size: 20px;
  margin-bottom: 15px;
  color: #303133;
}

.borrow-rules ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.borrow-rules li {
  padding: 8px 0;
  color: #606266;
  position: relative;
  padding-left: 20px;
}

.borrow-rules li::before {
  content: '•';
  color: #409eff;
  position: absolute;
  left: 0;
  font-weight: bold;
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
.dark-mode .book-basic-info,
.dark-mode .book-description,
.dark-mode .borrow-rules {
  background-color: #2c2c2c;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .book-title-large {
  color: #ffffff;
}

.dark-mode .book-author-large {
  color: #c0c4cc;
}

.dark-mode .meta-label,
.dark-mode .status-label {
  color: #c0c4cc;
}

.dark-mode .meta-value {
  color: #ffffff;
}

.dark-mode .status-value {
  color: #ffffff;
}

.dark-mode .book-description h3,
.dark-mode .borrow-rules h3 {
  color: #ffffff;
}

.dark-mode .book-description p,
.dark-mode .borrow-rules li {
  color: #c0c4cc;
}

.dark-mode .borrow-btn {
  background-color: #66b1ff;
}

.dark-mode .borrow-btn:hover:not(:disabled) {
  background-color: #8cc3ff;
}

.dark-mode .reserve-btn {
  background-color: #85ce61;
}

.dark-mode .reserve-btn:hover:not(:disabled) {
  background-color: #a0e778;
}

/* 响应式设计 */
@media (max-width: 992px) {
  .book-basic-info {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  
  .book-cover-large {
    width: 200px;
    height: 280px;
  }
  
  .book-meta-large {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  
  .meta-item {
    justify-content: center;
  }
  
  .book-status-large {
    justify-content: center;
  }
  
  .book-actions {
    justify-content: center;
  }
}

@media (max-width: 768px) {
  .book-detail-section {
    padding: 20px 0;
  }
  
  .container {
    padding: 0 10px;
  }
  
  .book-basic-info,
  .book-description,
  .borrow-rules {
    padding: 20px;
  }
  
  .book-title-large {
    font-size: 24px;
  }
  
  .book-author-large {
    font-size: 16px;
  }
  
  .book-status-large {
    gap: 20px;
    flex-direction: column;
    align-items: center;
  }
  
  .book-actions {
    flex-direction: column;
  }
  
  .borrow-btn,
  .reserve-btn {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .book-cover-large {
    width: 150px;
    height: 210px;
  }
  
  .book-title-large {
    font-size: 20px;
  }
  
  .book-basic-info,
  .book-description,
  .borrow-rules {
    padding: 15px;
  }
}
</style>