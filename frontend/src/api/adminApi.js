import api from '../utils/api';

// 获取仪表盘数据
export const getDashboardData = () => {
  return api.get('/admin/dashboard');
};

// 获取借阅统计数据
export const getBorrowStatistics = (type = 'month') => {
  return api.get('/admin/statistics/borrow', { params: { type } });
};

// 获取用户列表
export const getUsers = (params) => {
  return api.get('/admin/users', { params });
};

// 更新用户状态
export const updateUserStatus = (userId, status) => {
  return api.put(`/admin/users/${userId}/status`, { status });
};

// 重置用户密码
export const resetUserPassword = (userId) => {
  return api.put(`/admin/users/${userId}/reset-password`);
};

// 获取图书分类
export const getBookCategories = () => {
  return api.get('/admin/categories');
};

// 添加图书分类
export const addBookCategory = (categoryData) => {
  return api.post('/admin/categories', categoryData);
};

// 更新图书分类
export const updateBookCategory = (categoryId, categoryData) => {
  return api.put(`/admin/categories/${categoryId}`, categoryData);
};

// 删除图书分类
export const deleteBookCategory = (categoryId) => {
  return api.delete(`/admin/categories/${categoryId}`);
};

// 获取借阅记录
export const getBorrowRecords = (params) => {
  return api.get('/admin/borrow-records', { params });
};

// 管理员确认还书
export const confirmReturnBook = (borrowRecordId) => {
  return api.post('/borrow/return/confirm', { borrowRecordId });
};

// 获取用户角色分布
export const getUserRoleDistribution = () => {
  return api.get('/admin/users/role-distribution');
};

// 获取图书分类分布
export const getBookCategoryDistribution = () => {
  return api.get('/admin/statistics/book-categories');
};

// 删除用户
export const deleteUser = (userId) => {
  return api.delete(`/admin/users/${userId}`);
};

// 添加用户
export const addUser = (userData) => {
  return api.post('/admin/users', userData);
};

// 更新用户信息
export const updateUser = (userId, userData) => {
  return api.put(`/admin/users/${userId}`, userData);
};

// 获取图书列表
export const getBooks = (params) => {
  return api.get('/books', { params });
};

// 添加图书
export const addBook = (bookData) => {
  return api.post('/books', bookData);
};

// 更新图书信息
export const updateBook = (bookId, bookData) => {
  return api.put(`/books/${bookId}`, bookData);
};

// 删除图书
export const deleteBook = (bookId) => {
  return api.delete(`/books/${bookId}`);
};

// 发送群发消息
export const sendMassMessage = (messageData) => {
  return api.post('/admin/messages', messageData);
};

// 标记图书为未归还
export const markAsUnreturned = (recordId, data) => {
  return api.put(`/admin/borrow-records/${recordId}/unreturned`, data);
};

// 强制归还图书
export const forceReturnBook = (recordId, data = {}) => {
  return api.post(`/admin/borrow-records/${recordId}/force-return`, data);
};
