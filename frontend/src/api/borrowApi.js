import api from '../utils/api';

// 借阅图书
export const borrowBook = (bookId) => {
  return api.post('/borrow/borrow', { bookId });
};

// 预约图书
export const reserveBook = (bookId, data = {}) => {
  return api.post('/borrow/reserve', { bookId, ...data });
};

// 获取个人借阅历史
export const getBorrowHistory = (params) => {
  return api.get('/borrow/history', { params });
};

// 获取当前借阅清单
export const getCurrentBorrows = () => {
  return api.get('/borrow/current');
};

// 获取个人预约记录
export const getReservations = () => {
  return api.get('/borrow/reservations');
};

// 还书
export const returnBook = (borrowRecordId) => {
  return api.post('/borrow/return', { borrowRecordId });
};

// 续借
export const renewBook = (borrowRecordId) => {
  return api.post(`/borrow/renew/${borrowRecordId}`);
};
