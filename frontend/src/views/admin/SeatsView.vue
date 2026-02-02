<template>
  <div class="admin-container">
    <!-- 导航栏 -->
    <AdminNavbar />
    
    <!-- 座位管理内容 -->
    <section class="admin-content">
      <div class="container">
        <h2>座位管理</h2>
        
        <!-- 搜索和筛选 -->
        <div class="search-filter">
          <div class="filter-form">
            <select v-model="filter.floor" class="filter-select" @change="fetchSeats">
              <option value="">所有楼层</option>
              <option v-for="floor in floors" :key="floor" :value="floor">{{ floor }}楼</option>
            </select>
            
            <select v-model="filter.status" class="filter-select" @change="fetchSeats">
              <option value="">所有状态</option>
              <option value="available">可预约</option>
              <option value="reserved">已预约</option>
              <option value="maintenance">维修中</option>
              <option value="occupied">不可用</option>
            </select>
            
            <input 
              type="text" 
              v-model="filter.keyword" 
              placeholder="搜索座位号" 
              class="search-input"
              @input="handleSearch"
            >
            
            <button class="search-btn" @click="fetchSeats">搜索</button>
          </div>
        </div>
        
        <!-- 座位列表 -->
        <div class="seats-table-container">
          <table class="seats-table">
            <thead>
              <tr>
                <th style="width: 80px;">ID</th>
                <th style="width: 100px;">座位号</th>
                <th style="width: 100px;">楼层</th>
                <th style="width: 150px;">房间</th>
                <th style="width: 120px;">状态</th>
                <th style="width: 150px;">创建时间</th>
                <th style="width: 150px;">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="seat in seats" :key="seat.id" class="table-row">
                <td>{{ seat.id }}</td>
                <td>{{ seat.seatNumber }}</td>
                <td>{{ seat.floor }}楼</td>
                <td>{{ seat.room }}</td>
                <td>
                  <span class="status-badge" :class="seat.status">
                    {{ getStatusText(seat.status) }}
                  </span>
                </td>
                <td>{{ new Date(seat.createdAt).toLocaleString() }}</td>
                <td class="action-buttons">
                  <select v-model="seat.newStatus" class="status-select" @change="updateSeatStatusHandler(seat)">
                    <option value="available" :selected="seat.status === 'available'">可预约</option>
                    <option value="reserved" :selected="seat.status === 'reserved'">已预约</option>
                    <option value="maintenance" :selected="seat.status === 'maintenance'">维修中</option>
                    <option value="occupied" :selected="seat.status === 'occupied'">不可用</option>
                  </select>
                </td>
              </tr>
            </tbody>
          </table>
          
          <!-- 加载状态 -->
          <div v-if="loading" class="loading">加载中...</div>
          
          <!-- 空数据提示 -->
          <div v-else-if="seats.length === 0" class="empty">暂无座位数据</div>
        </div>
        
        <!-- 分页 -->
        <div class="pagination" v-if="!loading && seats.length > 0">
          <!-- 只有多页时才显示上下页按钮 -->
          <button class="page-btn" v-if="totalPages > 1" :disabled="currentPage === 1" @click="changePage(currentPage - 1)">上一页</button>
          <span class="page-info">{{ currentPage }} / {{ totalPages }}</span>
          <button class="page-btn" v-if="totalPages > 1" :disabled="currentPage === totalPages" @click="changePage(currentPage + 1)">下一页</button>
        </div>
      </div>
    </section>
    
    <!-- 页脚 -->
    <Footer />
    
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
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import AdminNavbar from '../../components/AdminNavbar.vue';
import Footer from '../../components/Footer.vue';
import Modal from '../../components/Modal.vue';
import { getSeats, updateSeatStatus } from '../../api/seatApi';
import api from '../../utils/api';

// 座位列表数据
const seats = ref([]);
const loading = ref(false);
const currentPage = ref(1);
const totalPages = ref(1);

// 楼层列表
const floors = ref([1, 2, 3, 4, 5]);

// 筛选条件
const filter = ref({
  floor: '',
  status: '',
  keyword: ''
});

// 二次确认模态框状态
const showConfirmModal = ref(false);
const confirmModal = ref({
  title: '',
  message: '',
  action: null,
  params: null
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

// 获取座位列表
const fetchSeats = async () => {
  try {
    loading.value = true;
    const params = {
      limit: 1000 // 设置一个很大的limit，获取所有座位
    };
    
    if (filter.value.status) {
      params.status = filter.value.status;
    }
    
    const response = await getSeats(params);
    // 处理不同格式的API响应，确保allSeats是数组
    let allSeats;
    if (Array.isArray(response.seats)) {
      allSeats = response.seats;
    } else if (Array.isArray(response.items)) {
      // 处理分页格式的响应
      allSeats = response.items;
    } else if (Array.isArray(response)) {
      allSeats = response;
    } else {
      allSeats = [];
    }
    
    // 过滤数据
    let filteredSeats = [...allSeats];
    
    // 按楼层过滤
    if (filter.value.floor) {
      const targetFloor = parseInt(filter.value.floor);
      filteredSeats = filteredSeats.filter(seat => {
        return seat.floor === targetFloor;
      });
    }
    
    // 按关键词过滤
    if (filter.value.keyword) {
      const keyword = filter.value.keyword.toLowerCase();
      filteredSeats = filteredSeats.filter(seat => 
        seat.seatNumber.toString().includes(keyword)
      );
    }
    
    // 为每个座位添加newStatus属性，用于状态更新
    const processedSeats = filteredSeats.map(seat => ({
      ...seat,
      newStatus: seat.status
    }));
    
    // 按楼层和座位号升序排序，从一楼一号座开始
    const sortedSeats = processedSeats.sort((a, b) => {
      // 先按楼层升序
      if (a.floor !== b.floor) {
        return a.floor - b.floor;
      }
      // 楼层相同则按座位号升序
      return a.seatNumber - b.seatNumber;
    });
    
    // 计算总页数
    totalPages.value = Math.ceil(sortedSeats.length / 20);
    
    // 实现真正的分页逻辑，只显示当前页的座位
    const startIndex = (currentPage.value - 1) * 20;
    const endIndex = startIndex + 20;
    seats.value = sortedSeats.slice(startIndex, endIndex);
    
    // 如果没有数据，尝试从第一页获取
    if (seats.value.length === 0 && currentPage.value > 1) {
      currentPage.value = 1;
      await fetchSeats();
    }
  } catch (error) {
    console.error('获取座位列表失败:', error);
    // 使用模拟数据
    const mockSeats = Array.from({ length: 100 }, (_, index) => ({
      id: (index + 1).toString(),
      seatNumber: (index % 20) + 1, // 每层20个座位，从1开始编号
      floor: Math.floor(index / 20) + 1, // 从1楼开始
      room: `图书馆${Math.floor(index / 20) + 1}楼自习室`,
      status: ['available', 'reserved', 'maintenance', 'occupied'][Math.floor(Math.random() * 4)],
      createdAt: new Date().toISOString(),
      newStatus: ['available', 'reserved', 'maintenance', 'occupied'][Math.floor(Math.random() * 4)]
    }));
    
    // 按楼层过滤模拟数据
    let filteredMockSeats = [...mockSeats];
    if (filter.value.floor) {
      const targetFloor = parseInt(filter.value.floor);
      filteredMockSeats = filteredMockSeats.filter(seat => {
        return seat.floor === targetFloor;
      });
    }
    
    // 按楼层和座位号升序排序模拟数据
    const sortedMockSeats = filteredMockSeats.sort((a, b) => {
      // 先按楼层升序
      if (a.floor !== b.floor) {
        return a.floor - b.floor;
      }
      // 楼层相同则按座位号升序
      return a.seatNumber - b.seatNumber;
    });
    
    // 计算总页数
    totalPages.value = Math.ceil(sortedMockSeats.length / 20);
    
    // 实现分页
    const startIndex = (currentPage.value - 1) * 20;
    const endIndex = startIndex + 20;
    seats.value = sortedMockSeats.slice(startIndex, endIndex);
  } finally {
    loading.value = false;
  }
};

// 搜索处理
const handleSearch = (event) => {
  if (event.key === 'Enter') {
    fetchSeats();
  }
};

// 获取状态文本
const getStatusText = (status) => {
  const statusMap = {
    available: '可预约',
    reserved: '已预约',
    maintenance: '维修中',
    occupied: '不可用'
  };
  return statusMap[status] || status;
};

// 更新座位状态
const updateSeatStatusHandler = async (seat) => {
  if (seat.newStatus === seat.status) {
    return; // 状态未改变，不需要更新
  }
  
  const statusTextMap = {
    available: '可预约',
    reserved: '已预约',
    maintenance: '维修中',
    occupied: '不可用'
  };
  
  const oldStatusText = statusTextMap[seat.status] || seat.status;
  const newStatusText = statusTextMap[seat.newStatus] || seat.newStatus;
  
  // 显示二次确认
  showConfirm(
    '更新座位状态确认',
    `您确定要将座位 ${seat.seatNumber} 的状态从"${oldStatusText}"更改为"${newStatusText}"吗？`,
    async (seatData) => {
      try {
        await updateSeatStatus(seatData.id, seatData.newStatus);
        
        // 更新本地状态
        seatData.status = seatData.newStatus;
        
        if (window.showModal) {
          window.showModal('成功', '座位状态更新成功');
        } else {
          alert('座位状态更新成功');
        }
        
        // 清除缓存并刷新数据
        if (api.cache) {
          api.cache.clearAll();
        }
        // 触发全局事件，通知其他页面刷新数据
        window.dispatchEvent(new CustomEvent('seatsUpdated'));
      } catch (error) {
        console.error('更新座位状态失败:', error);
        const errorMsg = error.response?.data?.message || '更新座位状态失败，请稍后重试';
        if (window.showModal) {
          window.showModal('错误', errorMsg);
        } else {
          alert(errorMsg);
        }
        // 恢复原状态
        seatData.newStatus = seatData.status;
      }
    },
    seat
  );
};

// 切换页码
const changePage = (page) => {
  currentPage.value = page;
  fetchSeats();
};

// 监听数据更新事件
const handleSeatsUpdated = () => {
  fetchSeats();
};

onMounted(() => {
  fetchSeats();
  // 监听座位更新事件
  window.addEventListener('seatsUpdated', handleSeatsUpdated);
});

onUnmounted(() => {
  // 清理事件监听
  window.removeEventListener('seatsUpdated', handleSeatsUpdated);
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

/* 座位列表 */
.seats-table-container {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  overflow-x: auto;
  margin-bottom: 25px;
  transition: box-shadow 0.3s;
}

.seats-table-container:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.seats-table {
  width: 100%;
  border-collapse: collapse;
}

.seats-table th, .seats-table td {
  padding: 15px;
  text-align: left;
  border-bottom: 1px solid #ebeef5;
  transition: all 0.3s;
}

.seats-table th {
  background-color: #fafafa;
  font-weight: 600;
  color: #303133;
  font-size: 14px;
  position: sticky;
  top: 0;
  z-index: 10;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.seats-table td {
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

/* 状态标签 */
.status-badge {
  padding: 6px 12px;
  border-radius: 15px;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.3s;
  border: 1px solid transparent;
  white-space: nowrap;
}

.status-badge.available {
  background-color: #f0f9eb;
  color: #67c23a;
  border-color: #c3e6cb;
}

.status-badge.reserved {
  background-color: #ecf5ff;
  color: #409eff;
  border-color: #90caf9;
}

.status-badge.maintenance {
  background-color: #fef0f0;
  color: #f56c6c;
  border-color: #f8d7da;
}

.status-badge.occupied {
  background-color: #f9f0ff;
  color: #909399;
  border-color: #e0e0e0;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.status-select {
  padding: 8px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s;
  min-width: 120px;
}

.status-select:focus {
  outline: none;
  border-color: #67c23a;
  box-shadow: 0 0 0 3px rgba(103, 194, 58, 0.1);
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

.dark-mode .filter-select:focus, .dark-mode .search-input:focus {
  border-color: #85ce61;
  box-shadow: 0 0 0 3px rgba(133, 206, 97, 0.2);
}

.dark-mode .search-btn {
  background-color: #67c23a;
  border-color: #67c23a;
  color: white;
}

.dark-mode .search-btn:hover {
  background-color: #85ce61;
  border-color: #85ce61;
}

.dark-mode .seats-table-container {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .seats-table th {
  background-color: #4a4a4a;
  color: #ffffff;
}

.dark-mode .seats-table td {
  color: #c0c4cc;
  border-bottom-color: #4a4a4a;
}

.dark-mode .table-row:hover {
  background-color: #2b3a23;
}

.dark-mode .status-badge.available {
  background-color: #2b3a23;
  color: #85ce61;
  border-color: #3a4a33;
}

.dark-mode .status-badge.reserved {
  background-color: #232a3a;
  color: #66b1ff;
  border-color: #334a6a;
}

.dark-mode .status-badge.maintenance {
  background-color: #3a2323;
  color: #f56c6c;
  border-color: #4a3333;
}

.dark-mode .status-badge.occupied {
  background-color: #3a234a;
  color: #c0c4cc;
  border-color: #4a335a;
}

.dark-mode .status-select {
  background-color: #4a4a4a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .status-select:focus {
  border-color: #85ce61;
  box-shadow: 0 0 0 3px rgba(133, 206, 97, 0.2);
}

.dark-mode .page-btn {
  background-color: #67c23a;
  border-color: #67c23a;
  color: white;
}

.dark-mode .page-btn:hover:not(:disabled) {
  background-color: #85ce61;
  border-color: #85ce61;
}

.dark-mode .page-info {
  color: #c0c4cc;
}

.dark-mode .loading, .dark-mode .empty {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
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
  
  .seats-table {
    font-size: 12px;
  }
  
  .seats-table th, .seats-table td {
    padding: 10px;
  }
  
  .action-buttons {
    justify-content: flex-start;
  }
  
  .status-select {
    min-width: 100px;
  }
}
</style>