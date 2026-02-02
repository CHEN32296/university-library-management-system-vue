<template>
  <div class="home-container">
    <!-- 导航栏 -->
    <Navbar />
    
    <!-- 英雄区域 -->
    <section class="hero-section">
      <div class="hero-content">
        <h2>欢迎使用大学图书馆管理系统</h2>
        <p>便捷的图书检索、借阅管理和读者服务平台</p>
        <div class="search-box">
          <input 
            type="text" 
            v-model="searchKeyword" 
            placeholder="输入书名、作者或ISBN进行搜索" 
            @keyup.enter="handleSearch"
          >
          <button @click="handleSearch">搜索</button>
        </div>
      </div>
    </section>
    
    <!-- 功能模块 -->
    <section class="features-section">
      <div class="container">
        <h3>核心功能</h3>
        <div class="features-grid">
          <router-link to="/books" class="feature-item">
            <div class="feature-icon">📚</div>
            <h4>图书检索</h4>
            <p>支持多条件筛选和关键字搜索</p>
          </router-link>
          <router-link to="/user/current-borrows" class="feature-item">
            <div class="feature-icon">🔍</div>
            <h4>借阅管理</h4>
            <p>在线借书、还书、续借</p>
          </router-link>
          <router-link to="/user/profile" class="feature-item">
            <div class="feature-icon">👤</div>
            <h4>个人中心</h4>
            <p>查看借阅历史和当前借阅</p>
          </router-link>
          <div class="feature-item" @click="goToStatistics">
            <div class="feature-icon">📊</div>
            <h4>数据统计</h4>
            <p>借阅量和热门图书分析</p>
          </div>
        </div>
      </div>
    </section>
    
    <!-- 数据统计 -->
    <section class="statistics-section" id="library-stats">
      <div class="container">
        <h3>图书馆数据</h3>
        <div class="stats-grid">
          <div class="stat-card" @click="goToStatistics">
            <div class="stat-icon">📚</div>
            <div class="stat-info">
              <div class="stat-value">{{ libraryStats.totalBooks }}</div>
              <div class="stat-label">图书总数</div>
            </div>
          </div>
          <div class="stat-card" @click="goToStatistics">
            <div class="stat-icon">📖</div>
            <div class="stat-info">
              <div class="stat-value">{{ libraryStats.availableBooks }}</div>
              <div class="stat-label">可借图书</div>
            </div>
          </div>
          <div class="stat-card" @click="goToStatistics">
            <div class="stat-icon">🏆</div>
            <div class="stat-info">
              <div class="stat-value">{{ libraryStats.popularCategory }}</div>
              <div class="stat-label">热门分类</div>
            </div>
          </div>
          <div class="stat-card" @click="goToStatistics">
            <div class="stat-icon">📊</div>
            <div class="stat-info">
              <div class="stat-value">{{ libraryStats.totalBorrows }}</div>
              <div class="stat-label">总借阅量</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 热门图书 -->
    <section class="popular-books-section">
      <div class="container">
        <h3>热门图书</h3>
        <div class="books-grid">
          <div 
            class="book-item" 
            v-for="book in popularBooks" 
            :key="book.id"
            @click="goToBookDetail(book.id)"
          >
            <div class="book-cover">
              <ResponsiveImage
                :src="book.coverImage || '/book-covers/book1.jpg'"
                :alt="book.title"
                width="200"
                height="250"
                rounded
                loading="lazy"
                decoding="async"
              />
            </div>
            <div class="book-info">
              <h4 class="book-title">{{ book.title }}</h4>
              <p class="book-author">{{ book.author }}</p>
              <div class="book-meta">
                <span class="publisher">{{ book.publisher || '未知出版社' }}</span>
                <span class="year">{{ book.publishYear || '未知年份' }}</span>
              </div>
              <div class="book-status">
                <span class="availability" :class="{ 'available': book.availableCopies > 0 }">
                  {{ book.availableCopies > 0 ? `可借 ${book.availableCopies} 本` : '已借完' }}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div class="view-more">
          <router-link to="/books">查看更多</router-link>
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
import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import Navbar from '../components/Navbar.vue';
import ResponsiveImage from '../components/ResponsiveImage.vue';
import { getPopularBooks, getLibraryStats } from '../api/bookApi';

const router = useRouter();

// 搜索关键字
const searchKeyword = ref('');

// 热门图书数据
const popularBooks = ref([]);
// 图书馆统计数据
const libraryStats = ref({
  totalBooks: 0,
  availableBooks: 0,
  popularCategory: '计算机科学',
  totalBorrows: 0
});
// 加载状态
const loading = ref(false);

// 获取热门图书
const fetchPopularBooks = async () => {
  try {
    loading.value = true;
    const response = await getPopularBooks();
    // 适配后端返回的实际数据格式：{success:true, data:[]}
    const booksData = response.data || response;
    // 检查数据是否是数组，如果是直接使用，否则尝试从books属性获取
    popularBooks.value = Array.isArray(booksData) ? booksData : (booksData.books || []);
  } catch (error) {
    console.error('获取热门图书失败:', error);
    // 出错时使用空数组
    popularBooks.value = [];
  } finally {
    loading.value = false;
  }
};

// 获取图书馆统计数据
const fetchLibraryStats = async () => {
  try {
    // 从API获取真实统计数据
    const response = await getLibraryStats();
    // 适配后端返回的实际数据格式：{success:true, data:{...}}
    libraryStats.value = response.data || response;
  } catch (error) {
    console.error('获取图书馆统计数据失败:', error);
    // 出错时使用默认数据
    libraryStats.value = {
      totalBooks: 0,
      availableBooks: 0,
      popularCategory: '计算机类',
      totalBorrows: 0
    };
  }
};

// 搜索处理
const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push({ path: '/books', query: { keyword: searchKeyword.value } });
  }
};

// 跳转到图书详情
const goToBookDetail = (bookId) => {
  router.push(`/book/${bookId}`);
};

// 滚动到图书馆数据区域
const goToStatistics = () => {
  const statsElement = document.getElementById('library-stats');
  if (statsElement) {
    statsElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

// 监听数据更新事件
const handleBooksUpdated = () => {
  fetchPopularBooks();
  fetchLibraryStats();
};

let refreshInterval = null;

// 组件挂载时获取数据
onMounted(() => {
  fetchPopularBooks();
  fetchLibraryStats();
  // 监听图书更新事件
  window.addEventListener('booksUpdated', handleBooksUpdated);
  window.addEventListener('seatsUpdated', handleBooksUpdated);
  
  // 定期刷新统计数据（每5分钟）
  refreshInterval = setInterval(() => {
    fetchLibraryStats();
    fetchPopularBooks();
  }, 5 * 60 * 1000);
});

// 组件卸载时清理
onUnmounted(() => {
  window.removeEventListener('booksUpdated', handleBooksUpdated);
  window.removeEventListener('seatsUpdated', handleBooksUpdated);
  if (refreshInterval) {
    clearInterval(refreshInterval);
  }
});
</script>

<style scoped>
.home-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 英雄区域 */
.hero-section {
  background: linear-gradient(135deg, #409eff 0%, #66b1ff 100%);
  color: white;
  padding: 80px 0;
  text-align: center;
  position: relative;
  overflow: hidden;
}

.hero-section::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path fill="rgba(255,255,255,0.1)" d="M0,0 L100,0 L100,100 Z"/></svg>');
  background-size: cover;
}

.hero-content {
  max-width: 800px;
  margin: 0 auto;
  position: relative;
  z-index: 1;
}

.hero-content h2 {
  font-size: 42px;
  margin-bottom: 24px;
  font-weight: 600;
  line-height: 1.2;
}

.hero-content p {
  font-size: 20px;
  margin-bottom: 40px;
  opacity: 0.95;
  line-height: 1.6;
}

.search-box {
  display: flex;
  max-width: 650px;
  margin: 0 auto;
  gap: 16px;
  padding: 0 20px;
}

.search-box input {
  flex: 1;
  padding: 18px 24px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  outline: none;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  transition: all 0.3s;
}

.search-box input:focus {
  transform: translateY(-1px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.search-box button {
  padding: 18px 36px;
  background-color: #3a8ee6;
  border: none;
  border-radius: 8px;
  color: white;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
  white-space: nowrap;
}

.search-box button:hover {
  background-color: #337ecc;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.search-box button:active {
  transform: translateY(0);
}

/* 功能模块 */
.features-section {
  padding: 80px 0;
  background-color: #f5f7fa;
}

/* 数据统计样式 */
.statistics-section {
  padding: 80px 0;
  background-color: white;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
}

.features-section h3,
.statistics-section h3,
.popular-books-section h3 {
  text-align: center;
  font-size: 32px;
  margin-bottom: 56px;
  color: #303133;
  font-weight: 600;
  position: relative;
}

.features-section h3::after,
.statistics-section h3::after,
.popular-books-section h3::after {
  content: '';
  position: absolute;
  bottom: -16px;
  left: 50%;
  transform: translateX(-50%);
  width: 80px;
  height: 4px;
  background-color: #409eff;
  border-radius: 2px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 32px;
  overflow-x: auto;
  padding-bottom: 10px;
  scrollbar-width: thin;
  scrollbar-color: #409eff #f0f9ff;
}

.stats-grid::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

.stats-grid::-webkit-scrollbar-track {
  background: #f0f9ff;
  border-radius: 3px;
}

.stats-grid::-webkit-scrollbar-thumb {
  background: #409eff;
  border-radius: 3px;
}

.dark-mode .stats-grid::-webkit-scrollbar-track {
  background: rgba(64, 158, 255, 0.1);
}

.dark-mode .stats-grid::-webkit-scrollbar-thumb {
  background: #66b1ff;
}

.stat-card {
  background-color: white;
  padding: 36px 32px;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  text-align: center;
  transition: all 0.3s;
  cursor: pointer;
  border: 1px solid #ebeef5;
  touch-action: manipulation;
  user-select: none;
}

.stat-card:active {
  transform: scale(0.98);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.stat-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  border-color: #dcdfe6;
}

.stat-icon {
  font-size: 64px;
  margin-bottom: 24px;
  color: #409eff;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100px;
  height: 100px;
  background-color: #f0f9ff;
  border-radius: 20px;
  margin-left: auto;
  margin-right: auto;
  transition: all 0.3s;
}

.stat-card:hover .stat-icon {
  transform: scale(1.05);
  background-color: #ecf5ff;
}

.stat-value {
  font-size: 40px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 12px;
  line-height: 1.1;
}

.stat-label {
  font-size: 16px;
  color: #606266;
  font-weight: 500;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 32px;
  overflow-x: auto;
  padding-bottom: 10px;
}

.feature-item {
  background-color: white;
  padding: 40px 32px;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  text-align: center;
  transition: all 0.3s;
  display: block;
  color: inherit;
  text-decoration: none;
  cursor: pointer;
  border: 1px solid #ebeef5;
  touch-action: manipulation;
  user-select: none;
}

.feature-item:active {
  transform: scale(0.98);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.feature-item:hover {
  transform: translateY(-8px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  border-color: #dcdfe6;
}

.feature-icon {
  font-size: 64px;
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100px;
  height: 100px;
  background-color: #f0f9ff;
  border-radius: 20px;
  margin-left: auto;
  margin-right: auto;
  transition: all 0.3s;
}

.feature-item:hover .feature-icon {
  transform: scale(1.05);
  background-color: #ecf5ff;
}

.feature-item h4 {
  font-size: 20px;
  margin-bottom: 16px;
  color: #303133;
  font-weight: 600;
}

.feature-item p {
  color: #606266;
  line-height: 1.6;
  font-size: 15px;
}

/* 热门图书 */
.popular-books-section {
  padding: 80px 0;
  background-color: #fafafa;
}

.books-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 36px;
  margin-bottom: 40px;
  max-width: 1200px;
  margin-left: auto;
  margin-right: auto;
  padding: 0 24px;
}

.book-item {
  background-color: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: all 0.3s;
  border: 1px solid #ebeef5;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.book-item:hover {
  transform: translateY(-8px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  border-color: #dcdfe6;
}

.book-cover {
  height: 280px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f7fa;
  position: relative;
  transition: all 0.3s;
}

.book-item:hover .book-cover {
  transform: scale(1.02);
}

.book-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: all 0.3s;
}

.book-item:hover .book-cover img {
  transform: scale(1.05);
}

.book-info {
  padding: 24px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.book-title {
  font-size: 17px;
  margin-bottom: 12px;
  color: #303133;
  line-height: 1.4;
  display: -webkit-box;
  display: -moz-box;
  display: box;
  -webkit-line-clamp: 2;
  -moz-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  -moz-box-orient: vertical;
  box-orient: vertical;
  overflow: hidden;
  font-weight: 600;
}

.book-author {
  font-size: 14px;
  color: #606266;
  margin-bottom: 16px;
  line-height: 1.4;
}

.book-meta {
  display: flex;
  flex-direction: column;
  font-size: 13px;
  color: #909399;
  margin-bottom: 16px;
  gap: 6px;
  flex: 1;
}

.book-status {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: auto;
}

.availability {
  padding: 4px 12px;
  border-radius: 16px;
  background-color: #f56c6c;
  color: white;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.3s;
}

.availability.available {
  background-color: #67c23a;
}

.publisher {
  color: #909399;
}

.year {
  color: #909399;
}

.view-more {
  text-align: center;
  margin-top: 48px;
}

.view-more a {
  display: inline-block;
  padding: 14px 32px;
  background-color: #409eff;
  color: white;
  text-decoration: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  transition: all 0.3s;
}

.view-more a:hover {
  background-color: #66b1ff;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
}

/* 页脚 */
.footer {
  background-color: #303133;
  color: white;
  padding: 48px 0;
  margin-top: auto;
  text-align: center;
  border-top: 1px solid #4a4a4a;
}

.footer p {
  margin: 8px 0;
  opacity: 0.8;
  font-size: 14px;
}

.footer .custom-footer {
  font-size: 14px;
  margin-top: 16px;
  opacity: 0.7;
}

/* 深色模式 */
.dark-mode .hero-section {
  background: linear-gradient(135deg, #2c5282 0%, #2a4365 100%);
}

.dark-mode .hero-section::before {
  background: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path fill="rgba(255,255,255,0.05)" d="M0,0 L100,0 L100,100 Z"/></svg>');
  background-size: cover;
}

.dark-mode .features-section {
  background-color: #1a1a1a;
}

.dark-mode .statistics-section {
  background-color: #1a1a1a;
}

.dark-mode .popular-books-section {
  background-color: #1a1a1a;
}

.dark-mode .features-section h3,
.dark-mode .statistics-section h3,
.dark-mode .popular-books-section h3 {
  color: #ffffff;
}

.dark-mode .features-section h3::after,
.dark-mode .statistics-section h3::after,
.dark-mode .popular-books-section h3::after {
  background-color: #66b1ff;
}

.dark-mode .stat-card {
  background-color: #2c2c2c;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  border-color: #4a4a4a;
}

.dark-mode .stat-card:hover {
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  border-color: #5a5a5a;
}

.dark-mode .stat-icon {
  background-color: rgba(64, 158, 255, 0.1);
  color: #66b1ff;
}

.dark-mode .stat-card:hover .stat-icon {
  background-color: rgba(64, 158, 255, 0.15);
}

.dark-mode .stat-value {
  color: #ffffff;
}

.dark-mode .stat-label {
  color: #c0c4cc;
}

.dark-mode .feature-item {
  background-color: #2c2c2c;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  border-color: #4a4a4a;
}

.dark-mode .feature-item:hover {
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  border-color: #5a5a5a;
}

.dark-mode .feature-icon {
  background-color: rgba(64, 158, 255, 0.1);
}

.dark-mode .feature-item:hover .feature-icon {
  background-color: rgba(64, 158, 255, 0.15);
}

.dark-mode .feature-item h4 {
  color: #ffffff;
}

.dark-mode .feature-item p {
  color: #c0c4cc;
}

.dark-mode .book-item {
  background-color: #2c2c2c;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  border-color: #4a4a4a;
}

.dark-mode .book-item:hover {
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  border-color: #5a5a5a;
}

.dark-mode .book-cover {
  background-color: #3a3a3a;
}

.dark-mode .book-title {
  color: #ffffff;
}

.dark-mode .book-author {
  color: #c0c4cc;
}

.dark-mode .book-meta {
  color: #909399;
}

.dark-mode .publisher,
.dark-mode .year {
  color: #909399;
}

.dark-mode .view-more a {
  background-color: #66b1ff;
}

.dark-mode .view-more a:hover {
  background-color: #8cc3ff;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .books-grid {
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 32px;
  }
  
  .stats-grid,
  .features-grid {
    gap: 28px;
  }
  
  .hero-content h2 {
    font-size: 36px;
  }
  
  .hero-content p {
    font-size: 18px;
  }
}

@media (max-width: 992px) {
  .hero-section {
    padding: 64px 0;
  }
  
  .hero-content h2 {
    font-size: 32px;
    margin-bottom: 20px;
  }
  
  .hero-content p {
    font-size: 16px;
    margin-bottom: 32px;
  }
  
  .search-box {
    flex-direction: column;
    align-items: stretch;
    max-width: 500px;
  }
  
  .search-box button {
    align-self: center;
    min-width: 200px;
  }
  
  .books-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 32px;
  }
  
  .stats-grid,
  .features-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 28px;
  }
  
  .stat-card,
  .feature-item {
    padding: 32px 24px;
  }
  
  .stat-icon,
  .feature-icon {
    font-size: 56px;
    width: 90px;
    height: 90px;
  }
  
  .stat-value {
    font-size: 36px;
  }
  
  .features-section h3,
  .statistics-section h3,
  .popular-books-section h3 {
    font-size: 28px;
    margin-bottom: 48px;
  }
  
  .features-section,
  .statistics-section,
  .popular-books-section {
    padding: 64px 0;
  }
}

@media (max-width: 768px) {
  .hero-section {
    padding: 48px 0;
  }
  
  .hero-content h2 {
    font-size: 28px;
    margin-bottom: 16px;
  }
  
  .hero-content p {
    font-size: 15px;
    margin-bottom: 24px;
  }
  
  .search-box {
    max-width: 400px;
  }
  
  .search-box input {
    padding: 14px 16px;
    font-size: 14px;
  }
  
  .search-box button {
    padding: 14px 24px;
    font-size: 14px;
  }
  
  .books-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 24px;
    padding: 0 16px;
  }
  
  .stats-grid,
  .features-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 20px;
  }
  
  .stat-card,
  .feature-item {
    padding: 24px 20px;
  }
  
  .stat-icon,
  .feature-icon {
    font-size: 48px;
    width: 80px;
    height: 80px;
  }
  
  .stat-value {
    font-size: 32px;
  }
  
  .stat-label {
    font-size: 14px;
  }
  
  .feature-item h4 {
    font-size: 16px;
    margin-bottom: 12px;
  }
  
  .feature-item p {
    font-size: 14px;
  }
  
  .features-section h3,
  .statistics-section h3,
  .popular-books-section h3 {
    font-size: 24px;
    margin-bottom: 36px;
  }
}

@media (max-width: 480px) {
  .hero-content h2 {
    font-size: 24px;
  }
  
  .hero-content p {
    font-size: 14px;
  }
  
  .search-box {
    max-width: 100%;
    padding: 0 16px;
  }
  
  .search-box input {
    padding: 12px 16px;
    font-size: 14px;
  }
  
  .search-box button {
    padding: 12px 20px;
    font-size: 14px;
  }
  
  .books-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  
  .stats-grid,
  .features-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .stat-card,
  .feature-item {
    padding: 20px 16px;
  }
  
  .stat-icon,
  .feature-icon {
    font-size: 40px;
    width: 70px;
    height: 70px;
  }
  
  .stat-value {
    font-size: 28px;
  }
  
  .stat-label {
    font-size: 13px;
  }
  
  .feature-item h4 {
    font-size: 15px;
  }
  
  .feature-item p {
    font-size: 13px;
  }
  
  .book-item {
    border-radius: 8px;
  }
  
  .book-cover {
    height: 240px;
  }
  
  .book-info {
    padding: 20px;
  }
  
  .book-title {
    font-size: 16px;
  }
  
  .book-author {
    font-size: 14px;
  }
  
  .book-meta {
    font-size: 12px;
  }
  
  .availability {
    font-size: 11px;
    padding: 3px 10px;
  }
  
  .features-section h3,
  .statistics-section h3,
  .popular-books-section h3 {
    font-size: 22px;
    margin-bottom: 32px;
  }
  
  .features-section,
  .statistics-section,
  .popular-books-section {
    padding: 48px 0;
  }
  
  .view-more a {
    padding: 12px 24px;
    font-size: 14px;
  }
  
  .footer p {
    font-size: 12px;
  }
  
  .footer .custom-footer {
    font-size: 11px;
  }
}
</style>