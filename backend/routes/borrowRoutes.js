const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { BorrowRecord, Book, User, Reservation } = require('../models');
const { authenticate } = require('../middleware/auth');
const logger = require('../config/logger');
require('dotenv').config();

// 异步错误处理包装器
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch((error) => {
    logger.error('借阅操作失败', { 
      error: error.message, 
      stack: error.stack,
      userId: req.user?.id,
      path: req.path 
    });
    next(error);
  });
};

// 借书功能
router.post('/borrow', authenticate, asyncHandler(async (req, res) => {
  const { bookId } = req.body;
  const userId = req.user.id;
  
  if (!bookId) {
    return res.error('图书ID不能为空', 400);
  }
  
  // 检查图书是否存在
  const book = await Book.findByPk(bookId);
  if (!book) {
    return res.error('图书不存在', 404);
  }
  
  // 检查图书是否可借
  if (book.availableCopies <= 0) {
    return res.error('图书已被借出', 400);
  }
  
  // 检查用户当前借阅数量是否达到上限
  const currentBorrows = await BorrowRecord.count({
    where: {
      userId,
      status: { [Op.in]: ['borrowed', 'overdue', 'renewed'] }
    }
  });
  
  const maxBorrowCount = parseInt(process.env.MAX_BORROW_COUNT || 5);
  if (currentBorrows >= maxBorrowCount) {
    return res.error(`已达到最大借阅数量（${maxBorrowCount}本）`, 400);
  }
  
  // 检查用户是否已经借阅了同一本书
  const existingBorrow = await BorrowRecord.findOne({
    where: {
      userId,
      bookId,
      status: { [Op.in]: ['borrowed', 'overdue', 'renewed'] }
    }
  });
  
  if (existingBorrow) {
    return res.error('您已经借阅了同一本书，不能重复借阅', 400);
  }
  
  // 计算应还日期
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + parseInt(process.env.MAX_BORROW_DAYS || 30));
  
  // 创建借阅记录
  const borrowRecord = await BorrowRecord.create({
    userId,
    bookId,
    borrowDate: new Date(),
    dueDate,
    status: 'borrowed'
  });
  
  // 更新图书可借数量
  await book.update({
    availableCopies: book.availableCopies - 1
  });
  
  logger.info('借书成功', { userId, bookId, borrowRecordId: borrowRecord.id });
  res.success(borrowRecord, '借书成功', 201);
}));

// 用户提交还书请求
router.post('/return', authenticate, asyncHandler(async (req, res) => {
  const { borrowRecordId } = req.body;
  
  if (!borrowRecordId) {
    return res.error('借阅记录ID不能为空', 400);
  }
  
  // 查找借阅记录
  const borrowRecord = await BorrowRecord.findByPk(borrowRecordId, {
    include: [{ model: Book, as: 'book' }]
  });
  
  if (!borrowRecord) {
    return res.error('借阅记录不存在', 404);
  }
  
  // 检查是否属于当前用户
  if (borrowRecord.userId !== req.user.id) {
    return res.error('无权操作此借阅记录', 403);
  }
  
  // 检查是否已经还书或正在还书中
  if (borrowRecord.returnDate) {
    return res.error('图书已归还', 400);
  }
  
  if (borrowRecord.status === 'returning') {
    return res.error('还书申请已提交，等待管理员确认', 400);
  }
  
  // 更新借阅记录状态为等待管理员确认
  await borrowRecord.update({
    status: 'returning',
    notes: '用户已提交还书申请，等待管理员确认'
  });
  
  logger.info('还书申请已提交', { userId: req.user.id, borrowRecordId });
  res.success(borrowRecord, '还书申请已提交，等待管理员确认');
}));

// 管理员确认还书
router.post('/return/confirm', authenticate, asyncHandler(async (req, res) => {
  const { borrowRecordId, damageStatus = 'normal', damageFee = 0 } = req.body;
  
  if (!borrowRecordId) {
    return res.error('借阅记录ID不能为空', 400);
  }
  
  // 查找借阅记录
  const borrowRecord = await BorrowRecord.findByPk(borrowRecordId, {
    include: [{ model: Book, as: 'book' }]
  });
  
  if (!borrowRecord) {
    return res.error('借阅记录不存在', 404);
  }
  
  // 检查是否已经还书
  if (borrowRecord.returnDate) {
    return res.error('图书已归还', 400);
  }
  
  // 计算逾期费用
  const returnDate = new Date();
  const overdueDays = Math.max(0, Math.ceil((returnDate - borrowRecord.dueDate) / (1000 * 60 * 60 * 24)));
  const lateFee = overdueDays * parseFloat(process.env.OVERDUE_RATE || 0.5);
  
  // 更新借阅记录
  await borrowRecord.update({
    returnDate,
    lateFee,
    damageStatus,
    damageFee: parseFloat(damageFee),
    status: 'returned',
    notes: '管理员已确认还书'
  });
  
  // 更新图书可借数量
  await borrowRecord.book.update({
    availableCopies: borrowRecord.book.availableCopies + 1
  });
  
  logger.info('还书确认成功', { borrowRecordId, overdueDays, lateFee });
  res.success({
    ...borrowRecord.toJSON(),
    lateFee,
    overdueDays
  }, '还书确认成功');
}));

// 续借功能
router.post('/renew/:borrowRecordId', authenticate, asyncHandler(async (req, res) => {
  const { borrowRecordId } = req.params;
  
  // 查找借阅记录
  const borrowRecord = await BorrowRecord.findByPk(borrowRecordId, {
    include: [{ model: Book, as: 'book' }]
  });
  
  if (!borrowRecord) {
    return res.error('借阅记录不存在', 404);
  }
  
  // 检查是否属于当前用户
  if (borrowRecord.userId !== req.user.id) {
    return res.error('无权操作此借阅记录', 403);
  }
  
  // 检查是否已经还书或正在归还中
  if (borrowRecord.returnDate) {
    return res.error('图书已归还，无法续借', 400);
  }
  
  if (borrowRecord.status === 'returning') {
    return res.error('图书正在归还中，无法续借', 400);
  }
  
  // 检查续借次数
  const maxRenewTimes = parseInt(process.env.MAX_RENEW_TIMES || 2);
  if (borrowRecord.renewCount >= maxRenewTimes) {
    return res.error(`已达到最大续借次数（${maxRenewTimes}次）`, 400);
  }
  
  // 计算新的应还日期
  const newDueDate = new Date(borrowRecord.dueDate);
  newDueDate.setDate(newDueDate.getDate() + parseInt(process.env.MAX_BORROW_DAYS || 30));
  
  // 更新借阅记录
  await borrowRecord.update({
    dueDate: newDueDate,
    renewCount: borrowRecord.renewCount + 1,
    status: 'renewed'
  });
  
  logger.info('续借成功', { userId: req.user.id, borrowRecordId });
  res.success(borrowRecord, '续借成功');
}));

// 获取个人借阅历史
router.get('/history', authenticate, asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;
  const userId = req.user.id;
  
  const { count, rows } = await BorrowRecord.findAndCountAll({
    where: { userId },
    include: [{ model: Book, as: 'book' }],
    offset,
    limit: parseInt(limit),
    order: [['borrowDate', 'DESC']]
  });
  
  res.paginated(rows, count, page, limit, '获取借阅历史成功');
}));

// 获取当前借阅清单
router.get('/current', authenticate, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  
  const records = await BorrowRecord.findAll({
    where: {
      userId,
      status: { [Op.in]: ['borrowed', 'overdue', 'renewed', 'returning'] }
    },
    include: [{ model: Book, as: 'book' }],
    order: [['dueDate', 'ASC']]
  });
  
  // 检查是否有逾期记录
  const now = new Date();
  const recordsWithOverdue = records.map(record => {
    const isOverdue = now > record.dueDate && record.status !== 'returned';
    return {
      ...record.toJSON(),
      isOverdue
    };
  });
  
  res.success({ records: recordsWithOverdue }, '获取当前借阅清单成功');
}));

// 图书预约功能
router.post('/reserve', authenticate, asyncHandler(async (req, res) => {
  const { bookId, reserveDate } = req.body;
  const userId = req.user.id;
  
  if (!bookId) {
    return res.error('图书ID不能为空', 400);
  }
  
  // 检查图书是否存在
  const book = await Book.findByPk(bookId);
  if (!book) {
    return res.error('图书不存在', 404);
  }
  
  // 检查用户是否已经借阅了同一本书
  const existingBorrow = await BorrowRecord.findOne({
    where: {
      userId,
      bookId,
      status: { [Op.in]: ['borrowed', 'overdue', 'renewed'] }
    }
  });
  
  if (existingBorrow) {
    return res.error('您已经借阅了同一本书，不能重复预约', 400);
  }
  
  // 检查用户是否已经预约过该图书
  const existingReservation = await Reservation.findOne({
    where: {
      userId,
      bookId,
      status: 'pending'
    }
  });
  
  if (existingReservation) {
    return res.error('您已预约过该图书', 400);
  }
  
  // 计算预约过期日期（一周以内）
  const expireDate = new Date();
  expireDate.setDate(expireDate.getDate() + 7);
  
  // 创建预约记录
  const reservation = await Reservation.create({
    userId,
    bookId,
    reservationDate: reserveDate ? new Date(reserveDate) : new Date(),
    expireDate,
    status: 'pending'
  });
  
  logger.info('图书预约成功', { userId, bookId, reservationId: reservation.id });
  res.success(reservation, '预约成功', 201);
}));

// 获取个人预约记录
router.get('/reservations', authenticate, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  
  const reservations = await Reservation.findAll({
    where: { userId },
    include: [{ model: Book, as: 'book' }],
    order: [['createdAt', 'DESC']]
  });
  
  res.success({ reservations }, '获取预约记录成功');
}));

// 取消图书预约
router.delete('/reservations/:id', authenticate, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  
  // 检查预约是否存在且属于该用户
  const reservation = await Reservation.findOne({
    where: {
      id,
      userId
    }
  });
  
  if (!reservation) {
    return res.error('预约不存在或不属于该用户', 404);
  }
  
  // 只能取消待取书状态的预约
  if (reservation.status !== 'pending') {
    return res.error('只能取消待取书状态的预约', 400);
  }
  
  // 更新预约状态为已取消
  await reservation.update({ status: 'cancelled' });
  
  logger.info('图书预约已取消', { userId, reservationId: id });
  res.success(null, '图书预约已取消');
}));

// 管理员标记图书为未归还
router.put('/admin/borrow-records/:recordId/unreturned', authenticate, asyncHandler(async (req, res) => {
  const { recordId } = req.params;
  const { note } = req.body;
  
  if (!recordId) {
    return res.error('借阅记录ID不能为空', 400);
  }
  
  if (!note) {
    return res.error('未归还原因不能为空', 400);
  }
  
  // 查找借阅记录
  const borrowRecord = await BorrowRecord.findByPk(recordId, {
    include: [{ model: Book, as: 'book' }]
  });
  
  if (!borrowRecord) {
    return res.error('借阅记录不存在', 404);
  }
  
  // 检查是否已经还书
  if (borrowRecord.returnDate) {
    return res.error('图书已归还', 400);
  }
  
  // 检查是否正在还书中
  if (borrowRecord.status !== 'returning') {
    return res.error('图书未处于归还申请状态', 400);
  }
  
  // 更新借阅记录状态为未归还
  await borrowRecord.update({
    status: 'unreturned',
    notes: `管理员标记为未归还，原因：${note}`
  });
  
  logger.info('图书标记为未归还', { recordId, note });
  res.success(borrowRecord, '图书标记为未归还成功');
}));

module.exports = router;