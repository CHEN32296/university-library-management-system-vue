import api from '../utils/api';

// 图书搜索
export const searchBooks = (params) => {
  return api.get('/books/search', { params });
};

// 获取图书详情
export const getBookDetail = (bookId) => {
  return api.get(`/books/${bookId}`);
};

// 获取热门图书
export const getPopularBooks = () => {
  return api.get('/books/popular');
};

// 获取图书分类
export const getBookCategories = () => {
  return api.get('/books/categories');
};

// 添加图书（管理员）
export const addBook = (bookData) => {
  return api.post('/books', bookData);
};

// 更新图书信息（管理员）
export const updateBook = (bookId, bookData) => {
  return api.put(`/books/${bookId}`, bookData);
};

// 删除图书（管理员）
export const deleteBook = (bookId) => {
  return api.delete(`/books/${bookId}`);
};

// 获取用户的图书预约
export const getUserBookReservations = (params) => {
  return api.get('/borrow/reservations', { params });
};

// 取消图书预约
export const cancelBookReservation = (reservationId) => {
  return api.delete(`/borrow/reservations/${reservationId}`);
};

// 获取图书馆统计数据
export const getLibraryStats = () => {
  return api.get('/books/statistics');
};