<template>
  <div class="admin-container">
    <!-- 导航栏 -->
    <AdminNavbar />
    
    <!-- 统计分析内容 -->
    <section class="admin-content">
      <div class="container">
        <h2>统计分析</h2>
        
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
          <!-- 借阅趋势图 -->
          <div class="chart-card">
            <h3>借阅趋势</h3>
            <div class="chart-container">
              <v-chart :option="borrowTrendOption" autoresize />
            </div>
          </div>
          
          <!-- 用户角色分布 -->
          <div class="chart-card">
            <h3>用户角色分布</h3>
            <div class="chart-container">
              <v-chart :option="userRoleOption" autoresize />
            </div>
          </div>
          
          <!-- 图书分类分布 -->
          <div class="chart-card">
            <h3>图书分类分布</h3>
            <div class="chart-container">
              <v-chart :option="bookCategoryOption" autoresize />
            </div>
          </div>
          
          <!-- 热门图书 -->
          <div class="chart-card">
            <h3>热门图书</h3>
            <div class="popular-books-list">
              <div class="popular-book-item" v-for="book in stats.popularBooks" :key="book.bookId || book.id">
                <div class="book-info">
                  <h4>{{ book.book?.title || '未知书名' }}</h4>
                  <p>{{ book.book?.author || '未知作者' }}</p>
                </div>
                <div class="borrow-count">{{ book.borrowCount || 0 }} 次借阅</div>
              </div>
              <div v-if="stats.popularBooks.length === 0" class="empty-books">暂无热门图书数据</div>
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
import { ref, onMounted, computed } from 'vue';
import AdminNavbar from '../../components/AdminNavbar.vue';
import Footer from '../../components/Footer.vue';
import VChart from 'vue-echarts';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { LineChart, PieChart, BarChart } from 'echarts/charts';
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  DatasetComponent,
  TransformComponent,
  LegendComponent
} from 'echarts/components';
import { getDashboardData, getBorrowStatistics, getUserRoleDistribution, getBookCategories, getBookCategoryDistribution } from '../../api/adminApi';

// 注册必要的组件
echarts.use([
  CanvasRenderer,
  LineChart,
  PieChart,
  BarChart,
  TitleComponent,
  TooltipComponent,
  GridComponent,
  DatasetComponent,
  TransformComponent,
  LegendComponent
]);

// 统计数据
const stats = ref({
  totalBooks: 0,
  totalUsers: 0,
  totalBorrows: 0,
  todayBorrows: 0,
  popularBooks: [],
  borrowStatistics: [],
  roleDistribution: [],
  categories: []
});

const loading = ref(true);

// 借阅趋势图配置
const borrowTrendOption = computed(() => {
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
  
  return {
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
});

// 用户角色分布图配置
const userRoleOption = computed(() => {
  // 将角色分布数据转换为饼图所需格式
  const roleDistribution = stats.value.roleDistribution || [];
  const roleData = roleDistribution.map(item => {
    const roleName = {
      'student': '学生',
      'teacher': '教职工',
      'admin': '管理员'
    }[item.role] || item.role;
    return {
      name: roleName,
      value: parseInt(item.count) // 确保是整数
    };
  });

  // 如果没有数据，使用默认数据
  const finalData = roleData.length > 0 ? roleData : [
    { name: '学生', value: 397 },
    { name: '教职工', value: 142 },
    { name: '管理员', value: 1 }
  ];

  return {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c}' // 只显示名称和整数数值
    },
    legend: {
      orient: 'vertical',
      left: 'left'
    },
    series: [
      {
        name: '用户角色',
        type: 'pie',
        radius: '50%',
        data: finalData,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }
    ]
  };
});

// 图书分类分布图配置
const bookCategoryOption = computed(() => {
  // 获取图书分类分布数据
  const categoryDistribution = stats.value.categoryDistribution || [];
  
  // 生成分类数据，使用真实的图书数量
  let categoryData = [];
  
  if (categoryDistribution.length > 0) {
    // 如果有真实的分类分布数据，使用它
    categoryData = categoryDistribution.map(item => ({
      name: item.name,
      value: parseInt(item.bookCount) || 0
    })).filter(item => item.value > 0); // 只显示有图书的分类
  } else {
    // 如果没有真实数据，使用分类数据生成合理的分布
    const categories = stats.value.categories || [];
    const totalBooks = stats.value.totalBooks || 0;
    
    if (categories.length > 0) {
      // 为每个分类生成合理的图书数量
      const averageBooks = Math.floor(totalBooks / categories.length);
      let remainingBooks = totalBooks;
      
      categoryData = categories.map((category, index) => {
        // 不是最后一个分类分配平均数量
        if (index !== categories.length - 1) {
          remainingBooks -= averageBooks;
          return { 
            name: category.name, 
            value: averageBooks 
          };
        }
        // 最后一个分类分配剩余的图书
        return { 
          name: category.name, 
          value: remainingBooks 
        };
      });
    } else {
      // 默认分类数据
      categoryData = [
        { value: Math.round(totalBooks * 0.3), name: '思想政治类' },
        { value: Math.round(totalBooks * 0.2), name: '经济管理类' },
        { value: Math.round(totalBooks * 0.15), name: '文史哲类' },
        { value: Math.round(totalBooks * 0.1), name: '教育学习类' },
        { value: Math.round(totalBooks * 0.1), name: '艺术体育类' },
        { value: Math.round(totalBooks * 0.05), name: '理工科技类' },
        { value: Math.round(totalBooks * 0.05), name: '工程技术类' },
        { value: Math.round(totalBooks * 0.02), name: '医药生活类' },
        { value: Math.round(totalBooks * 0.02), name: '农业交通类' },
        { value: Math.round(totalBooks * 0.01), name: '综合类' }
      ];
    }
  }
  
  return {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c}' // 只显示名称和整数数值
    },
    legend: {
      bottom: '5%', // 将图例移到下方
      left: 'center',
      orient: 'horizontal',
      textStyle: {
        fontSize: 12 // 减小字体大小
      },
      formatter: function(name) {
        // 简化图例显示
        return name;
      }
    },
    series: [
      {
        name: '图书分类',
        type: 'pie',
        radius: ['30%', '60%'], // 调整饼图大小，留出更多空间
        center: ['50%', '40%'], // 调整饼图位置
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: false,
          position: 'center'
        },
        emphasis: {
          label: {
            show: true,
            fontSize: '18',
            fontWeight: 'bold'
          }
        },
        labelLine: {
          show: false
        },
        data: categoryData
      }
    ]
  };
});

// 热门图书图配置
const popularBooksOption = computed(() => {
  // 从热门图书数据中提取书名和借阅次数
  const popularBooks = stats.value.popularBooks || [];
  const bookTitles = popularBooks.map(book => book.book?.title || '未知书名');
  // 使用实际的借阅次数
  const borrowCounts = popularBooks.map(book => book.borrowCount || 0);
  
  // 计算最大借阅次数，用于设置y轴最大值
  const maxBorrowCount = Math.max(...borrowCounts, 10);
  
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    xAxis: {
      type: 'category',
      data: bookTitles,
      axisLabel: {
        rotate: 45
      }
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: maxBorrowCount + 5 // 留出一些空间
    },
    series: [
      {
        data: borrowCounts,
        type: 'bar',
        showBackground: true,
        backgroundStyle: {
          color: 'rgba(180, 180, 180, 0.2)'
        }
      }
    ]
  };
});

// 获取统计数据
const fetchStatistics = async () => {
  try {
    loading.value = true;
    
    // 获取仪表盘数据
    const dashboardResponse = await getDashboardData();
    stats.value = dashboardResponse;
    
    // 获取借阅统计数据
    const statsResponse = await getBorrowStatistics();
    stats.value.borrowStatistics = statsResponse.statistics || [];
    
    // 获取用户角色分布数据
    const roleDistributionResponse = await getUserRoleDistribution();
    stats.value.roleDistribution = roleDistributionResponse.roleDistribution || [];
    
    // 获取图书分类数据
    const categoriesResponse = await getBookCategories();
    stats.value.categories = categoriesResponse.categories || [];
    
    // 获取图书分类分布数据
    const categoryDistributionResponse = await getBookCategoryDistribution();
    stats.value.categoryDistribution = categoryDistributionResponse.categoryDistribution || [];
  } catch (error) {
    console.error('获取统计数据失败:', error);
    // 使用模拟数据
    stats.value = {
      totalBooks: 1234,
      totalUsers: 567,
      totalBorrows: 2345,
      todayBorrows: 45,
      popularBooks: [
        { book: { title: 'JavaScript高级程序设计' }, borrowCount: 5 },
        { book: { title: 'React设计模式与最佳实践' }, borrowCount: 5 },
        { book: { title: 'Python编程：从入门到实践' }, borrowCount: 5 },
        { book: { title: '算法导论' }, borrowCount: 5 },
        { book: { title: '设计模式' }, borrowCount: 5 }
      ],
      borrowStatistics: [],
      roleDistribution: [
        { role: 'student', count: 397 },
        { role: 'teacher', count: 142 },
        { role: 'admin', count: 1 }
      ],
      categories: [
        { id: '1', name: '思想政治类', description: '思想政治教育相关图书' },
        { id: '2', name: '经济管理类', description: '经济管理相关图书' },
        { id: '3', name: '文史哲类', description: '文学、历史、哲学相关图书' },
        { id: '4', name: '教育学习类', description: '教育学习相关图书' },
        { id: '5', name: '艺术体育类', description: '艺术、体育相关图书' },
        { id: '6', name: '理工科技类', description: '理工科科技相关图书' },
        { id: '7', name: '工程技术类', description: '工程技术相关图书' },
        { id: '8', name: '医药生活类', description: '医药、生活相关图书' },
        { id: '9', name: '农业交通类', description: '农业、交通相关图书' },
        { id: '10', name: '综合类', description: '其他综合类图书' }
      ],
      categoryDistribution: [
        { id: '1', name: '思想政治类', bookCount: 370 },
        { id: '2', name: '经济管理类', bookCount: 247 },
        { id: '3', name: '文史哲类', bookCount: 185 },
        { id: '4', name: '教育学习类', bookCount: 123 },
        { id: '5', name: '艺术体育类', bookCount: 123 },
        { id: '6', name: '理工科技类', bookCount: 62 },
        { id: '7', name: '工程技术类', bookCount: 62 },
        { id: '8', name: '医药生活类', bookCount: 25 },
        { id: '9', name: '农业交通类', bookCount: 25 },
        { id: '10', name: '综合类', bookCount: 12 }
      ]
    };
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchStatistics();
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

/* 统计卡片 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 32px;
  margin-bottom: 30px;
  overflow-x: auto;
  padding-bottom: 10px;
}

.stat-card {
  background-color: white;
  padding: 40px 32px;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  text-align: center;
  transition: all 0.3s;
  border: 1px solid #ebeef5;
}

.stat-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  border-color: #dcdfe6;
}

.stat-icon {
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

.stat-card:hover .stat-icon {
  transform: scale(1.05);
  background-color: #ecf5ff;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
}

.stat-label {
  font-size: 15px;
  color: #606266;
  line-height: 1.6;
}

/* 图表区域 */
.charts-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.chart-card {
  background-color: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.chart-card h3 {
  font-size: 18px;
  color: #303133;
  margin-bottom: 20px;
}

.chart-container {
  height: 300px;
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

.dark-mode .chart-card {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .chart-card h3 {
  color: #ffffff;
}

/* 热门图书列表样式 */
.popular-books-list {
  max-height: 300px;
  overflow-y: auto;
}

.popular-book-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  border-bottom: 1px solid #f0f0f0;
  transition: background-color 0.3s;
}

.popular-book-item:hover {
  background-color: #f9f9f9;
}

.popular-book-item:last-child {
  border-bottom: none;
}

.book-info h4 {
  margin: 0 0 5px 0;
  font-size: 16px;
  color: #303133;
  font-weight: 500;
}

.book-info p {
  margin: 0;
  font-size: 14px;
  color: #909399;
}

.borrow-count {
  font-size: 18px;
  font-weight: 600;
  color: #409eff;
}

.empty-books {
  text-align: center;
  padding: 60px 20px;
  color: #909399;
  font-size: 16px;
}

/* 深色模式下的热门图书样式 */
.dark-mode .popular-book-item {
  border-bottom: 1px solid #4a4a4a;
}

.dark-mode .popular-book-item:hover {
  background-color: #4a4a4a;
}

.dark-mode .book-info h4 {
  color: #ffffff;
}

.dark-mode .book-info p {
  color: #c0c4cc;
}

.dark-mode .borrow-count {
  color: #66b1ff;
}

.dark-mode .empty-books {
  color: #c0c4cc;
}

/* 响应式设计 */
@media (max-width: 992px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 24px;
  }
  
  .admin-content {
    padding: 15px;
  }
  
  .stat-card {
    padding: 32px 24px;
  }
  
  .stat-icon {
    font-size: 56px;
    width: 90px;
    height: 90px;
  }
  
  .stat-value {
    font-size: 24px;
  }
}

@media (max-width: 480px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .stat-card {
    padding: 28px 20px;
  }
  
  .stat-icon {
    font-size: 48px;
    width: 80px;
    height: 80px;
  }
  
  .stat-value {
    font-size: 32px;
  }
  
  .admin-content {
    padding: 15px;
  }
}
</style>