import api from '../utils/api';

// 获取座位列表
export const getSeats = (params) => {
  return api.get('/seats', { params });
};

// 获取座位详情
export const getSeatDetail = (seatId) => {
  return api.get(`/seats/${seatId}`);
};

// 预约座位
export const reserveSeat = (seatId, date, timeSlot) => {
  return api.post('/seats/reserve', { seatId, date, timeSlot });
};

// 获取用户的座位预约
export const getUserSeatReservations = (params) => {
  return api.get('/seats/user/reservations', { params });
};

// 签到座位预约
export const signInReservation = (reservationId) => {
  return api.post(`/seats/reservations/${reservationId}/signin`);
};

// 取消座位预约
export const cancelSeatReservation = (reservationId, isNoSignin = false) => {
  return api.delete(`/seats/reservations/${reservationId}`, { params: { isNoSignin } });
};

// 获取座位预约统计
export const getSeatStatistics = () => {
  return api.get('/seats/statistics');
};

// 更新座位状态（管理员）
export const updateSeatStatus = (seatId, status) => {
  return api.put(`/seats/${seatId}/status`, { status });
};