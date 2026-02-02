<template>
  <div class="admin-container">
    <!-- 导航栏 -->
    <AdminNavbar />
    
    <!-- 座位预约管理内容 -->
    <section class="admin-content">
      <div class="container">
        <h2>座位预约管理</h2>
        
        <!-- 搜索和筛选 -->
        <div class="search-filter">
          <div class="filter-form">
            <input 
              type="date" 
              v-model="filter.date" 
              class="filter-input" 
              :min="today"
              :max="maxDateStr"
              @change="fetchReservations"
            >
            
            <select v-model="filter.timeSlot" class="filter-select" @change="fetchReservations">
              <option value="">所有时间段</option>
              <option value="morning">上午 (8:00-12:00)</option>
              <option value="afternoon">下午 (14:00-18:00)</option>
              <option value="evening">晚上 (19:00-22:00)</option>
            </select>
            
            <select v-model="filter.floor" class="filter-select" @change="fetchReservations">
              <option value="">所有楼层</option>
              <option v-for="floor in floors" :key="floor" :value="floor">{{ floor }}楼</option>
            </select>
            
            <select v-model="filter.status" class="filter-select" @change="fetchReservations">
              <option value="">所有状态</option>
              <option value="pending">待使用</option>
              <option value="used">已使用</option>
              <option value="canceled">已取消</option>
              <option value="expired">已逾期</option>
              <option value="available">可预约</option>
            </select>
            
            <button class="search-btn" @click="fetchReservations">搜索</button>
          </div>
        </div>
        
        <!-- 座位预约列表 -->
        <div class="reservations-table-container">
          <table class="reservations-table">
            <thead>
              <tr>
                <th style="width: 80px;">ID</th>
                <th style="width: 100px;">座位号</th>
                <th style="width: 100px;">楼层</th>
                <th style="width: 120px;">日期</th>
                <th style="width: 150px;">时间段</th>
                <th style="width: 150px;">预约人</th>
                <th style="width: 120px;">状态</th>
                <th style="width: 180px;">预约时间</th>
                <th style="width: 200px;">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="reservation in reservations" :key="reservation.id || `seat-${reservation.seatId}`" class="table-row">
                <td>{{ reservation.id || '-' }}</td>
                <td>{{ reservation.seat.seatNumber }}</td>
                <td>{{ reservation.seat.floor }}楼</td>
                <td>{{ formatDate(reservation.date) }}</td>
                <td>{{ getTimeSlotText(reservation.timeSlot) }}</td>
                <td>{{ reservation.user ? `${reservation.user.realName} (${reservation.user.username})` : '无人预约' }}</td>
                <td>
                  <span class="status-badge" :class="reservation.status">
                    {{ getStatusText(reservation.status) }}
                  </span>
                </td>
                <td>{{ reservation.createdAt ? formatDateTime(reservation.createdAt) : '-' }}</td>
                <td class="action-buttons">
                  <!-- 只有有预约ID且状态为pending的预约才能被撤销 -->
                  <button 
                    v-if="reservation.id && reservation.status === 'pending'" 
                    class="cancel-btn" 
                    @click="handleCancelReservation(reservation)"
                  >
                    撤销预约
                  </button>
                  <span v-else class="no-action">-</span>
                </td>
              </tr>
            </tbody>
          </table>
          
          <!-- 加载状态 -->
          <div v-if="loading" class="loading">加载中...</div>
          
          <!-- 空数据提示 -->
          <div v-else-if="reservations.length === 0" class="empty">暂无座位预约数据</div>
        </div>
        
        <!-- 分页 -->
        <div class="pagination" v-if="!loading && reservations.length > 0">
          <button class="page-btn" :disabled="currentPage === 1" @click="changePage(currentPage - 1)">上一页</button>
          <span class="page-info">{{ currentPage }} / {{ totalPages }}</span>
          <button class="page-btn" :disabled="currentPage === totalPages" @click="changePage(currentPage + 1)">下一页</button>
        </div>
      </div>
    </section>
    
    <!-- 页脚 -->
    <Footer />
    
    <!-- 撤销预约模态框 -->
    <Modal 
      v-if="showCancelModal" 
      :title="'撤销预约确认'" 
      :show="showCancelModal" 
      @close="closeCancelModal"
      @cancel="closeCancelModal"
      @confirm="confirmCancelReservation"
      size="small"
    >
      <div class="modal-content">
        <p>您确定要撤销座位 {{ selectedReservation.seat.seatNumber }}（{{ selectedReservation.seat.floor }}楼）在 {{ formatDate(selectedReservation.date) }} {{ getTimeSlotText(selectedReservation.timeSlot) }} 的预约吗？</p>
        <div class="reason-input">
          <label for="cancel-reason">撤销原因：</label>
          <textarea 
            id="cancel-reason" 
            v-model="cancelReason" 
            rows="3" 
            placeholder="请输入撤销原因"
            required
          ></textarea>
        </div>
      </div>
    </Modal>
    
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
import { ref, onMounted } from 'vue';
import AdminNavbar from '../../components/AdminNavbar.vue';
import Footer from '../../components/Footer.vue';
import Modal from '../../components/Modal.vue';
import api from '../../utils/api';

// 预约列表数据
const reservations = ref([]);
const loading = ref(false);
const currentPage = ref(1);
const totalPages = ref(1);

// 楼层列表
const floors = ref([1, 2, 3, 4, 5]);

// 今天和明天的日期，用于日期选择器
const today = new Date().toISOString().split('T')[0];
const maxDate = new Date();
maxDate.setDate(maxDate.getDate() + 1);
const maxDateStr = maxDate.toISOString().split('T')[0];

// 筛选条件
const filter = ref({
  date: today,
  timeSlot: 'morning',
  floor: '',
  status: ''
});

// 撤销预约相关
const showCancelModal = ref(false);
const selectedReservation = ref(null);
const cancelReason = ref('');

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

// 获取所有座位预约
const fetchReservations = async () => {
  try {
    loading.value = true;
    
    const params = {
      limit: 20,
      page: currentPage.value
    };
    
    // 添加筛选参数
    if (filter.value.date) params.date = filter.value.date;
    if (filter.value.timeSlot) params.timeSlot = filter.value.timeSlot;
    if (filter.value.floor) params.floor = filter.value.floor;
    
    const response = await api.get('/seats/admin/reservations', { params });
    
    // 处理API响应
    if (response.data) {
      reservations.value = response.data.data || response.data.items || [];
      totalPages.value = response.data.totalPages || 1;
      currentPage.value = response.data.currentPage || 1;
    } else {
      reservations.value = [];
      totalPages.value = 1;
      currentPage.value = 1;
    }
  } catch (error) {
    console.error('获取座位预约失败:', error);
    reservations.value = [];
    if (window.showModal) {
      window.showModal('错误', '获取座位预约失败，请稍后重试');
    } else {
      alert('获取座位预约失败，请稍后重试');
    }
  } finally {
    loading.value = false;
  }
};

// 处理撤销预约
const handleCancelReservation = (reservation) => {
  selectedReservation.value = reservation;
  cancelReason.value = '';
  showCancelModal.value = true;
};

// 关闭撤销预约模态框
const closeCancelModal = () => {
  showCancelModal.value = false;
  selectedReservation.value = null;
  cancelReason.value = '';
};

// 确认撤销预约
const confirmCancelReservation = async () => {
  if (!cancelReason.value.trim()) {
    alert('请输入撤销原因');
    return;
  }
  
  try {
    loading.value = true;
    
    await api.delete(`/api/seats/admin/reservations/${selectedReservation.value.id}`, {
      data: { reason: cancelReason.value }
    });
    
    // 刷新数据
    await fetchReservations();
    
    if (window.showModal) {
      window.showModal('成功', '撤销预约成功');
    } else {
      alert('撤销预约成功');
    }
    
    closeCancelModal();
  } catch (error) {
    console.error('撤销预约失败:', error);
    if (window.showModal) {
      window.showModal('错误', '撤销预约失败，请稍后重试');
    } else {
      alert('撤销预约失败，请稍后重试');
    }
  } finally {
    loading.value = false;
  }
};

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString();
};

// 格式化日期时间
const formatDateTime = (dateTimeString) => {
  if (!dateTimeString) return '';
  const dateTime = new Date(dateTimeString);
  return dateTime.toLocaleString();
};

// 获取时间段文本
const getTimeSlotText = (timeSlot) => {
  const timeSlotMap = {
    morning: '上午 (8:00-12:00)',
    afternoon: '下午 (14:00-18:00)',
    evening: '晚上 (19:00-22:00)'
  };
  return timeSlotMap[timeSlot] || timeSlot;
};

// 获取状态文本
const getStatusText = (status) => {
  const statusMap = {
    pending: '待使用',
    used: '已使用',
    canceled: '已取消',
    expired: '已逾期',
    available: '可预约'
  };
  return statusMap[status] || status;
};

// 切换页码
const changePage = (page) => {
  currentPage.value = page;
  fetchReservations();
};

// 初始化
onMounted(() => {
  fetchReservations();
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

.filter-select, .filter-input {
  padding: 12px 15px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  font-size: 14px;
  min-width: 160px;
  transition: all 0.3s;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.filter-input {
  min-width: 200px;
}

.filter-select:focus, .filter-input:focus {
  outline: none;
  border-color: #67c23a;
  box-shadow: 0 0 0 3px rgba(103, 194, 58, 0.1);
  transform: translateY(-1px);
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

/* 预约列表 */
.reservations-table-container {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  overflow-x: auto;
  margin-bottom: 25px;
  transition: box-shadow 0.3s;
}

.reservations-table-container:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.reservations-table {
  width: 100%;
  border-collapse: collapse;
}

.reservations-table th, .reservations-table td {
  padding: 15px;
  text-align: left;
  border-bottom: 1px solid #ebeef5;
  transition: all 0.3s;
}

.reservations-table th {
  background-color: #fafafa;
  font-weight: 600;
  color: #303133;
  font-size: 14px;
  position: sticky;
  top: 0;
  z-index: 10;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.reservations-table td {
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

.status-badge.pending {
  background-color: #f0f9eb;
  color: #67c23a;
  border-color: #c3e6cb;
}

.status-badge.used {
  background-color: #d4edda;
  color: #155724;
  border-color: #c3e6cb;
}

.status-badge.canceled {
  background-color: #fef0f0;
  color: #f56c6c;
  border-color: #f8d7da;
}

.status-badge.expired {
  background-color: #fff3cd;
  color: #856404;
  border-color: #ffeeba;
}

.status-badge.available {
  background-color: #ecf5ff;
  color: #409eff;
  border-color: #90caf9;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-start;
}

.cancel-btn {
  padding: 8px 16px;
  background-color: #f56c6c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(245, 108, 108, 0.3);
  min-width: 100px;
}

.cancel-btn:hover {
  background-color: #f78989;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(245, 108, 108, 0.4);
}

.no-action {
  color: #909399;
  font-style: italic;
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

/* 模态框内容 */
.modal-content {
  padding: 20px 0;
}

.modal-content p {
  margin-bottom: 20px;
  line-height: 1.6;
}

.reason-input {
  margin-top: 20px;
}

.reason-input label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #303133;
}

.reason-input textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  font-size: 14px;
  resize: vertical;
  min-height: 80px;
  font-family: inherit;
  transition: all 0.3s;
}

.reason-input textarea:focus {
  outline: none;
  border-color: #67c23a;
  box-shadow: 0 0 0 3px rgba(103, 194, 58, 0.1);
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

.dark-mode .filter-select, .dark-mode .filter-input {
  background-color: #4a4a4a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .filter-select:focus, .dark-mode .filter-input:focus {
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

.dark-mode .reservations-table-container {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .reservations-table th {
  background-color: #4a4a4a;
  color: #ffffff;
}

.dark-mode .reservations-table td {
  color: #c0c4cc;
  border-bottom-color: #4a4a4a;
}

.dark-mode .table-row:hover {
  background-color: #2b3a23;
}

.dark-mode .status-badge.pending {
  background-color: #2b3a23;
  color: #85ce61;
  border-color: #3a4a33;
}

.dark-mode .status-badge.used {
  background-color: #153a20;
  color: #85ce61;
  border-color: #2b3a23;
}

.dark-mode .status-badge.canceled {
  background-color: #3a2323;
  color: #f56c6c;
  border-color: #4a3333;
}

.dark-mode .status-badge.expired {
  background-color: #3a3020;
  color: #e0a800;
  border-color: #4a3a23;
}

.dark-mode .status-badge.available {
  background-color: #232a3a;
  color: #66b1ff;
  border-color: #334a6a;
}

.dark-mode .cancel-btn {
  background-color: #f56c6c;
  border-color: #f56c6c;
  color: white;
}

.dark-mode .cancel-btn:hover {
  background-color: #f78989;
  border-color: #f78989;
}

.dark-mode .no-action {
  color: #909399;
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

.dark-mode .modal-content p {
  color: #c0c4cc;
}

.dark-mode .reason-input label {
  color: #c0c4cc;
}

.dark-mode .reason-input textarea {
  background-color: #4a4a4a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .reason-input textarea:focus {
  border-color: #85ce61;
  box-shadow: 0 0 0 3px rgba(133, 206, 97, 0.2);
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
  
  .filter-select, .filter-input {
    min-width: auto;
  }
  
  .reservations-table {
    font-size: 12px;
  }
  
  .reservations-table th, .reservations-table td {
    padding: 10px;
  }
  
  .action-buttons {
    justify-content: flex-start;
  }
  
  .cancel-btn {
    min-width: 80px;
    padding: 6px 12px;
    font-size: 12px;
  }
}
</style>