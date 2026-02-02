<template>
  <div class="seat-reservation-container">
    <!-- 导航栏 -->
    <Navbar />
    
    <!-- 座位预约区域 -->
    <section class="seat-reservation-section">
      <div class="container">
        <h2>座位预约</h2>
        
        <!-- 预约日期和时间段选择 -->
        <div class="reservation-filters">
          <div class="filter-row">
            <div class="filter-item">
              <label for="reservation-date">选择日期</label>
              <input 
                type="date" 
                id="reservation-date" 
                v-model="reservationForm.date"
                :min="today"
                :max="maxDateStr"
                @change="fetchSeats"
              >
            </div>
            <div class="filter-item">
              <label for="floor">选择楼层</label>
              <select id="floor" v-model="reservationForm.floor" @change="fetchSeats">
                <option v-for="floor in floors" :key="floor" :value="floor">{{ floor }}楼</option>
              </select>
            </div>
            <div class="filter-item">
              <label for="time-slot">选择时间段</label>
              <select id="time-slot" v-model="reservationForm.timeSlot" @change="fetchSeats">
                <option value="morning" :disabled="!availableTimeSlots.morning">上午 (8:00-12:00)</option>
                <option value="afternoon" :disabled="!availableTimeSlots.afternoon">下午 (14:00-18:00)</option>
                <option value="evening" :disabled="!availableTimeSlots.evening">晚上 (19:00-22:00)</option>
              </select>
            </div>
          </div>
        </div>
        
        <!-- 座位地图 -->
        <div class="seat-map-container">
          <div v-if="loading" class="loading">加载座位信息中...</div>
          <div v-else class="seat-map">
            <div class="room-info">
              <h3>图书馆{{ reservationForm.floor }}楼自习室</h3>
              <p>共 {{ seats.length }} 个座位，可用 {{ availableSeats }} 个</p>
            </div>
            <div class="seats-grid">
              <div 
                v-for="seat in seats" 
                :key="seat.id"
                class="seat-item"
                :class="{
                  'seat-available': seat.status === 'available',
                  'seat-reserved': seat.status === 'reserved',
                  'seat-occupied': seat.status === 'occupied'
                }"
                @click="handleSeatClick(seat)"
              >
                <div class="seat-number">{{ seat.seatNumber }}</div>
                <div class="seat-status">{{ seat.status === 'available' ? '可用' : seat.status === 'reserved' ? '已预约' : '已占用' }}</div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 我的预约 -->
        <div class="my-reservations">
          <h3>我的预约</h3>
          <div v-if="userReservations.length === 0" class="empty-reservations">暂无座位预约</div>
          <div v-else class="reservations-list">
            <div class="reservation-item" v-for="reservation in userReservations" :key="reservation.id">
              <div class="reservation-info">
                <h4>座位 {{ reservation.seat?.seatNumber || reservation.seatNumber || '未知' }}</h4>
                <p>{{ new Date(reservation.date).toLocaleDateString() }} {{ reservation.timeSlotText }}</p>
                <p class="reservation-status" :class="reservation.status">
                  {{ reservation.status === 'pending' ? '待使用' : reservation.status === 'used' ? '已使用' : reservation.status === 'cancelled' || reservation.status === 'canceled' ? '已取消' : reservation.status === 'no_signin' ? '未签到已取消' : reservation.status }}
                </p>
              </div>
              <div class="reservation-actions">
                <button 
                  v-if="reservation.status === 'pending' && canSignIn(reservation)" 
                  class="signin-btn" 
                  @click="handleSignIn(reservation.id)"
                >
                  签到
                </button>
                <button 
                  v-if="reservation.status === 'pending'" 
                  class="cancel-btn" 
                  @click="cancelReservation(reservation.id)"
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
import { ref, computed, onMounted, watch } from 'vue';
import Navbar from '../components/Navbar.vue';
import Modal from '../components/Modal.vue';
import { getSeats, reserveSeat, getUserSeatReservations, cancelSeatReservation, signInReservation } from '../api/seatApi';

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

// 今天的日期，格式为 YYYY-MM-DD
const today = new Date().toISOString().split('T')[0];
// 明天的日期，格式为 YYYY-MM-DD
const maxDate = new Date();
maxDate.setDate(maxDate.getDate() + 1);
const maxDateStr = maxDate.toISOString().split('T')[0];

// 预约表单
const reservationForm = ref({
  date: today,
  timeSlot: 'morning',
  floor: 1,
  seatId: ''
});

// 楼层列表
const floors = ref([1, 2, 3, 4, 5]);

// 座位数据
const seats = ref([]);
const loading = ref(false);

// 用户预约
const userReservations = ref([]);

// 计算可用座位数量
const availableSeats = computed(() => {
  return seats.value.filter(seat => seat.status === 'available').length;
});

// 计算可用的时间段
const availableTimeSlots = computed(() => {
  // 获取当前时间（小时）
  const now = new Date();
  const currentHour = now.getHours();
  const currentDate = now.toISOString().split('T')[0];
  const selectedDate = reservationForm.value.date;
  
  // 时间段配置
  const timeSlots = {
    morning: { start: 8, end: 12, text: '上午 (8:00-12:00)' },
    afternoon: { start: 14, end: 18, text: '下午 (14:00-18:00)' },
    evening: { start: 19, end: 22, text: '晚上 (19:00-22:00)' }
  };
  
  // 如果选择的是今天，根据当前时间判断可用时间段
  if (selectedDate === currentDate) {
    const available = {};
    
    // 只有当前时间小于时间段开始时间，该时间段才可用
    available.morning = currentHour < timeSlots.morning.start;
    available.afternoon = currentHour < timeSlots.afternoon.start;
    available.evening = currentHour < timeSlots.evening.start;
    
    return available;
  } else {
    // 如果选择的是明天或之后的日期，所有时间段都可用
    return {
      morning: true,
      afternoon: true,
      evening: true
    };
  }
});

// 确保选择的时间段是可用的
const ensureValidTimeSlot = () => {
  const slots = availableTimeSlots.value;
  const currentSlot = reservationForm.value.timeSlot;
  
  if (!slots[currentSlot]) {
    // 如果当前选择的时间段不可用，切换到第一个可用的时间段
    if (slots.morning) {
      reservationForm.value.timeSlot = 'morning';
    } else if (slots.afternoon) {
      reservationForm.value.timeSlot = 'afternoon';
    } else if (slots.evening) {
      reservationForm.value.timeSlot = 'evening';
    }
  }
};

// 获取座位列表
const fetchSeats = async () => {
  try {
    loading.value = true;
    // 获取所有座位，不分页，获取所有楼层
    const response = await getSeats({
      date: reservationForm.value.date,
      timeSlot: reservationForm.value.timeSlot,
      limit: 1000 // 设置一个很大的limit，获取所有座位
    });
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
    
    // 根据当前选择的楼层过滤座位
    const currentFloor = reservationForm.value.floor;
    seats.value = allSeats.filter(seat => {
      // 确保seat对象和seat.floor存在
      if (!seat || typeof seat.floor === 'undefined') {
        return false;
      }
      return seat.floor === currentFloor;
    }).sort((a, b) => {
      // 按座位号升序排序，从1号座开始
      return a.seatNumber - b.seatNumber;
    });
  } catch (error) {
    console.error('获取座位信息失败:', error);
    // 使用模拟数据，每层20个座位
    const currentFloor = reservationForm.value.floor;
    seats.value = Array.from({ length: 20 }, (_, index) => ({
      id: (currentFloor - 1) * 20 + index + 1,
      seatNumber: index + 1,
      floor: currentFloor,
      status: Math.random() > 0.3 ? 'available' : ['reserved', 'occupied'][Math.floor(Math.random() * 2)]
    }));
  } finally {
    loading.value = false;
  }
};

// 获取用户的座位预约
  const fetchUserReservations = async () => {
    try {
      const response = await getUserSeatReservations();
      // 处理不同格式的API响应
      const reservations = response.reservations || response || [];
      
      // 确保每个reservation对象都有seat属性和timeSlot属性
      userReservations.value = reservations.map(reservation => {
        // 处理座位信息，seatNumber可能直接在reservation对象中，也可能在reservation.seat中
        const seatNumber = reservation.seat?.seatNumber || reservation.seatNumber || '未知';
        
        return {
          ...reservation,
          // 确保seat属性存在
          seat: reservation.seat || { seatNumber },
          // 添加直接的seatNumber属性以便模板使用
          seatNumber,
          // 转换时间段文本
          timeSlotText: {
            morning: '上午 (8:00-12:00)',
            afternoon: '下午 (14:00-18:00)',
            evening: '晚上 (19:00-22:00)'
          }[reservation.timeSlot] || reservation.timeSlot || '未知',
          // 确保日期格式正确
          date: reservation.date ? new Date(reservation.date).toISOString().split('T')[0] : today
        };
      });
    } catch (error) {
      console.error('获取用户座位预约失败:', error);
      // 使用模拟数据
      userReservations.value = [
        {
          id: 1,
          seat: { seatNumber: 5 },
          seatNumber: 5,
          date: today,
          timeSlot: 'morning',
          timeSlotText: '上午 (8:00-12:00)',
          status: 'pending'
        },
        {
          id: 2,
          seat: { seatNumber: 12 },
          seatNumber: 12,
          date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
          timeSlot: 'afternoon',
          timeSlotText: '下午 (14:00-18:00)',
          status: 'pending'
        }
      ];
    }
  };

// 点击座位处理
const handleSeatClick = (seat) => {
  // 确保seat对象和相关属性存在
  if (seat && seat.status === 'available' && seat.id) {
    reservationForm.value.seatId = seat.id;
    handleReserveSeat();
  }
};

// 预约座位
const handleReserveSeat = async () => {
  try {
    if (!reservationForm.value.seatId) {
      alert('请选择一个可用座位');
      return;
    }
    
    // 显示二次确认模态框
    const seat = seats.value.find(s => s.id === reservationForm.value.seatId);
    if (seat) {
      const timeSlotText = {
        morning: '上午 (8:00-12:00)',
        afternoon: '下午 (14:00-18:00)',
        evening: '晚上 (19:00-22:00)'
      }[reservationForm.value.timeSlot] || reservationForm.value.timeSlot;
      
      showConfirm(
        '预约座位确认',
        `您确定要预约${timeSlotText}的${seat.seatNumber}号座位吗？`,
        async () => {
          await reserveSeat(
            reservationForm.value.seatId,
            reservationForm.value.date,
            reservationForm.value.timeSlot
          );
          
          alert('座位预约成功');
          // 确保获取最新的座位数据
          await fetchSeats();
          await fetchUserReservations();
        }
      );
    }
  } catch (error) {
    console.error('预约座位失败:', error);
    alert(error.response?.data?.message || error.message || '预约座位失败，请稍后重试');
  }
};

// 取消预约
const cancelReservation = async (reservationId) => {
  // 显示二次确认模态框
  showConfirm(
    '取消预约确认',
    '您确定要取消这个座位预约吗？',
    async () => {
      try {
        await cancelSeatReservation(reservationId);
        alert('座位预约已取消');
        fetchUserReservations();
        fetchSeats();
      } catch (error) {
        console.error('取消座位预约失败:', error);
        alert('取消座位预约失败，请稍后重试');
      }
    }
  );
};

// 检查是否可以签到
const canSignIn = (reservation) => {
  // 获取当前时间
  const now = new Date();
  
  // 获取预约日期和时间
  // 确保reservation.date是有效的日期格式
  const reservationDate = new Date(reservation.date);
  if (isNaN(reservationDate.getTime())) {
    return false;
  }
  
  // 根据时间段设置预约开始和结束时间
  let startTime, endTime;
  switch (reservation.timeSlot) {
    case 'morning':
      // 上午8:00开始，提前30分钟签到，即7:30开始签到，8:10结束签到
      startTime = new Date(reservationDate);
      startTime.setHours(7, 30, 0, 0);
      endTime = new Date(reservationDate);
      endTime.setHours(8, 10, 0, 0);
      break;
    case 'afternoon':
      // 下午14:00开始，提前30分钟签到，即13:30开始签到，14:10结束签到
      startTime = new Date(reservationDate);
      startTime.setHours(13, 30, 0, 0);
      endTime = new Date(reservationDate);
      endTime.setHours(14, 10, 0, 0);
      break;
    case 'evening':
      // 晚上19:00开始，提前30分钟签到，即18:30开始签到，19:10结束签到
      startTime = new Date(reservationDate);
      startTime.setHours(18, 30, 0, 0);
      endTime = new Date(reservationDate);
      endTime.setHours(19, 10, 0, 0);
      break;
    default:
      return false;
  }
  
  // 只有在预约开始时间之后，结束时间之前才能签到
  return now >= startTime && now <= endTime;
};

// 处理签到
const handleSignIn = async (reservationId) => {
  // 显示二次确认模态框
  showConfirm(
    '签到确认',
    '您确定要签到吗？',
    async () => {
      try {
        // 调用签到API
        await signInReservation(reservationId);
        alert('签到成功');
        // 刷新预约列表
        fetchUserReservations();
      } catch (error) {
        console.error('签到失败:', error);
        alert(error.response?.data?.message || '签到失败，请稍后重试');
      }
    }
  );
};

// 检查预约状态，时间段结束未签到自动标记为逾期
const checkReservationStatus = () => {
  // 获取当前时间
  const now = new Date();
  
  // 遍历所有预约
  userReservations.value.forEach(async (reservation) => {
    if (reservation.status === 'pending') {
      // 获取预约日期和时间
      // 确保reservation.date是有效的日期格式
      const reservationDate = new Date(reservation.date);
      if (isNaN(reservationDate.getTime())) {
        return;
      }
      
      // 根据时间段设置预约结束时间
      let endTime;
      switch (reservation.timeSlot) {
        case 'morning':
          endTime = new Date(reservationDate);
          endTime.setHours(12, 0, 0, 0); // 上午时间段结束时间12:00
          break;
        case 'afternoon':
          endTime = new Date(reservationDate);
          endTime.setHours(18, 0, 0, 0); // 下午时间段结束时间18:00
          break;
        case 'evening':
          endTime = new Date(reservationDate);
          endTime.setHours(22, 0, 0, 0); // 晚上时间段结束时间22:00
          break;
        default:
          return;
      }
      
      // 如果当前时间超过结束时间，标记为逾期
      if (now > endTime) {
        try {
          // 调用取消预约API，标记为未签到逾期
          await cancelSeatReservation(reservation.id, true);
          // 更新本地状态
          reservation.status = 'expired';
        } catch (error) {
          console.error('自动取消预约失败:', error);
        }
      }
    }
  });
};

// 初始化
onMounted(async () => {
  try {
    ensureValidTimeSlot();
    await fetchSeats();
    await fetchUserReservations();
    
    // 检查预约状态
    checkReservationStatus();
    // 设置定时器，每30秒检查一次预约状态
    setInterval(checkReservationStatus, 30000);
  } catch (error) {
    console.error('初始化失败:', error);
    // 确保页面不会白屏
    seats.value = [];
    userReservations.value = [];
    loading.value = false;
  }
});

// 监听日期变化，确保选择的时间段是可用的
watch(() => reservationForm.value.date, () => {
  ensureValidTimeSlot();
  fetchSeats();
});
</script>

<style scoped>
.seat-reservation-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 座位预约区域 */
.seat-reservation-section {
  padding: 30px 0;
  flex: 1;
  background-color: #f5f7fa;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.seat-reservation-section h2 {
  font-size: 28px;
  color: #303133;
  margin-bottom: 30px;
  text-align: center;
}

/* 预约筛选 */
.reservation-filters {
  background-color: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.filter-row {
  display: flex;
  gap: 20px;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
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
  min-width: 200px;
  outline: none;
}

.filter-item input:focus,
.filter-item select:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

/* 座位地图 */
.seat-map-container {
  background-color: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.loading {
  text-align: center;
  padding: 50px;
  color: #909399;
  font-size: 16px;
}

.seat-map {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.room-info {
  text-align: center;
  margin-bottom: 20px;
}

.room-info h3 {
  font-size: 20px;
  color: #303133;
  margin: 0 0 10px 0;
}

.room-info p {
  color: #606266;
  margin: 0;
}

.seats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 15px;
  max-width: 800px;
  margin: 0 auto;
}

.seat-item {
  background-color: #ecf5ff;
  border: 2px solid #90caf9;
  border-radius: 8px;
  padding: 15px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  min-height: 80px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.seat-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.seat-available {
  background-color: #f0f9eb;
  border-color: #85ce61;
}

.seat-reserved {
  background-color: #fef0f0;
  border-color: #f56c6c;
  cursor: not-allowed;
  opacity: 0.7;
}

.seat-occupied {
  background-color: #f5f7fa;
  border-color: #dcdfe6;
  cursor: not-allowed;
  opacity: 0.7;
}

.seat-number {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 5px;
}

.seat-status {
  font-size: 12px;
  color: #606266;
}

/* 我的预约 */
.my-reservations {
  background-color: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.my-reservations h3 {
  font-size: 20px;
  color: #303133;
  margin: 0 0 20px 0;
  text-align: center;
}

.empty-reservations {
  text-align: center;
  padding: 50px;
  color: #909399;
  font-size: 16px;
}

.reservations-list {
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

.reservation-actions {
  display: flex;
  gap: 10px;
}

.signin-btn {
  padding: 8px 16px;
  background-color: #67c23a;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
  margin-right: 10px;
}

.signin-btn:hover {
  background-color: #85ce61;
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
.dark-mode .seat-reservation-section {
  background-color: #2c2c2c;
}

.dark-mode .seat-reservation-section h2 {
  color: #ffffff;
}

.dark-mode .reservation-filters,
.dark-mode .seat-map-container,
.dark-mode .my-reservations {
  background-color: #3a3a3a;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.dark-mode .filter-item label {
  color: #c0c4cc;
}

.dark-mode .filter-item input,
.dark-mode .filter-item select {
  background-color: #4a4a4a;
  color: #ffffff;
  border-color: #5a5a5a;
}

.dark-mode .filter-item input:focus,
.dark-mode .filter-item select:focus {
  border-color: #66b1ff;
  box-shadow: 0 0 0 2px rgba(102, 177, 255, 0.2);
}

.dark-mode .room-info h3 {
  color: #ffffff;
}

.dark-mode .room-info p {
  color: #c0c4cc;
}

.dark-mode .seat-item {
  background-color: #4a4a4a;
  border-color: #5a5a5a;
}

.dark-mode .seat-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
}

.dark-mode .seat-available {
  background-color: #2b3a23;
  border-color: #85ce61;
}

.dark-mode .seat-reserved {
  background-color: #3a2323;
  border-color: #f56c6c;
}

.dark-mode .seat-occupied {
  background-color: #4a4a4a;
  border-color: #5a5a5a;
}

.dark-mode .seat-number {
  color: #ffffff;
}

.dark-mode .seat-status {
  color: #c0c4cc;
}

.dark-mode .my-reservations h3 {
  color: #ffffff;
}

.dark-mode .empty-reservations {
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

.dark-mode .cancel-btn {
  background-color: #f56c6c;
}

.dark-mode .cancel-btn:hover {
  background-color: #f78989;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .seat-reservation-section {
    padding: 20px 0;
  }
  
  .container {
    padding: 0 15px;
  }
  
  .filter-row {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-item input,
  .filter-item select {
    min-width: auto;
  }
  
  .seats-grid {
    grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
    gap: 10px;
  }
  
  .seat-item {
    padding: 10px;
    min-height: 70px;
  }
  
  .reservations-list {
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