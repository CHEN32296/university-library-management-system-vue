const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const Seat = require('../models/Seat');
const SeatReservation = require('../models/SeatReservation');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');
const logger = require('../config/logger');

// 异步错误处理包装器
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch((error) => {
    logger.error('座位操作失败', { 
      error: error.message, 
      stack: error.stack,
      userId: req.user?.id,
      path: req.path 
    });
    next(error);
  });
};

// 获取座位列表
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { date, timeSlot, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;
  
  // 获取所有座位（支持分页）
  const { count, rows: seats } = await Seat.findAndCountAll({
    offset: parseInt(offset),
    limit: parseInt(limit),
    order: [['id', 'ASC']]
  });
  
  // 如果提供了日期和时间段，检查每个座位的预约状态
  if (date && timeSlot) {
    // 获取该日期和时间段的所有预约
    const reservations = await SeatReservation.findAll({
      where: {
        date,
        timeSlot,
        status: 'pending'
      }
    });
    
    // 为每个座位添加预约状态
    const seatsWithStatus = seats.map(seat => {
      const isReserved = reservations.some(reservation => reservation.seatId === seat.id);
      return {
        ...seat.toJSON(),
        status: isReserved ? 'reserved' : seat.status
      };
    });
    
    res.paginated(seatsWithStatus, count, page, limit, '获取座位列表成功');
  } else {
    res.paginated(seats, count, page, limit, '获取座位列表成功');
  }
}));

// 更新座位状态（管理员）
router.put('/:id/status', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  
  if (!status) {
    return res.error('状态不能为空', 400);
  }
  
  const validStatuses = ['available', 'reserved', 'maintenance', 'occupied'];
  if (!validStatuses.includes(status)) {
    return res.error('无效的状态值', 400);
  }
  
  const seat = await Seat.findByPk(id);
  if (!seat) {
    return res.error('座位不存在', 404);
  }
  
  await seat.update({ status });
  
  logger.info('座位状态更新成功', { seatId: id, status, adminId: req.user.id });
  res.success(seat, '座位状态更新成功');
}));

// 获取座位详情
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const seat = await Seat.findByPk(req.params.id);
  if (!seat) {
    return res.error('座位不存在', 404);
  }
  res.success(seat, '获取座位详情成功');
}));

// 预约座位
router.post('/reserve', authenticate, async (req, res) => {
  try {
    const { seatId, date, timeSlot } = req.body;
    const userId = req.user.id;
    
    // 验证预约日期，只能预约当天和第二天
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    if (date !== today && date !== tomorrowStr) {
      return res.status(400).json({ message: '只能预约当天和第二天的座位' });
    }
    
    // 检查座位是否存在
    const seat = await Seat.findByPk(seatId);
    if (!seat) {
      return res.status(404).json({ message: '座位不存在' });
    }
    
    // 检查是否已经预约了该座位在同一时间段
    const existingReservation = await SeatReservation.findOne({
      where: {
        seatId,
        date,
        timeSlot,
        status: 'pending'
      }
    });
    
    if (existingReservation) {
      return res.status(400).json({ message: '该座位在该时间段已被预约' });
    }
    
    // 创建预约
    const reservation = await SeatReservation.create({
      userId,
      seatId,
      date,
      timeSlot,
      status: 'pending'
    });
    
    res.status(201).json({ message: '座位预约成功', reservation });
  } catch (error) {
    res.status(500).json({ message: '预约座位失败', error: error.message });
  }
});

// 获取用户的座位预约
router.get('/user/reservations', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;
    
    const whereCondition = { userId };
    if (status) {
      whereCondition.status = status;
    }
    
    const reservations = await SeatReservation.findAll({
      where: whereCondition,
      include: [{ model: Seat, as: 'seat' }],
      order: [['createdAt', 'DESC']]
    });
    
    res.json({ reservations });
  } catch (error) {
    res.status(500).json({ message: '获取用户座位预约失败', error: error.message });
  }
});

// 取消座位预约
router.delete('/reservations/:id', authenticate, async (req, res) => {
  try {
    const reservationId = req.params.id;
    const userId = req.user.id;
    const { isNoSignIn = false } = req.query;
    
    // 检查预约是否存在且属于该用户
    const reservation = await SeatReservation.findOne({
      where: {
        id: reservationId,
        userId
      }
    });
    
    if (!reservation) {
      return res.status(404).json({ message: '预约不存在或不属于该用户' });
    }
    
    // 只能取消待使用状态的预约
    if (reservation.status !== 'pending') {
      return res.status(400).json({ message: '只能取消待使用状态的预约' });
    }
    
    // 更新预约状态
    const newStatus = isNoSignIn === 'true' || isNoSignIn === true ? 'expired' : 'canceled';
    await reservation.update({ status: newStatus });
    
    res.json({ message: isNoSignIn ? '座位预约已逾期' : '座位预约已取消' });
  } catch (error) {
    res.status(500).json({ message: '取消座位预约失败', error: error.message });
  }
});

// 签到座位预约
router.post('/reservations/:id/signin', authenticate, asyncHandler(async (req, res) => {
  try {
    const reservationId = req.params.id;
    const userId = req.user.id;
    
    // 检查预约是否存在且属于该用户
    const reservation = await SeatReservation.findOne({
      where: {
        id: reservationId,
        userId
      }
    });
    
    if (!reservation) {
      return res.error('预约不存在或不属于该用户', 404);
    }
    
    // 只能对状态为pending的预约进行签到
    if (reservation.status !== 'pending') {
      return res.error('只能对待使用状态的预约进行签到', 400);
    }
    
    // 更新预约状态为used
    await reservation.update({ status: 'used', notes: '已签到使用' });
    
    res.success({ message: '签到成功' });
  } catch (error) {
    console.error('签到失败:', error);
    res.error('签到失败，请稍后重试', 500, { error: error.message });
  }
}));

// 获取座位预约统计
router.get('/statistics', authenticate, async (req, res) => {
  try {
    // 统计总座位数
    const totalSeats = await Seat.count();
    
    // 统计当前可用座位数
    const availableSeats = await Seat.count({ where: { status: 'available' } });
    
    // 统计今天的预约数
    const today = new Date().toISOString().split('T')[0];
    const todayReservations = await SeatReservation.count({
      where: { date: today, status: 'pending' }
    });
    
    // 统计本周的预约数
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekReservations = await SeatReservation.count({
      where: {
        date: { [Op.gte]: weekAgo.toISOString().split('T')[0] },
        status: 'pending'
      }
    });
    
    res.json({
      totalSeats,
      availableSeats,
      todayReservations,
      weekReservations
    });
  } catch (error) {
    res.status(500).json({ message: '获取座位统计失败', error: error.message });
  }
});

// 管理员获取所有座位预约（包括无人预约的座位）
router.get('/admin/reservations', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
  const { date, timeSlot, floor, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;
  
  // 基础查询条件
  const whereCondition = {};
  if (date) whereCondition.date = date;
  if (timeSlot) whereCondition.timeSlot = timeSlot;
  
  // 1. 获取所有座位
  let seatsQuery = {
    order: [['floor', 'ASC'], ['seatNumber', 'ASC']]
  };
  if (floor) seatsQuery.where = { floor: parseInt(floor) };
  
  const seats = await Seat.findAll(seatsQuery);
  
  // 2. 获取该条件下的所有预约
  const reservations = await SeatReservation.findAll({
    where: whereCondition,
    include: [
      { model: User, as: 'user', attributes: ['id', 'username', 'realName', 'role'] },
      { model: Seat, as: 'seat' }
    ],
    order: [['date', 'ASC'], ['timeSlot', 'ASC']]
  });
  
  // 3. 构建座位预约详情，包括无人预约的座位
  const allReservations = [];
  
  // 如果没有指定日期和时间段，只返回已有的预约
  if (!date || !timeSlot) {
    // 返回所有预约，分页处理
    const paginatedReservations = reservations.slice(offset, offset + parseInt(limit));
    const total = reservations.length;
    
    res.paginated(paginatedReservations, total, page, limit, '获取所有座位预约成功');
  } else {
    // 否则，为每个座位构建预约信息
    seats.forEach(seat => {
      // 查找该座位在指定日期和时间段的预约
      const seatReservation = reservations.find(
        r => r.seatId === seat.id && r.date === date && r.timeSlot === timeSlot
      );
      
      if (seatReservation) {
        allReservations.push(seatReservation);
      } else {
        // 添加无人预约的座位信息
        allReservations.push({
          id: null,
          seatId: seat.id,
          userId: null,
          date,
          timeSlot,
          status: 'available',
          createdAt: null,
          updatedAt: null,
          seat: seat.toJSON(),
          user: null
        });
      }
    });
    
    // 分页处理
    const paginatedReservations = allReservations.slice(offset, offset + parseInt(limit));
    const total = allReservations.length;
    
    res.paginated(paginatedReservations, total, page, limit, '获取所有座位预约成功');
  }
}));

// 管理员撤销用户预约
router.delete('/admin/reservations/:id', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  
  if (!reason) {
    return res.error('撤销原因不能为空', 400);
  }
  
  // 查找预约
  const reservation = await SeatReservation.findByPk(id, {
    include: [
      { model: User, as: 'user' },
      { model: Seat, as: 'seat' }
    ]
  });
  
  if (!reservation) {
    return res.error('预约不存在', 404);
  }
  
  // 只能撤销待使用状态的预约
  if (reservation.status !== 'pending') {
    return res.error('只能撤销待使用状态的预约', 400);
  }
  
  // 更新预约状态
  await reservation.update({ 
    status: 'canceled', 
    notes: `管理员撤销：${reason}` 
  });
  
  // 创建系统消息通知用户
  if (reservation.user) {
    await Message.create({
      userId: reservation.user.id,
      title: '座位预约被撤销通知',
      content: `您预约的${reservation.seat.floor}楼${reservation.seat.seatNumber}号座位，${reservation.date} ${reservation.timeSlot === 'morning' ? '上午(8:00-12:00)' : reservation.timeSlot === 'afternoon' ? '下午(14:00-18:00)' : '晚上(19:00-22:00)'}的预约已被管理员撤销。原因：${reason}`,
      type: 'system',
      isRead: false
    });
  }
  
  res.success(null, '撤销预约成功');
}));

module.exports = router;