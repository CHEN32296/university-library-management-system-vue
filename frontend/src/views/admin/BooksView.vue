<template>
  <div class="admin-container">
    <!-- 导航栏 -->
    <AdminNavbar />
    
    <!-- 图书管理内容 -->
    <section class="admin-content">
      <div class="container">
        <!-- 标题和添加图书按钮 -->
        <div class="header-section">
          <h2>图书管理</h2>
          <button class="add-book-btn" @click="showAddBookModal = true">添加图书</button>
        </div>
        
        <!-- 搜索和筛选 -->
        <div class="search-filter">
          <div class="filter-form">
            <select v-model="filter.category" class="filter-select">
              <option value="all">所有分类</option>
              <option v-for="category in categories" :key="category.id" :value="category.id">
                {{ category.name }}
              </option>
            </select>
            
            <input 
              type="text" 
              v-model="filter.keyword" 
              placeholder="搜索书名或ISBN"
              class="search-input"
            >
            
            <button class="search-btn" @click="fetchBooks">搜索</button>
          </div>
        </div>
        
        <!-- 图书列表 -->
        <div class="books-table-container">
          <table class="books-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>封面</th>
                <th>书名</th>
                <th>作者</th>
                <th>ISBN</th>
                <th>分类</th>
                <th>出版社</th>
                <th>出版年份</th>
                <th>总馆藏</th>
                <th>可借数量</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="book in books" :key="book.id">
                <td>{{ book.id }}</td>
                <td>
                  <div class="book-cover-small">
                    <img :src="book.coverImage || 'https://via.placeholder.com/80x120?text=暂无封面'" :alt="book.title" loading="lazy" decoding="async">
                  </div>
                </td>
                <td>{{ book.title }}</td>
                <td>{{ book.author }}</td>
                <td>{{ book.isbn }}</td>
                <td>{{ book.category?.name || '未分类' }}</td>
                <td>{{ book.publisher || '-' }}</td>
                <td>{{ book.publishYear || '-' }}</td>
                <td>{{ book.totalCopies }}</td>
                <td>{{ book.availableCopies }}</td>
                <td>
                  <button class="edit-btn" @click="editBook(book)">编辑</button>
                  <button class="delete-btn" @click="showDeleteConfirmModal(book.id)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
          
          <!-- 加载状态 -->
          <div v-if="loading" class="loading">加载中...</div>
          
          <!-- 空数据提示 -->
          <div v-else-if="books.length === 0" class="empty">暂无图书数据</div>
        </div>
        
        <!-- 分页 -->
        <div class="pagination" v-if="!loading && books.length > 0">
          <button class="page-btn" :disabled="currentPage === 1" @click="changePage(currentPage - 1)">上一页</button>
          <span class="page-info">{{ currentPage }} / {{ totalPages }}</span>
          <button class="page-btn" :disabled="currentPage === totalPages" @click="changePage(currentPage + 1)">下一页</button>
        </div>
        
        <!-- 添加/编辑图书模态框 -->
        <div class="modal" v-if="showAddBookModal || showEditBookModal">
          <div class="modal-content">
            <div class="modal-header">
              <h3>{{ showEditBookModal ? '编辑图书' : '添加图书' }}</h3>
              <button class="close-btn" @click="closeModal">&times;</button>
            </div>
            <div class="modal-body">
              <form @submit.prevent="handleSubmit">
                <div class="form-grid">
                  <div class="form-item">
                    <label for="title">书名 *</label>
                    <input type="text" id="title" v-model="bookForm.title" required class="form-input">
                  </div>
                  
                  <div class="form-item">
                    <label for="author">作者 *</label>
                    <input type="text" id="author" v-model="bookForm.author" required class="form-input">
                  </div>
                  
                  <div class="form-item">
                    <label for="isbn">ISBN *</label>
                    <input type="text" id="isbn" v-model="bookForm.isbn" required class="form-input">
                  </div>
                  
                  <div class="form-item">
                    <label for="categoryId">分类 *</label>
                    <select id="categoryId" v-model="bookForm.categoryId" required class="form-select">
                      <option value="">请选择分类</option>
                      <option v-for="category in categories" :key="category.id" :value="category.id">
                        {{ category.name }}
                      </option>
                    </select>
                  </div>
                  
                  <div class="form-item">
                    <label for="publisher">出版社</label>
                    <input type="text" id="publisher" v-model="bookForm.publisher" class="form-input">
                  </div>
                  
                  <div class="form-item">
                    <label for="publishYear">出版年份</label>
                    <input type="number" id="publishYear" v-model="bookForm.publishYear" class="form-input">
                  </div>
                  
                  <div class="form-item">
                    <label for="totalCopies">总馆藏 *</label>
                    <input type="number" id="totalCopies" v-model="bookForm.totalCopies" required class="form-input">
                  </div>
                  
                  <div class="form-item">
                    <label for="availableCopies">可借数量 *</label>
                    <input type="number" id="availableCopies" v-model="bookForm.availableCopies" required class="form-input">
                  </div>
                  
                  <div class="form-item">
                    <label for="status">状态 *</label>
                    <select id="status" v-model="bookForm.status" required class="form-select">
                      <option value="available">可借</option>
                      <option value="not_for_borrow">暂不可借</option>
                      <option value="damaged">损坏</option>
                      <option value="lost">丢失</option>
                    </select>
                  </div>
                  
                  <div class="form-item full-width">
                    <label for="description">内容简介</label>
                    <textarea id="description" v-model="bookForm.description" rows="4" class="form-textarea"></textarea>
                  </div>
                </div>
                
                <div class="form-actions">
                  <button type="submit" class="submit-btn" :disabled="submitting">{{ submitting ? '提交中...' : '提交' }}</button>
                  <button type="button" class="cancel-btn" @click="closeModal">取消</button>
                </div>
              </form>
            </div>
          </div>
        </div>
        
        <!-- 删除确认模态框 -->
        <div class="modal" v-if="showDeleteModal">
          <div class="modal-content">
            <div class="modal-header">
              <h3>确认删除</h3>
              <button class="close-btn" @click="closeDeleteModal">&times;</button>
            </div>
            <div class="modal-body">
              <p class="confirm-message">确定要删除这本图书吗？此操作不可恢复。</p>
              <div class="form-actions">
                <button class="submit-btn delete-confirm-btn" @click="confirmDelete" :disabled="submitting">确定删除</button>
                <button class="cancel-btn" @click="closeDeleteModal">取消</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive, onUnmounted } from 'vue';
import AdminNavbar from '../../components/AdminNavbar.vue';
import { getBooks, addBook, updateBook, deleteBook, getBookCategories } from '../../api/adminApi';
import api from '../../utils/api';

// 图书列表数据
const books = ref([]);
const categories = ref([]);
const loading = ref(false);
const submitting = ref(false);
const currentPage = ref(1);
const totalPages = ref(1);

// 筛选条件
const filter = ref({
  category: 'all',
  keyword: ''
});

// 模态框状态
const showAddBookModal = ref(false);
const showEditBookModal = ref(false);
const showDeleteModal = ref(false);

// 要删除的图书ID
const bookIdToDelete = ref('');

// 图书表单数据
const bookForm = reactive({
  id: '',
  title: '',
  author: '',
  isbn: '',
  categoryId: '',
  publisher: '',
  publishYear: '',
  totalCopies: 1,
  availableCopies: 1,
  status: 'available',
  description: ''
});

// 获取图书分类
const fetchCategories = async () => {
  try {
    const response = await getBookCategories();
    // 处理不同格式的API响应
    const responseData = response.data || response;
    categories.value = responseData.categories || [];
  } catch (error) {
    console.error('获取图书分类失败:', error);
    // 使用模拟数据
    categories.value = [
      { id: '1', name: '计算机科学' },
      { id: '2', name: '文学' },
      { id: '3', name: '历史' }
    ];
  }
};

// 获取图书列表
const fetchBooks = async () => {
  try {
    loading.value = true;
    const params = {
      page: currentPage.value,
      limit: 10
    };
    
    if (filter.value.category !== 'all') {
      params.categoryId = filter.value.category;
    }
    
    if (filter.value.keyword) {
      params.keyword = filter.value.keyword;
    }
    
    const response = await getBooks(params);
    // 处理不同格式的API响应
    const responseData = response.data || response;
    // 检查API响应结构，获取图书列表
    const items = responseData.items || responseData.books || [];
    books.value = items;
    // 获取总页数
    totalPages.value = responseData.pagination?.pages || responseData.pages || 1;
  } catch (error) {
    console.error('获取图书列表失败:', error);
    // 使用模拟数据
    books.value = [
      {
        id: '1',
        title: 'JavaScript高级程序设计',
        author: 'Nicholas C. Zakas',
        isbn: '9787115546081',
        category: { id: '1', name: '计算机科学' },
        publisher: '人民邮电出版社',
        publishYear: 2020,
        totalCopies: 5,
        availableCopies: 3,
        description: '本书是JavaScript领域的经典著作，全面介绍了JavaScript语言核心、DOM、BOM、事件、Canvas、Web Workers、TypeScript等内容，是学习JavaScript的权威指南。'
      }
    ];
  } finally {
    loading.value = false;
  }
};

// 打开编辑图书模态框
const editBook = (book) => {
  // 填充表单数据
  bookForm.id = book.id;
  bookForm.title = book.title;
  bookForm.author = book.author;
  bookForm.isbn = book.isbn;
  bookForm.categoryId = book.category?.id || '';
  bookForm.publisher = book.publisher || '';
  bookForm.publishYear = book.publishYear || '';
  bookForm.totalCopies = book.totalCopies;
  bookForm.availableCopies = book.availableCopies;
  bookForm.status = book.status || 'available';
  bookForm.description = book.description || '';
  
  showEditBookModal.value = true;
};

// 关闭模态框
const closeModal = () => {
  showAddBookModal.value = false;
  showEditBookModal.value = false;
  resetForm();
};

// 重置表单
const resetForm = () => {
  bookForm.id = '';
  bookForm.title = '';
  bookForm.author = '';
  bookForm.isbn = '';
  bookForm.categoryId = '';
  bookForm.publisher = '';
  bookForm.publishYear = '';
  bookForm.totalCopies = 1;
  bookForm.availableCopies = 1;
  bookForm.status = 'available';
  bookForm.description = '';
};

// 提交表单
const handleSubmit = async () => {
  try {
    submitting.value = true;
    
    if (bookForm.id) {
      // 更新图书
      await updateBook(bookForm.id, bookForm);
      if (window.showModal) {
        window.showModal('成功', '图书更新成功');
      } else {
        alert('图书更新成功');
      }
    } else {
      // 添加图书
      await addBook(bookForm);
      if (window.showModal) {
        window.showModal('成功', '图书添加成功');
      } else {
        alert('图书添加成功');
      }
    }
    
    closeModal();
    // 清除缓存并刷新数据
    if (api.cache) {
      api.cache.clearAll();
    }
    await fetchBooks();
    // 触发全局事件，通知其他页面刷新数据
    window.dispatchEvent(new CustomEvent('booksUpdated'));
  } catch (error) {
    console.error('提交失败:', error);
    const errorMsg = error.response?.data?.message || '提交失败，请稍后重试';
    if (window.showModal) {
      window.showModal('错误', errorMsg);
    } else {
      alert(errorMsg);
    }
  } finally {
    submitting.value = false;
  }
};

// 显示删除确认模态框
const showDeleteConfirmModal = (bookId) => {
  bookIdToDelete.value = bookId;
  showDeleteModal.value = true;
};

// 关闭删除确认模态框
const closeDeleteModal = () => {
  showDeleteModal.value = false;
  bookIdToDelete.value = '';
};

// 确认删除
const confirmDelete = async () => {
  try {
    submitting.value = true;
    await deleteBook(bookIdToDelete.value);
    if (window.showModal) {
      window.showModal('成功', '图书删除成功');
    } else {
      alert('图书删除成功');
    }
    // 清除缓存并刷新数据
    if (api.cache) {
      api.cache.clearAll();
    }
    await fetchBooks();
    closeDeleteModal();
    // 触发全局事件，通知其他页面刷新数据
    window.dispatchEvent(new CustomEvent('booksUpdated'));
  } catch (error) {
    console.error('删除失败:', error);
    const errorMsg = error.response?.data?.message || '删除失败，请稍后重试';
    if (window.showModal) {
      window.showModal('错误', errorMsg);
    } else {
      alert(errorMsg);
    }
  } finally {
    submitting.value = false;
  }
};

// 切换页码
const changePage = (page) => {
  currentPage.value = page;
  fetchBooks();
};

// 监听数据更新事件
const handleBooksUpdated = () => {
  fetchBooks();
};

onMounted(async () => {
  await fetchCategories();
  fetchBooks();
  // 监听图书更新事件
  window.addEventListener('booksUpdated', handleBooksUpdated);
});

onUnmounted(() => {
  // 清理事件监听
  window.removeEventListener('booksUpdated', handleBooksUpdated);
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
  margin-bottom: 20px;
}

/* 标题和添加图书按钮 */
.header-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

/* 添加图书按钮 */
.add-book-btn {
  padding: 10px 20px;
  background-color: #67c23a;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: background-color 0.3s;
}

.add-book-btn:hover {
  background-color: #85ce61;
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

/* 操作按钮 */
.edit-btn, .delete-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  margin-right: 5px;
  transition: all 0.3s;
}

.edit-btn {
  background-color: #ecf5ff;
  color: #409eff;
  border: 1px solid #90caf9;
}

.edit-btn:hover {
  background-color: #90caf9;
}

.delete-btn {
  background-color: #fef0f0;
  color: #f56c6c;
  border: 1px solid #fbc4c4;
}

.delete-btn:hover {
  background-color: #fbc4c4;
}

/* 模态框 */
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
  max-width: 800px;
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

/* 表单样式 */
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-bottom: 20px;
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-item.full-width {
  grid-column: 1 / -1;
}

.form-item label {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.form-input, .form-select, .form-textarea {
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 14px;
  color: #606266;
}

.form-input:focus, .form-select:focus, .form-textarea:focus {
  outline: none;
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.form-textarea {
  resize: vertical;
  min-height: 100px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  margin-top: 30px;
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

.submit-btn:disabled {
  background-color: #c0e6b2;
  cursor: not-allowed;
}

.cancel-btn {
  background-color: #f5f7fa;
  color: #606266;
  border: 1px solid #dcdfe6;
}

.cancel-btn:hover {
  background-color: #dcdfe6;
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
  background-color: #f5f7fa;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
}

.page-btn:hover:not(:disabled) {
  background-color: #ecf5ff;
  border-color: #409eff;
  color: #409eff;
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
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

.dark-mode .books-table-container {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .books-table th {
  background-color: #4a4a4a;
  color: #ffffff;
}

.dark-mode .books-table td {
  color: #c0c4cc;
  border-bottom-color: #4a4a4a;
}

.dark-mode .modal-content {
  background-color: #3a3a3a;
  box-shadow: 0 2px 20px rgba(0, 0, 0, 0.5);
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

.dark-mode .form-input, .dark-mode .form-select, .dark-mode .form-textarea {
  background-color: #4a4a4a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .form-input:focus, .dark-mode .form-select:focus, .dark-mode .form-textarea:focus {
  border-color: #66b1ff;
  box-shadow: 0 0 0 2px rgba(102, 177, 255, 0.2);
}

.dark-mode .page-btn {
  background-color: #4a4a4a;
  border-color: #5a5a5a;
  color: #c0c4cc;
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
  
  .form-grid {
    grid-template-columns: 1fr;
  }
  
  .books-table {
    font-size: 12px;
  }
  
  .books-table th, .books-table td {
    padding: 8px;
  }
  
  .book-cover-small {
    width: 40px;
    height: 60px;
  }
}
</style>