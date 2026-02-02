<template>
  <div class="admin-container">
    <!-- 导航栏 -->
    <AdminNavbar />
    
    <!-- 仪表盘内容 -->
    <section class="admin-content">
      <div class="container">
        <h2>管理员仪表盘</h2>
        
        <!-- 时间修改功能 -->
        <div class="time-adjustment-card">
          <h3>系统时间调整</h3>
          <div class="time-adjustment-content">
            <div class="current-system-time">
              <span>当前系统时间：</span>
              <strong>{{ currentSystemTime }}</strong>
            </div>
            <div class="time-modification">
              <div class="time-input-group">
                <label>修改时间：</label>
                <input 
                  type="datetime-local" 
                  v-model="manualTime" 
                  @input="updateManualTime"
                >
              </div>
              <div class="time-actions">
                <button @click="applyManualTime">应用修改</button>
                <button @click="syncWithRealTime">校准时间</button>
                <button @click="resetTime">重置</button>
              </div>
            </div>
            <div class="adjusted-time">
              <span>调整后时间：</span>
              <strong>{{ adjustedSystemTime }}</strong>
            </div>
          </div>
        </div>
        
        <!-- 统计卡片 -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">📚</div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalBooks }}</div>
              <div class="stat-label">图书总数</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">👥</div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalUsers }}</div>
              <div class="stat-label">用户总数</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📊</div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalBorrows }}</div>
              <div class="stat-label">总借阅量</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📈</div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.todayBorrows }}</div>
              <div class="stat-label">今日借阅</div>
            </div>
          </div>
        </div>
        
        <!-- 图表区域 -->
        <div class="charts-grid">
          <div class="chart-card">
            <h3>借阅统计</h3>
            <div class="chart-container">
              <v-chart :option="borrowChartOption" autoresize />
            </div>
          </div>
          <div class="chart-card">
            <h3>热门图书</h3>
            <div class="popular-books">
              <div class="popular-book-item" v-for="book in stats.popularBooks" :key="book.bookId">
                <div class="book-info">
                  <h4>{{ book.book.title }}</h4>
                  <p>{{ book.book.author }}</p>
                </div>
                <div class="borrow-count">{{ book.borrowCount }} 次借阅</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    
    <!-- 页脚 -->
    <Footer />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import AdminNavbar from '../../components/AdminNavbar.vue';
import Footer from '../../components/Footer.vue';
import VChart from 'vue-echarts';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { LineChart } from 'echarts/charts';
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  DatasetComponent,
  TransformComponent
} from 'echarts/components';
import { getDashboardData, getBorrowStatistics } from '../../api/adminApi';

// 注册必要的组件
echarts.use([
  CanvasRenderer,
  LineChart,
  TitleComponent,
  TooltipComponent,
  GridComponent,
  DatasetComponent,
  TransformComponent
]);

// 统计数据
const stats = ref({
  totalBooks: 0,
  totalUsers: 0,
  totalBorrows: 0,
  todayBorrows: 0,
  popularBooks: []
});

const loading = ref(true);

// 时间调整功能
const currentSystemTime = ref('');
const adjustedSystemTime = ref('');
const timeOffset = ref(0);
const manualTime = ref('');
let timeInterval = null;

// 更新当前时间
const updateCurrentTime = () => {
  const now = new Date();
  currentSystemTime.value = now.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  adjustTime();
};

// 调整时间
const adjustTime = () => {
  const now = new Date();
  const adjustedDate = new Date(now.getTime() + timeOffset.value * 60 * 60 * 1000);
  adjustedSystemTime.value = adjustedDate.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  
  // 更新手动时间输入框的值
  if (!manualTime.value) {
    const adjustedDatetime = new Date(now.getTime() + timeOffset.value * 60 * 60 * 1000);
    manualTime.value = adjustedDatetime.toISOString().slice(0, 16);
  }
};

// 重置时间
const resetTime = () => {
  timeOffset.value = 0;
  manualTime.value = '';
  adjustTime();
};

// 更新手动时间
const updateManualTime = () => {
  // 手动修改时间时，计算时间偏移量
  if (manualTime.value) {
    const now = new Date();
    const manualDateTime = new Date(manualTime.value + ':00');
    const timeDiff = manualDateTime.getTime() - now.getTime();
    timeOffset.value = timeDiff / (1000 * 60 * 60); // 转换为小时
    adjustTime();
  }
};

// 应用手动修改的时间
const applyManualTime = () => {
  if (manualTime.value) {
    updateManualTime();
    alert('时间修改已应用！');
  } else {
    alert('请先选择要修改的时间！');
  }
};

// 同步时间到实时时间
const syncWithRealTime = () => {
  // 重置时间偏移量，使用真实时间
  timeOffset.value = 0;
  manualTime.value = '';
  adjustTime();
  alert('时间已校准为实时时间！');
};

// 借阅统计图表配置
const borrowChartOption = ref({
  tooltip: {
    trigger: 'axis'
  },
  xAxis: {
    type: 'category',
    data: []
  },
  yAxis: {
    type: 'value'
  },
  series: [
    {
      data: [],
      type: 'line',
      smooth: true
    }
  ]
});

// 获取仪表盘数据
const fetchDashboardData = async () => {
  try {
    loading.value = true;
    
    // 获取仪表盘基本数据
    const response = await getDashboardData();
    
    // 直接使用后端返回的数据，确保图书总数与数据库同步
    stats.value = response.data || response;
    
    // 调用getBorrowStatistics API获取借阅统计数据
    const statsResponse = await getBorrowStatistics();
    stats.value.borrowStatistics = statsResponse.statistics || [];
    
    // 更新借阅统计图表
    updateBorrowChart();
  } catch (error) {
    console.error('获取仪表盘数据失败:', error);
    // 使用模拟数据，确保包含borrowStatistics
    stats.value = {
      totalBooks: 0,
      totalUsers: 0,
      totalBorrows: 0,
      todayBorrows: 0,
      popularBooks: [],
      borrowStatistics: []
    };
    updateBorrowChart();
  } finally {
    loading.value = false;
  }
};

// 监听数据更新事件
const handleDataUpdated = () => {
  fetchDashboardData();
};

// 更新借阅统计图表
const updateBorrowChart = () => {
  // 生成最近12个月的月份标签和数据
  const now = new Date();
  const months = [];
  const borrowData = [];
  
  // 获取实际借阅数据，并转换为字典以便查找
  const actualBorrowMap = new Map();
  if (stats.value.borrowStatistics && stats.value.borrowStatistics.length > 0) {
    stats.value.borrowStatistics.forEach(stat => {
      if (stat.date && stat.count) {
        // 转换日期格式，例如 "2024-01" -> "2024-01"
        actualBorrowMap.set(stat.date, parseInt(stat.count) || 0);
      }
    });
  }
  
  // 生成最近12个月的月份标签和数据
  for (let i = 11; i >= 0; i--) {
    const date = new Date();
    date.setMonth(now.getMonth() - i);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const monthStr = `${year}-${month.toString().padStart(2, '0')}`;
    const monthLabel = `${month}月(${year})`;
    
    months.push(monthLabel);
    
    // 获取该月份的实际借阅数量，如果没有则为0
    const borrowCount = actualBorrowMap.get(monthStr) || 0;
    borrowData.push(borrowCount);
  }
  
  borrowChartOption.value = {
    tooltip: {
      trigger: 'axis'
    },
    xAxis: {
      type: 'category',
      data: months
    },
    yAxis: {
      type: 'value',
      min: 0
    },
    series: [
      {
        data: borrowData,
        type: 'line',
        smooth: true,
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [{
              offset: 0,
              color: 'rgba(64, 158, 255, 0.3)'
            }, {
              offset: 1,
              color: 'rgba(64, 158, 255, 0.1)'
            }]
          }
        }
      }
    ]
  };
};

onMounted(() => {
  fetchDashboardData();
  // 初始化时间并设置定时器
  updateCurrentTime();
  timeInterval = setInterval(updateCurrentTime, 1000);
  // 监听数据更新事件
  window.addEventListener('booksUpdated', handleDataUpdated);
  window.addEventListener('seatsUpdated', handleDataUpdated);
});

// 组件卸载时清除定时器和事件监听
onUnmounted(() => {
  window.removeEventListener('booksUpdated', handleDataUpdated);
  window.removeEventListener('seatsUpdated', handleDataUpdated);
  if (timeInterval) {
    clearInterval(timeInterval);
    timeInterval = null;
  }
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
  padding: 32px 24px;
  background-color: #f5f7fa;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.admin-content h2 {
  font-size: 32px;
  color: #303133;
  margin-bottom: 32px;
  font-weight: 600;
}

/* 时间调整卡片 */
.time-adjustment-card {
  background-color: white;
  padding: 24px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  margin-bottom: 32px;
  transition: box-shadow 0.3s, transform 0.3s;
}

.time-adjustment-card:hover {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  transform: translateY(-2px);
}

.time-adjustment-card h3 {
  font-size: 20px;
  color: #303133;
  margin-bottom: 24px;
  font-weight: 600;
}

.time-adjustment-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.current-system-time,
.adjusted-time {
  font-size: 16px;
  color: #606266;
  padding: 12px 16px;
  background-color: #f5f7fa;
  border-radius: 6px;
}

.current-system-time strong,
.adjusted-time strong {
  color: #303133;
  margin-left: 8px;
}

.time-modification {
  display: flex;
  flex-direction: column;
  gap: 20px;
  background-color: #f5f7fa;
  padding: 24px;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.time-input-group {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  padding: 0 8px;
}

.time-input-group label {
  font-size: 15px;
  color: #606266;
  min-width: 100px;
  font-weight: 500;
}

.time-input-group input {
  padding: 12px 16px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 14px;
  min-width: 200px;
  transition: all 0.3s;
}

.time-input-group input:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
  transform: translateY(-1px);
}

.time-actions {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  padding: 0 8px;
}

.time-actions button {
  padding: 12px 24px;
  background-color: #409eff;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.3s, transform 0.2s;
  font-weight: 500;
}

.time-actions button:hover {
  background-color: #66b1ff;
  transform: translateY(-1px);
}

.time-actions button:active {
  transform: translateY(0);
}

.time-actions button:nth-child(2) {
  background-color: #67c23a;
}

.time-actions button:nth-child(2):hover {
  background-color: #85ce61;
}

.time-actions button:nth-child(3) {
  background-color: #f56c6c;
}

.time-actions button:nth-child(3):hover {
  background-color: #f78989;
}

/* 深色模式下的时间调整卡片 */
.dark-mode .time-adjustment-card {
  background-color: #2c2c2c;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .time-adjustment-card:hover {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
}

.dark-mode .time-adjustment-card h3 {
  color: #ffffff;
}

.dark-mode .current-system-time,
.dark-mode .adjusted-time {
  color: #c0c4cc;
  background-color: #3a3a3a;
}

.dark-mode .current-system-time strong,
.dark-mode .adjusted-time strong {
  color: #ffffff;
}

.dark-mode .time-modification {
  background-color: #3a3a3a;
  border-color: #4a4a4a;
}

.dark-mode .time-input-group label {
  color: #c0c4cc;
}

.dark-mode .time-input-group input {
  background-color: #4a4a4a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .time-input-group input:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

/* 统计卡片 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.stat-card {
  background-color: white;
  padding: 28px 24px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  gap: 24px;
  transition: transform 0.3s, box-shadow 0.3s;
  border: 1px solid #ebeef5;
}

.stat-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.15);
  border-color: #dcdfe6;
}

.stat-icon {
  font-size: 56px;
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f0f9ff;
  border-radius: 12px;
  flex-shrink: 0;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 36px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
  line-height: 1.2;
}

.stat-label {
  font-size: 15px;
  color: #909399;
  font-weight: 500;
}

/* 图表区域 */
.charts-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-bottom: 32px;
}

.chart-card {
  background-color: white;
  padding: 28px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  transition: box-shadow 0.3s, transform 0.3s;
  border: 1px solid #ebeef5;
}

.chart-card:hover {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  transform: translateY(-2px);
  border-color: #dcdfe6;
}

.chart-card h3 {
  font-size: 20px;
  color: #303133;
  margin-bottom: 24px;
  font-weight: 600;
}

.chart-container {
  height: 320px;
}

/* 热门图书 */
.popular-books {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-height: 320px;
  overflow-y: auto;
  padding-right: 8px;
}

.popular-book-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 6px;
  transition: background-color 0.3s, transform 0.2s;
  border: 1px solid #ebeef5;
}

.popular-book-item:hover {
  background-color: #ecf5ff;
  transform: translateX(4px);
  border-color: #dcdfe6;
}

.popular-book-item h4 {
  font-size: 16px;
  color: #303133;
  margin: 0 0 8px 0;
  font-weight: 600;
  line-height: 1.3;
}

.popular-book-item p {
  font-size: 14px;
  color: #606266;
  margin: 0;
  line-height: 1.4;
}

.borrow-count {
  font-size: 20px;
  font-weight: 600;
  color: #409eff;
  background-color: #ecf5ff;
  padding: 8px 16px;
  border-radius: 20px;
  min-width: 80px;
  text-align: center;
}

/* 深色模式 */
.dark-mode .admin-content {
  background-color: #2c2c2c;
}

.dark-mode .admin-content h2 {
  color: #ffffff;
}

.dark-mode .stat-card {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
  border-color: #4a4a4a;
}

.dark-mode .stat-card:hover {
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.4);
  border-color: #5a5a5a;
}

.dark-mode .stat-icon {
  background-color: rgba(64, 158, 255, 0.1);
}

.dark-mode .stat-value {
  color: #ffffff;
}

.dark-mode .stat-label {
  color: #c0c4cc;
}

.dark-mode .chart-card {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
  border-color: #4a4a4a;
}

.dark-mode .chart-card:hover {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
  border-color: #5a5a5a;
}

.dark-mode .chart-card h3 {
  color: #ffffff;
}

.dark-mode .popular-book-item {
  background-color: #4a4a4a;
  border-color: #5a5a5a;
}

.dark-mode .popular-book-item:hover {
  background-color: #5a5a5a;
  border-color: #6a6a6a;
}

.dark-mode .popular-book-item h4 {
  color: #ffffff;
}

.dark-mode .popular-book-item p {
  color: #c0c4cc;
}

.dark-mode .borrow-count {
  color: #66b1ff;
  background-color: rgba(64, 158, 255, 0.15);
}

/* 滚动条样式 */
.popular-books::-webkit-scrollbar {
  width: 6px;
}

.popular-books::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.popular-books::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.popular-books::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.dark-mode .popular-books::-webkit-scrollbar-track {
  background: #3a3a3a;
}

.dark-mode .popular-books::-webkit-scrollbar-thumb {
  background: #5a5a5a;
}

.dark-mode .popular-books::-webkit-scrollbar-thumb:hover {
  background: #6a6a6a;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
  
  .stats-grid {
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  }
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 20px;
  }
  
  .admin-content {
    padding: 20px 16px;
  }
  
  .admin-content h2 {
    font-size: 28px;
    margin-bottom: 24px;
  }
  
  .time-adjustment-card,
  .chart-card {
    padding: 20px;
    margin-bottom: 24px;
  }
  
  .stat-card {
    padding: 24px 20px;
    gap: 20px;
  }
  
  .stat-icon {
    font-size: 48px;
    width: 70px;
    height: 70px;
  }
  
  .stat-value {
    font-size: 32px;
  }
  
  .chart-container {
    height: 280px;
  }
  
  .time-actions {
    gap: 12px;
  }
  
  .time-actions button {
    padding: 10px 20px;
    font-size: 13px;
  }
}

@media (max-width: 480px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .admin-content {
    padding: 16px 12px;
  }
  
  .admin-content h2 {
    font-size: 24px;
    margin-bottom: 20px;
  }
  
  .stat-card {
    flex-direction: column;
    text-align: center;
    padding: 24px 20px;
  }
  
  .stat-icon {
    font-size: 40px;
    width: 60px;
    height: 60px;
  }
  
  .stat-value {
    font-size: 28px;
  }
  
  .time-input-group {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .time-input-group label {
    min-width: auto;
  }
  
  .time-input-group input {
    min-width: 100%;
  }
  
  .chart-container {
    height: 240px;
  }
}
</style>