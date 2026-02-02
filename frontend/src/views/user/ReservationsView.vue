<template>
  <div class="reservations-container">
    <!-- 导航栏 -->
    <Navbar />
    
    <!-- 页面内容 -->
    <section class="reservations-section">
      <div class="container">
        <h2>我的预约</h2>
        
        <!-- 我的座位预约 -->
        <div class="reservations-list">
          <h3>座位预约</h3>
          <div v-if="seatReservations.length === 0" class="empty-message">暂无座位预约</div>
          <div v-else class="reservation-items">
            <div class="reservation-item" v-for="reservation in seatReservations" :key="reservation.id">
              <div class="reservation-info">
                <h4>座位 {{ reservation.seat?.seatNumber || reservation.seatNumber }}</h4>
                <p>{{ reservation.date }} {{ reservation.timeSlotText }}</p>
                <p class="reservation-status" :class="reservation.status">
                  {{ reservation.status === 'pending' ? '待使用' : reservation.status === 'used' ? '已使用' : '已取消' }}
                </p>
              </div>
              <div class="reservation-actions">
                <button 
                  v-if="reservation.status === 'pending'" 
                  class="cancel-btn" 
                  @click="cancelSeatReservation(reservation.id)"
                >
                  取消预约
                </button>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 我的图书预约 -->
        <div class="reservations-list">
          <h3>图书预约</h3>
          <div v-if="bookReservations.length === 0" class="empty-message">暂无图书预约</div>
          <div v-else class="reservation-items">
            <div class="reservation-item" v-for="reservation in bookReservations" :key="reservation.id">
              <div class="reservation-info">
                <h4>{{ reservation.book?.title || reservation.bookTitle }}</h4>
                <p>预约日期: {{ reservation.reservationDate }}</p>
                <p>预约状态: {{ getReservationStatusText(reservation.status) }}</p>
                <p v-if="reservation.status === 'overdue'" class="overdue-warning">预约已逾期</p>
              </div>
              <div class="reservation-actions">
                <button 
                  v-if="reservation.status === 'pending'" 
                  class="cancel-btn" 
                  @click="cancelBookReservation(reservation.id)"
                >
                  取消预约
                </button>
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
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import Navbar from '../../components/Navbar.vue';
import Modal from '../../components/Modal.vue';
import { getUserSeatReservations, cancelSeatReservation as apiCancelSeatReservation } from '../../api/seatApi';
import { getUserBookReservations, cancelBookReservation as apiCancelBookReservation } from '../../api/bookApi';

// 座位预约数据
const seatReservations = ref([]);
// 图书预约数据
const bookReservations = ref([]);
// 加载状态
const loading = ref(false);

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

// 获取用户的座位预约
const fetchSeatReservations = async () => {
  try {
    loading.value = true;
    const response = await getUserSeatReservations();
    const reservations = response.reservations || response || [];
    
    // 转换时间段文本
    seatReservations.value = reservations.map(reservation => {
      return {
        ...reservation,
        timeSlotText: {
          morning: '上午 (8:00-12:00)',
          afternoon: '下午 (14:00-18:00)',
          evening: '晚上 (19:00-22:00)'
        }[reservation.timeSlot] || reservation.timeSlot
      };
    });
  } catch (error) {
    console.error('获取座位预约失败:', error);
    seatReservations.value = [];
  } finally {
    loading.value = false;
  }
};

// 获取用户的图书预约
const fetchBookReservations = async () => {
  try {
    loading.value = true;
    const response = await getUserBookReservations();
    const reservations = response.reservations || response || [];
    
    // 检查预约是否逾期
    const now = new Date();
    bookReservations.value = reservations
      .map(reservation => {
        // 检查是否超过过期日期
        if (reservation.expireDate && new Date(reservation.expireDate) < now && reservation.status === 'pending') {
          return { ...reservation, status: 'overdue' };
        }
        return reservation;
      })
      .filter(reservation => reservation.status !== 'cancelled'); // 过滤掉已取消的预约
  } catch (error) {
    console.error('获取图书预约失败:', error);
    bookReservations.value = [];
  } finally {
    loading.value = false;
  }
};

// 获取预约状态文本
const getReservationStatusText = (status) => {
  const statusMap = {
    pending: '待取书',
    available: '图书可借',
    borrowed: '已借阅',
    cancelled: '已取消',
    completed: '已完成',
    overdue: '已逾期'
  };
  return statusMap[status] || status;
};

// 取消座位预约
const cancelSeatReservation = async (reservationId) => {
  const reservation = seatReservations.value.find(r => r.id === reservationId);
  const seatNumber = reservation?.seat?.seatNumber || reservation?.seatNumber || '未知';
  
  showConfirm(
    '取消座位预约确认',
    `您确定要取消座位 ${seatNumber} 的预约吗？此操作不可恢复。`,
    async (id) => {
      try {
        await apiCancelSeatReservation(id);
        if (window.showModal) {
          window.showModal('成功', '座位预约已取消');
        } else {
          alert('座位预约已取消');
        }
        fetchSeatReservations();
      } catch (error) {
        console.error('取消座位预约失败:', error);
        const errorMsg = error.response?.data?.message || '取消座位预约失败，请稍后重试';
        if (window.showModal) {
          window.showModal('错误', errorMsg);
        } else {
          alert(errorMsg);
        }
      }
    },
    reservationId
  );
};

// 取消图书预约
const cancelBookReservation = async (reservationId) => {
  const reservation = bookReservations.value.find(r => r.id === reservationId);
  const bookTitle = reservation?.book?.title || reservation?.bookTitle || '未知图书';
  
  showConfirm(
    '取消图书预约确认',
    `您确定要取消《${bookTitle}》的预约吗？此操作不可恢复。`,
    async (id) => {
      try {
        await apiCancelBookReservation(id);
        if (window.showModal) {
          window.showModal('成功', '图书预约已取消');
        } else {
          alert('图书预约已取消');
        }
        // 立即从本地状态中移除该预约
        bookReservations.value = bookReservations.value.filter(r => r.id !== id);
      } catch (error) {
        console.error('取消图书预约失败:', error);
        const errorMsg = error.response?.data?.message || '取消图书预约失败，请稍后重试';
        if (window.showModal) {
          window.showModal('错误', errorMsg);
        } else {
          alert(errorMsg);
        }
      }
    },
    reservationId
  );
};

// 初始化
onMounted(() => {
  fetchSeatReservations();
  fetchBookReservations();
});
</script>

<style scoped>
.reservations-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 页面内容 */
.reservations-section {
  padding: 30px 0;
  flex: 1;
  background-color: #f5f7fa;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.reservations-section h2 {
  font-size: 28px;
  color: #303133;
  margin-bottom: 30px;
  text-align: center;
}

/* 预约列表 */
.reservations-list {
  background-color: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.reservations-list h3 {
  font-size: 20px;
  color: #303133;
  margin: 0 0 20px 0;
  border-bottom: 2px solid #ecf5ff;
  padding-bottom: 10px;
}

.empty-message {
  text-align: center;
  padding: 50px;
  color: #909399;
  font-size: 16px;
}

.reservation-items {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
}

.reservation-item {
  background-color: #f5f7fa;
  padding: 20px;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 0.3s;
}

.reservation-item:hover {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.reservation-info h4 {
  margin: 0 0 10px 0;
  color: #303133;
  font-size: 18px;
}

.reservation-info p {
  margin: 5px 0;
  color: #606266;
  font-size: 14px;
}

.reservation-status {
  font-weight: 500;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  display: inline-block;
  margin-top: 10px;
}

.reservation-status.pending {
  background-color: #f0f9eb;
  color: #67c23a;
}

.reservation-status.used {
  background-color: #ecf5ff;
  color: #409eff;
}

.reservation-status.canceled {
  background-color: #fef0f0;
  color: #f56c6c;
}

.cancel-btn {
  padding: 8px 16px;
  background-color: #f56c6c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.cancel-btn:hover {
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
  margin: 0;
  opacity: 0.8;
}

/* 深色模式 */
.dark-mode .reservations-section {
  background-color: #2c2c2c;
}

.dark-mode .reservations-section h2 {
  color: #ffffff;
}

.dark-mode .reservations-list {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .reservations-list h3 {
  color: #ffffff;
  border-bottom-color: #4a4a4a;
}

.dark-mode .empty-message {
  color: #c0c4cc;
}

.dark-mode .reservation-item {
  background-color: #4a4a4a;
}

.dark-mode .reservation-info h4 {
  color: #ffffff;
}

.dark-mode .reservation-info p {
  color: #c0c4cc;
}

.dark-mode .reservation-status.pending {
  background-color: #2b3a23;
  color: #85ce61;
}

.dark-mode .reservation-status.used {
  background-color: #232a3a;
  color: #66b1ff;
}

.dark-mode .reservation-status.canceled {
  background-color: #3a2323;
  color: #f56c6c;
}

.overdue-warning {
  color: #f56c6c;
  font-weight: 500;
  margin-top: 5px;
}

.dark-mode .overdue-warning {
  color: #f56c6c;
}

.dark-mode .cancel-btn {
  background-color: #f56c6c;
}

.dark-mode .cancel-btn:hover {
  background-color: #f78989;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .reservations-section {
    padding: 20px 0;
  }
  
  .container {
    padding: 0 15px;
  }
  
  .reservation-items {
    grid-template-columns: 1fr;
  }
  
  .reservation-item {
    flex-direction: column;
    align-items: stretch;
    gap: 15px;
  }
  
  .reservation-actions {
    justify-content: flex-end;
  }
}
</style>