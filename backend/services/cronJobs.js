const cron = require('node-cron');
const { Op } = require('sequelize');
const Reservation = require('../models/Reservation');
const SeatReservation = require('../models/SeatReservation');
const Message = require('../models/Message');

// 定时任务配置
const CRON_CONFIG = {
  // 检查过期预约的时间间隔（每小时执行一次）
  CHECK_EXPIRED_RESERVATIONS: '0 * * * *',
  // 检查座位预约的时间间隔（每10分钟执行一次）
  CHECK_EXPIRED_SEAT_RESERVATIONS: '*/10 * * * *',
  // 检查可借图书并通知用户的时间间隔（每小时执行一次）
  CHECK_AVAILABLE_BOOKS: '30 * * * *'
};

// 初始化定时任务
const initializeCronJobs = () => {
  console.log('🔄 初始化定时任务...');
  
  // 1. 检查过期图书预约
  cron.schedule(CRON_CONFIG.CHECK_EXPIRED_RESERVATIONS, async () => {
    console.log('⏰ 执行检查过期图书预约任务...');
    try {
      const now = new Date();
      
      // 查找所有过期且状态为pending的预约
      const expiredReservations = await Reservation.findAll({
        where: {
          expireDate: { [Op.lt]: now },
          status: 'pending'
        }
      });
      
      // 更新过期预约状态为cancelled
      for (const reservation of expiredReservations) {
        await reservation.update({ status: 'cancelled', notes: '预约超时自动取消' });
        
        // 创建系统消息通知用户
        await Message.create({
          userId: reservation.userId,
          title: '预约超时通知',
          content: `您预约的图书《${reservation.book.title}》已超时，预约已自动取消。`,
          type: 'system',
          isRead: false
        });
      }
      
      console.log(`✅ 已处理 ${expiredReservations.length} 个过期图书预约`);
    } catch (error) {
      console.error('❌ 检查过期图书预约失败:', error);
    }
  });
  
  // 2. 检查过期座位预约
  cron.schedule(CRON_CONFIG.CHECK_EXPIRED_SEAT_RESERVATIONS, async () => {
    console.log('⏰ 执行检查过期座位预约任务...');
    try {
      const now = new Date();
      const today = new Date().toISOString().split('T')[0];
      
      // 查找所有状态为pending的座位预约
      const pendingReservations = await SeatReservation.findAll({
        where: {
          status: 'pending'
        },
        include: ['seat'] // 关联座位信息
      });
      
      // 处理每个预约，检查是否过期
      let processedCount = 0;
      for (const reservation of pendingReservations) {
        // 解析预约日期
        const reservationDate = new Date(reservation.date);
        const reservationDateStr = reservationDate.toISOString().split('T')[0];
        
        // 根据时间段设置结束时间
        let endDateTime;
        switch (reservation.timeSlot) {
          case 'morning':
            endDateTime = new Date(reservationDate);
            endDateTime.setHours(12, 0, 0, 0); // 上午结束时间12:00
            break;
          case 'afternoon':
            endDateTime = new Date(reservationDate);
            endDateTime.setHours(18, 0, 0, 0); // 下午结束时间18:00
            break;
          case 'evening':
            endDateTime = new Date(reservationDate);
            endDateTime.setHours(22, 0, 0, 0); // 晚上结束时间22:00
            break;
          default:
            continue;
        }
        
        // 检查是否过期
        if (now > endDateTime) {
          // 更新过期座位预约状态为expired
          await reservation.update({ 
            status: 'expired', 
            notes: '时间段结束未签到自动逾期' 
          });
          
          // 获取用户信息
          const user = await reservation.getUser(); // 关联获取用户
          if (user) {
            // 创建系统消息通知用户
            const messageTitle = '座位预约逾期通知';
            const messageContent = `您预约的${reservation.seat.floor}楼${reservation.seat.seatNumber}号座位，${reservationDateStr} ${reservation.timeSlot === 'morning' ? '上午(8:00-12:00)' : reservation.timeSlot === 'afternoon' ? '下午(14:00-18:00)' : '晚上(19:00-22:00)'}未签到，已自动标记为逾期。`;
            
            await Message.create({
              userId: user.id,
              title: messageTitle,
              content: messageContent,
              type: 'system',
              isRead: false
            });
          }
          
          processedCount++;
        }
      }
      
      console.log(`✅ 已处理 ${processedCount} 个过期座位预约`);
    } catch (error) {
      console.error('❌ 检查过期座位预约失败:', error);
    }
  });
  
  // 3. 检查可借图书并通知用户
  cron.schedule(CRON_CONFIG.CHECK_AVAILABLE_BOOKS, async () => {
    console.log('⏰ 执行检查可借图书并通知用户任务...');
    try {
      const now = new Date();
      
      // 查找所有状态为pending的图书预约
      const pendingReservations = await Reservation.findAll({
        where: {
          status: 'pending'
        },
        include: ['book']
      });
      
      // 检查每本预约的图书是否有可借副本
      for (const reservation of pendingReservations) {
        const book = reservation.book;
        
        // 如果图书有可借副本
        if (book.availableCopies > 0) {
          // 更新预约状态为available
          await reservation.update({ status: 'available', notes: '图书已可借' });
          
          // 创建系统消息通知用户
          await Message.create({
            userId: reservation.userId,
            title: '图书可借通知',
            content: `您预约的图书《${book.title}》已可借，请及时借阅！`,
            type: 'system',
            isRead: false
          });
        }
      }
      
      console.log(`✅ 已检查 ${pendingReservations.length} 个图书预约`);
    } catch (error) {
      console.error('❌ 检查可借图书并通知用户失败:', error);
    }
  });
  
  console.log('✅ 所有定时任务已初始化完成');
};

module.exports = { initializeCronJobs };