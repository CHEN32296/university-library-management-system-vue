<template>
  <div class="books-container">
    <!-- 导航栏 -->
    <Navbar />
    
    <!-- 搜索区域 -->
    <section class="search-section">
      <div class="container">
        <div class="search-box">
          <input 
            type="text" 
            v-model="searchForm.keyword" 
            placeholder="输入书名、作者或ISBN进行搜索" 
            @keyup.enter="handleSearch"
          >
          <button @click="handleSearch">搜索</button>
        </div>
        
        <!-- 筛选条件 -->
        <div class="filter-section">
          <div class="filter-grid">
            <div class="filter-item">
              <label>分类</label>
              <select v-model="searchForm.category">
                <option value="">全部</option>
                <option 
                  v-for="category in categories" 
                  :key="category.id" 
                  :value="category.id"
                >
                  {{ category.name }}
                </option>
              </select>
            </div>
            <div class="filter-item">
              <label>出版社</label>
              <input 
                type="text" 
                v-model="searchForm.publisher" 
                placeholder="输入出版社名称"
              >
            </div>
            <div class="filter-item">
              <label>年份</label>
              <select v-model="searchForm.year">
                <option value="">全部</option>
                <option 
                  v-for="year in availableYears" 
                  :key="year" 
                  :value="year"
                >
                  {{ year }}
                </option>
              </select>
            </div>
            <div class="filter-item">
              <label>排序</label>
              <select v-model="searchForm.sortBy">
                <option value="newest">最新出版</option>
                <option value="oldest">最早出版</option>
                <option value="popular">最受欢迎</option>
                <option value="available">可借优先</option>
              </select>
            </div>
            <div class="filter-item">
              <label>可借状态</label>
              <select v-model="searchForm.availability">
                <option value="">全部</option>
                <option value="available">仅可借</option>
                <option value="borrowed">已借出</option>
              </select>
            </div>
          </div>
          <div class="filter-actions">
            <button class="reset-btn" @click="resetFilters">重置筛选</button>
          </div>
        </div>
      </div>
    </section>
    
    <!-- 结果区域 -->
    <section class="results-section">
      <div class="container">
        <div class="results-header">
          <h3>搜索结果</h3>
          <div class="result-count">共找到 {{ totalBooks }} 本图书</div>
        </div>
        
        <!-- 加载状态 -->
        <div v-if="loading" class="loading-state">
          <div class="loading-spinner"></div>
          <p>正在加载图书数据...</p>
        </div>
        
        <!-- 无结果提示 -->
        <div v-else-if="books.length === 0" class="no-results">
          <p>没有找到匹配的图书，请尝试调整搜索条件</p>
        </div>
        
        <!-- 图书列表 -->
        <div v-else class="books-table-container">
          <table class="books-table">
            <thead>
              <tr>
                <th>封面</th>
                <th>书名</th>
                <th>作者</th>
                <th>出版社</th>
                <th>出版年份</th>
                <th>总馆藏</th>
                <th>可借数量</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="book in books" :key="book.id">
                <td>
                  <div class="book-cover-small">
                    <ResponsiveImage
                      :src="book.coverImage || '/book-covers/book1.jpg'"
                      :alt="book.title"
                      width="60"
                      height="80"
                      rounded
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                </td>
                <td class="book-title">{{ book.title }}</td>
                <td>{{ book.author }}</td>
                <td>{{ book.publisher || '未知出版社' }}</td>
                <td>{{ book.publishYear || '未知年份' }}</td>
                <td>{{ book.totalCopies }}</td>
                <td>
                  <span class="availability" :class="{ 'available': book.availableCopies > 0 }">
                    {{ book.availableCopies }}
                  </span>
                </td>
                <td>
                  <button class="borrow-btn" @click="borrowBook(book.id)" :disabled="book.availableCopies <= 0">借阅</button>
                  <button class="reserve-btn" @click="reserveBook(book.id)" :disabled="book.availableCopies <= 0">预约</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        
        <!-- 分页 -->
        <div class="pagination">
          <button 
            class="page-btn" 
            :disabled="currentPage === 1"
            @click="changePage(currentPage - 1)"
          >
            上一页
          </button>
          <span class="page-info">
            第 {{ currentPage }} / {{ pages }} 页
          </span>
          <button 
            class="page-btn" 
            :disabled="currentPage === pages"
            @click="changePage(currentPage + 1)"
          >
            下一页
          </button>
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
      title="预约图书" 
      :show="showReserveModalValue" 
      @close="showReserveModalValue = false"
      @cancel="showReserveModalValue = false"
      @confirm="handleReserveConfirm"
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
import { ref, reactive, onMounted, computed, onUnmounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import Navbar from '../components/Navbar.vue';
import Modal from '../components/Modal.vue';
import ResponsiveImage from '../components/ResponsiveImage.vue';
import { searchBooks, getBookCategories } from '../api/bookApi';
import { borrowBook as borrowBookApi, reserveBook as reserveBookApi } from '../api/borrowApi';

// 搜索防抖定时器
let searchDebounceTimer = null;

const router = useRouter();
const route = useRoute();

// 搜索表单
const searchForm = reactive({
  keyword: '',
  category: '',
  publisher: '',
  year: '',
  sortBy: 'newest',
  availability: ''
});

// 图书分类
const categories = ref([]);

// 可用年份（模拟数据）
const availableYears = ref([
  2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016
]);

// 图书数据
const books = ref([]);
const totalBooks = ref(0);
const currentPage = ref(1);
const pageSize = ref(12);
const loading = ref(false);

// 计算总页数
const pages = computed(() => {
  return Math.ceil(totalBooks.value / pageSize.value);
});

// 二次确认模态框状态
const showConfirmModal = ref(false);
const confirmModal = ref({
  title: '',
  message: '',
  action: null,
  params: null
});

// 预约时间选择模态框状态
const showReserveModalValue = ref(false);
const reserveDate = ref('');
const reserveBookId = ref(null);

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

// 从URL参数中获取搜索条件
const initSearchParams = () => {
  const keyword = route.query.keyword || '';
  if (keyword) {
    searchForm.keyword = keyword;
    handleSearch();
  }
};

// 获取图书分类
const fetchCategories = async () => {
  try {
    const response = await getBookCategories();
    // 适配后端返回的实际数据格式：{success:true, data:[]}
    const responseData = response.data || response;
    // 检查数据是否是数组，如果是直接使用，否则尝试从categories属性获取
    categories.value = Array.isArray(responseData) ? responseData : (responseData.categories || []);
    console.log('📚 获取到的图书分类:', categories.value);
  } catch (error) {
    console.error('获取图书分类失败:', error);
    // 使用模拟数据
    categories.value = [
      { id: '1', name: '计算机科学' },
      { id: '2', name: '文学' },
      { id: '3', name: '历史' },
      { id: '4', name: '经济' },
      { id: '5', name: '教育' }
    ];
  }
};

// 执行搜索的实际函数
const performSearch = async () => {
  try {
    loading.value = true;
    currentPage.value = 1;
    
    // 构建搜索参数
    const params = {
      keyword: searchForm.keyword,
      category: searchForm.category,
      publisher: searchForm.publisher,
      year: searchForm.year,
      sortBy: searchForm.sortBy,
      availability: searchForm.availability,
      page: currentPage.value,
      limit: pageSize.value
    };
    
    // 调用搜索API
    const response = await searchBooks(params);
    
    // 更新图书列表
    // 直接使用响应数据，响应拦截器已处理数据提取
    // API返回格式：{ success: true, data: { items: [...], pagination: {...} } }
    const apiData = response.data || response;
    books.value = apiData.items || apiData.books || [];
    totalBooks.value = apiData.pagination?.total || apiData.total || (books.value.length);
    
    // 确保数据结构正确
    if (!Array.isArray(books.value)) {
      books.value = [];
      totalBooks.value = 0;
    }
  } catch (error) {
    console.error('搜索图书失败:', error);
    // 保留原有数据，不使用模拟数据
    books.value = [];
    totalBooks.value = 0;
  } finally {
    loading.value = false;
  }
};

// 带防抖的搜索处理函数
const handleSearch = () => {
  // 清除之前的定时器
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
  }
  
  // 设置新的定时器，延迟500ms执行搜索
  searchDebounceTimer = setTimeout(performSearch, 500);
};

// 重置筛选条件
const resetFilters = () => {
  searchForm.keyword = '';
  searchForm.category = '';
  searchForm.publisher = '';
  searchForm.year = '';
  searchForm.sortBy = 'newest';
  searchForm.availability = '';
  handleSearch();
};

// 切换页码
const changePage = (page) => {
  if (page < 1 || page > pages.value) return;
  currentPage.value = page;
  performSearch(); // 直接调用，不需要防抖
};

// 借阅图书
const borrowBook = (bookId) => {
  const book = books.value.find(b => b.id === bookId);
  if (book) {
    showConfirm(
      '借阅确认',
      `您确定要借阅《${book.title}》吗？\n\n借阅期限: 7天\n逾期费用: 0.5元/天\n\n可借数量: ${book.availableCopies}本`,
      async (id) => {
        try {
          const response = await borrowBookApi(id);
          alert('借阅成功！');
          // 立即更新本地可借数量
          const updatedBook = books.value.find(b => b.id === id);
          if (updatedBook && updatedBook.availableCopies > 0) {
            updatedBook.availableCopies -= 1;
          }
          // 重新加载图书列表，确保数据一致性
          setTimeout(() => {
            handleSearch();
          }, 500);
        } catch (error) {
          console.error('借阅失败:', error);
          alert(`借阅失败: ${error.response?.data?.message || error.message}`);
        }
      },
      bookId
    );
  }
};

// 预约图书
const reserveBook = (bookId) => {
  const book = books.value.find(b => b.id === bookId);
  if (book) {
    // 检查可借数量是否大于0
    if (book.availableCopies > 0) {
      // 可借数量大于0，显示时间选择模态框
      reserveBookId.value = bookId;
      // 默认选择今天
      reserveDate.value = minReserveDate.value;
      showReserveModalValue.value = true;
    } else {
      // 可借数量等于0，直接预约
      showConfirm(
        '预约确认',
        `您确定要预约《${book.title}》吗？\n\n当前可借数量: ${book.availableCopies}本\n\n温馨提示：该图书目前已全部借出，一有书就会提醒您！`,
        async (id) => {
          try {
            const response = await reserveBookApi(id);
            alert('预约成功！');
            // 重新加载图书列表，确保数据一致性
            handleSearch();
          } catch (error) {
            console.error('预约失败:', error);
            alert(`预约失败: ${error.response?.data?.message || error.message}`);
          }
        },
        bookId
      );
    }
  }
};

// 处理预约确认（选择时间后）
const handleReserveConfirm = async () => {
  if (!reserveBookId.value) {
    return;
  }
  
  if (!reserveDate.value) {
    alert('请选择预约时间');
    return;
  }
  
  const book = books.value.find(b => b.id === reserveBookId.value);
  if (book) {
    showConfirm(
      '预约确认',
      `您确定要预约《${book.title}》吗？\n\n预约时间: ${new Date(reserveDate.value).toLocaleDateString()}\n当前可借数量: ${book.availableCopies}本`,
      async (id) => {
        try {
          const response = await reserveBookApi(id, { reserveDate: reserveDate.value });
          alert('预约成功！');
          showReserveModalValue.value = false;
          // 重新加载图书列表，确保数据一致性
          handleSearch();
        } catch (error) {
          console.error('预约失败:', error);
          alert(`预约失败: ${error.response?.data?.message || error.message}`);
        }
      },
      reserveBookId.value
    );
  }
};

// 监听搜索表单变化，自动触发搜索
watch(
  () => ({ ...searchForm }),
  () => {
    handleSearch();
  },
  { deep: true }
);

// 初始化
onMounted(async () => {
  // 标记是否已执行搜索
  let hasSearched = false;
  
  // 从URL参数获取搜索条件
  const keyword = route.query.keyword || '';
  if (keyword) {
    searchForm.keyword = keyword;
    hasSearched = true;
    handleSearch();
  }
  
  // 获取图书分类
  await fetchCategories();
  
  // 如果URL参数中没有搜索条件，才自动加载图书列表
  if (!hasSearched) {
    handleSearch();
  }
});

// 组件卸载时清除定时器
onUnmounted(() => {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
  }
});
</script>

<style scoped>
.books-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 搜索区域 */
.search-section {
  padding: 30px 0;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
}

.search-box {
  display: flex;
  max-width: 1200px;
  margin: 0 auto 20px;
  gap: 10px;
  padding: 0 20px;
}

.search-box input {
  flex: 1;
  padding: 15px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 16px;
  outline: none;
}

.search-box button {
  padding: 15px 30px;
  background-color: #409eff;
  border: none;
  border-radius: 4px;
  color: white;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.search-box button:hover {
  background-color: #66b1ff;
}

/* 筛选区域 */
.filter-section {
  background-color: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  margin: 0 20px;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 20px;
}

.filter-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-item label {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.filter-item input,
.filter-item select {
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 14px;
  outline: none;
}

.filter-item input:focus,
.filter-item select:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.filter-actions {
  display: flex;
  justify-content: flex-end;
}

.reset-btn {
  padding: 10px 20px;
  background-color: #f56c6c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.reset-btn:hover {
  background-color: #f78989;
}

/* 结果区域 */
.results-section {
  padding: 30px 0;
  flex: 1;
}

.results-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.results-header h3 {
  font-size: 24px;
  color: #303133;
  margin: 0;
}

.result-count {
  color: #909399;
  font-size: 14px;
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
}

/* 图书列表 */
.books-table-container {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  overflow-x: auto;
  margin-bottom: 20px;
}

.books-table {
  width: 100%;
  border-collapse: collapse;
}

.books-table th, .books-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid #ebeef5;
}

.books-table th {
  background-color: #f5f7fa;
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}

.books-table td {
  color: #606266;
  font-size: 14px;
}

/* 图书封面 */
.book-cover-small {
  width: 60px;
  height: 80px;
  overflow: hidden;
  border-radius: 4px;
}

.book-cover-small img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 表格中的书名 */
.books-table .book-title {
  font-weight: 500;
  color: #303133;
  cursor: pointer;
  transition: color 0.3s;
}

.books-table .book-title:hover {
  color: #409eff;
}

/* 可用性标签 */
.availability {
  padding: 2px 8px;
  border-radius: 10px;
  background-color: #f56c6c;
  color: white;
  font-size: 12px;
}

.availability.available {
  background-color: #67c23a;
}

/* 操作按钮 */
.borrow-btn,
.reserve-btn {
  padding: 6px 12px;
  border: 1px solid transparent;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.3s;
  margin-right: 5px;
}

.borrow-btn {
  background-color: #ecf5ff;
  color: #409eff;
  border-color: #90caf9;
}

.borrow-btn:hover:not(:disabled) {
  background-color: #90caf9;
  color: white;
}

.borrow-btn:disabled {
  background-color: #f5f7fa;
  color: #c0c4cc;
  border-color: #e4e7ed;
  cursor: not-allowed;
}

.reserve-btn {
  background-color: #f0f9eb;
  color: #67c23a;
  border-color: #b3e19d;
}

.reserve-btn:hover {
  background-color: #b3e19d;
  color: white;
}

/* 分页 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 20px;
  margin-top: 40px;
}

.page-btn {
  padding: 8px 16px;
  background-color: #67c23a;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.page-btn:hover:not(:disabled) {
  background-color: #85ce61;
}

.page-btn:disabled {
  background-color: #c0e6b2;
  cursor: not-allowed;
}

.page-info {
  color: #606266;
  font-size: 14px;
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
.dark-mode .search-section {
  background-color: #1a1a1a;
  border-bottom-color: #3a3a3a;
}

.dark-mode .search-box input {
  background-color: #3a3a3a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .search-box button {
  background-color: #66b1ff;
}

.dark-mode .search-box button:hover {
  background-color: #8cc3ff;
}

.dark-mode .filter-section {
  background-color: #2c2c2c;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .filter-item label {
  color: #c0c4cc;
}

.dark-mode .filter-item input,
.dark-mode .filter-item select {
  background-color: #3a3a3a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .filter-item input:focus,
.dark-mode .filter-item select:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.dark-mode .reset-btn {
  background-color: #f78989;
}

.dark-mode .reset-btn:hover {
  background-color: #f9a0a0;
}

.dark-mode .results-header h3 {
  color: #ffffff;
}

.dark-mode .result-count {
  color: #c0c4cc;
}

.dark-mode .books-table-container {
  background-color: #2c2c2c;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .books-table th {
  background-color: #4a4a4a;
  color: #ffffff;
  border-bottom-color: #4a4a4a;
}

.dark-mode .books-table td {
  color: #c0c4cc;
  border-bottom-color: #4a4a4a;
}

.dark-mode .books-table .book-title {
  color: #ffffff;
}

.dark-mode .books-table .book-title:hover {
  color: #66b1ff;
}

.dark-mode .detail-btn {
  background-color: #3a3a3a;
  color: #66b1ff;
  border-color: #3a3a3a;
}

.dark-mode .detail-btn:hover {
  background-color: #66b1ff;
  color: white;
  border-color: #66b1ff;
}

.dark-mode .page-btn {
  background-color: #66b1ff;
}

.dark-mode .page-btn:hover:not(:disabled) {
  background-color: #8cc3ff;
}

.dark-mode .loading-state {
  color: #c0c4cc;
}

.dark-mode .loading-spinner {
  border-color: #5a5a5a;
  border-top-color: #66b1ff;
}

.dark-mode .no-results {
  color: #c0c4cc;
}

.dark-mode .page-info {
  color: #c0c4cc;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .container {
    max-width: 100%;
  }
  
  .search-box {
    padding: 0 20px;
  }
}

@media (max-width: 992px) {
  .filter-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
  }
  
  .search-box input {
    padding: 12px 16px;
    font-size: 14px;
  }
  
  .search-box button {
    padding: 12px 24px;
    font-size: 14px;
  }
}

@media (max-width: 768px) {
  .search-section {
    padding: 20px 0;
  }
  
  .search-box {
    flex-direction: column;
    padding: 0 16px;
    gap: 12px;
  }
  
  .filter-section {
    margin: 0 16px;
    padding: 16px;
  }
  
  .filter-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .filter-item label {
    font-size: 13px;
  }
  
  .filter-item input,
  .filter-item select {
    padding: 10px 12px;
    font-size: 14px;
  }
  
  .reset-btn {
    padding: 8px 16px;
    font-size: 13px;
  }
  
  .results-section {
    padding: 20px 0;
  }
  
  .results-header {
    padding: 0 16px;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .results-header h3 {
    font-size: 20px;
  }
  
  .result-count {
    font-size: 13px;
  }
  
  .books-table-container {
    margin: 0 16px;
  }
  
  .books-table {
    font-size: 13px;
  }
  
  .books-table th,
  .books-table td {
    padding: 10px 8px;
  }
  
  .books-table th {
    font-size: 12px;
  }
  
  .book-cover-small {
    width: 40px;
    height: 60px;
  }
  
  .borrow-btn,
  .reserve-btn {
    padding: 5px 10px;
    font-size: 11px;
    margin-right: 4px;
  }
  
  .availability {
    padding: 2px 6px;
    font-size: 11px;
  }
  
  .pagination {
    padding: 0 16px;
    gap: 12px;
    margin-top: 30px;
  }
  
  .page-btn {
    padding: 6px 12px;
    font-size: 13px;
  }
  
  .page-info {
    font-size: 12px;
  }
}

@media (max-width: 480px) {
  .search-section {
    padding: 16px 0;
  }
  
  .search-box input {
    padding: 10px 14px;
    font-size: 14px;
  }
  
  .search-box button {
    padding: 10px 20px;
    font-size: 14px;
  }
  
  .filter-section {
    margin: 0 12px;
    padding: 12px;
  }
  
  .filter-item input,
  .filter-item select {
    padding: 8px 10px;
    font-size: 13px;
  }
  
  .results-header {
    padding: 0 12px;
  }
  
  .results-header h3 {
    font-size: 18px;
  }
  
  .books-table-container {
    margin: 0 12px;
  }
  
  .books-table {
    font-size: 12px;
  }
  
  .books-table th,
  .books-table td {
    padding: 8px 6px;
  }
  
  .book-cover-small {
    width: 35px;
    height: 50px;
  }
  
  .borrow-btn,
  .reserve-btn {
    padding: 4px 8px;
    font-size: 10px;
    margin-right: 3px;
  }
  
  .availability {
    padding: 1px 4px;
    font-size: 10px;
  }
  
  .pagination {
    padding: 0 12px;
    gap: 8px;
  }
  
  .page-btn {
    padding: 4px 8px;
    font-size: 12px;
  }
  
  .page-info {
    font-size: 11px;
  }
  
  .footer p {
    font-size: 12px;
  }
  
  .footer .custom-footer {
    font-size: 11px;
  }
}

/* 预约时间选择模态框样式 */
.reserve-form {
  margin: 20px 0;
}

.reserve-form p {
  margin-bottom: 15px;
  color: #606266;
}

.reserve-date-input {
  width: 100%;
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 14px;
  outline: none;
}

.reserve-date-input:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.dark-mode .reserve-form p {
  color: #c0c4cc;
}

.dark-mode .reserve-date-input {
  background-color: #3a3a3a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .reserve-date-input:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}
</style>