import api from '../utils/api';

// 用户登录
export const login = (username, password) => {
  return api.post('/users/login', { username, password });
};

// 用户注册
export const register = (userData) => {
  return api.post('/users/register', userData);
};

// 获取当前用户信息
export const getCurrentUser = () => {
  return api.get('/users/profile');
};

// 更新用户信息
export const updateUserProfile = (userData) => {
  return api.put('/users/profile', userData);
};

// 修改密码
export const changePassword = (oldPassword, newPassword) => {
  return api.put('/users/change-password', { oldPassword, newPassword });
};

// 获取用户列表（管理员）
export const getUserList = (params) => {
  return api.get('/admin/users', { params });
};

// 更新用户状态（管理员）
export const updateUserStatus = (userId, status) => {
  return api.put(`/admin/users/${userId}/status`, { status });
};

// 获取消息历史
export const getMessageHistory = () => {
  return api.get('/users/messages');
};

// 标记消息为已读
export const markMessageAsRead = (messageId) => {
  return api.put(`/users/messages/${messageId}/read`);
};

// 获取未读消息数量
export const getUnreadMessageCount = () => {
  return api.get('/users/messages/unread-count');
};