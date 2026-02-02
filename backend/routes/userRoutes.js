const express = require('express');
const router = express.Router();
const { User, Message, UserMessage } = require('../models');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { authenticate } = require('../middleware/auth');
const logger = require('../config/logger');
require('dotenv').config();

// 异步错误处理包装器
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// 用户注册
router.post('/register', asyncHandler(async (req, res) => {
  const { username, password, realName, email, phone, role, college, studentId, teacherId } = req.body;
  
  // 基础输入验证
  if (!username || !password || !realName) {
    return res.error('用户名、密码和真实姓名为必填项', 400);
  }
  
  if (username.length < 3 || username.length > 20) {
    return res.error('用户名长度应在3-20个字符之间', 400);
  }
  
  if (password.length < 6) {
    return res.error('密码长度至少为6位', 400);
  }
  
  // 邮箱格式验证
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.error('邮箱格式不正确', 400);
  }
  
  // 手机号格式验证
  if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
    return res.error('手机号格式不正确', 400);
  }
  
  // 检查用户名是否已存在
  const existingUser = await User.findOne({ where: { username } });
  if (existingUser) {
    return res.error('用户名已存在', 400);
  }
  
  // 检查学生ID或教师ID是否已存在
  if (role === 'student' && studentId) {
    const existingStudent = await User.findOne({ where: { studentId } });
    if (existingStudent) {
      return res.error('学生ID已被注册', 400);
    }
  }
  
  if (role === 'teacher' && teacherId) {
    const existingTeacher = await User.findOne({ where: { teacherId } });
    if (existingTeacher) {
      return res.error('教师ID已被注册', 400);
    }
  }
  
  // 哈希密码
  const hashedPassword = await bcrypt.hash(password, 10);
  
  // 创建用户
  const user = await User.create({
    username,
    password: hashedPassword,
    realName,
    email,
    phone,
    role: role || 'student',
    college,
    studentId: role === 'student' ? studentId : null,
    teacherId: role === 'teacher' ? teacherId : null
  });
  
  logger.info('用户注册成功', { userId: user.id, username: user.username });
  res.success({ userId: user.id }, '注册成功', 201);
}));

// 用户登录
router.post('/login', asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  logger.info('登录请求开始', { username, ip: req.ip });
  
  // 查找用户
  logger.debug('开始查找用户', { username });
  const user = await User.findOne({ where: { username } });
  logger.debug('用户查找结果', { found: !!user });
  
  if (!user) {
    logger.info('用户不存在', { username });
    return res.status(401).json({ message: '用户名或密码错误' });
  }
  
  // 检查密码
  logger.debug('开始检查密码', { username });
  const isPasswordValid = await bcrypt.compare(password, user.password);
  logger.debug('密码检查结果', { isValid: isPasswordValid });
  
  if (!isPasswordValid) {
    logger.info('密码错误', { username });
    return res.error('用户名或密码错误', 401);
  }
  
  // 检查用户状态
  logger.debug('检查用户状态', { status: user.status });
  if (user.status !== 'active') {
    logger.info('账户已被禁用', { username, status: user.status });
    return res.error('账户已被禁用', 403);
  }
  
  // 生成JWT令牌
  logger.debug('开始生成JWT令牌', { userId: user.id, username: user.username, role: user.role });
  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
  logger.debug('JWT令牌生成成功', { userId: user.id });
  
  logger.info('登录成功', { userId: user.id, username: user.username });
  res.success({ 
    token, 
    user: {
      id: user.id,
      username: user.username,
      realName: user.realName,
      email: user.email,
      phone: user.phone,
      role: user.role
    }
  }, '登录成功');
}));

// 获取当前用户信息
router.get('/profile', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.user.id, {
    attributes: { exclude: ['password'] }
  });
  
  if (!user) {
    return res.error('用户不存在', 404);
  }
  
  res.success({ user }, '获取用户信息成功');
}));

// 更新用户信息 - 禁止修改真实姓名
router.put('/profile', authenticate, asyncHandler(async (req, res) => {
  const { email, phone, college } = req.body;
  
  const user = await User.findByPk(req.user.id);
  if (!user) {
    return res.error('用户不存在', 404);
  }
  
  // 更新用户信息 - 不允许修改realName
  await user.update({ email, phone, college });
  
  res.success({
    id: user.id,
    username: user.username,
    realName: user.realName,
    email: user.email,
    phone: user.phone,
    college: user.college,
    role: user.role
  }, '用户信息更新成功');
}));

// 修改密码
router.put('/change-password', authenticate, asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  
  // 验证新密码强度
  if (!newPassword || newPassword.length < 6) {
    return res.error('新密码长度至少为6位', 400);
  }
  
  const user = await User.findByPk(req.user.id);
  if (!user) {
    return res.error('用户不存在', 404);
  }
  
  // 验证旧密码
  const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
  if (!isPasswordValid) {
    return res.error('旧密码错误', 401);
  }
  
  // 检查新旧密码是否相同
  const isSamePassword = await bcrypt.compare(newPassword, user.password);
  if (isSamePassword) {
    return res.error('新密码不能与旧密码相同', 400);
  }
  
  // 哈希新密码
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  
  // 更新密码
  await user.update({ password: hashedPassword });
  
  logger.info('用户修改密码成功', { userId: user.id });
  res.success(null, '密码修改成功');
}));

// 获取消息历史
router.get('/messages', authenticate, asyncHandler(async (req, res) => {
  const { id: userId } = req.user;
  
  // 获取用户的所有消息
  const userMessages = await UserMessage.findAll({
    where: { userId },
    include: [{
      model: Message,
      as: 'message',
      include: [{ model: User, as: 'sender', attributes: ['id', 'realName'] }]
    }],
    order: [['createdAt', 'DESC']]
  });
  
  // 格式化响应数据
  const messages = userMessages.map(userMessage => ({
    id: userMessage.message.id,
    title: userMessage.message.title,
    content: userMessage.message.content,
    createdAt: userMessage.message.createdAt,
    isRead: userMessage.isRead,
    readAt: userMessage.readAt,
    sender: userMessage.message.sender
  }));
  
  res.success({ messages }, '获取消息历史成功');
}));

// 标记消息为已读
router.put('/messages/:messageId/read', authenticate, asyncHandler(async (req, res) => {
  const { id: userId } = req.user;
  const { messageId } = req.params;
  
  // 更新用户消息关联
  const userMessage = await UserMessage.findOne({
    where: { userId, messageId }
  });
  
  if (userMessage) {
    await userMessage.update({
      isRead: true,
      readAt: new Date()
    });
  }
  
  res.success(null, '消息已标记为已读');
}));

// 获取未读消息数量
router.get('/messages/unread-count', authenticate, asyncHandler(async (req, res) => {
  const { id: userId } = req.user;
  
  // 统计未读消息数量
  const unreadCount = await UserMessage.count({
    where: { userId, isRead: false }
  });
  
  res.success({ unreadCount }, '获取未读消息数量成功');
}));

module.exports = router;