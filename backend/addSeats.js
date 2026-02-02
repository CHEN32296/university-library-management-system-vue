const { Sequelize } = require('sequelize');
const path = require('path');
const Seat = require('./models/Seat');

// 创建数据库连接
const sequelize = require('./config/database').sequelize;

// 添加座位数据的函数
async function addSeats() {
  try {
    // 确保数据库连接已建立
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 定义楼层列表
    const floors = [
      { floor: 1, room: '图书馆一楼自习室' },
      { floor: 2, room: '图书馆二楼自习室' },
      { floor: 3, room: '图书馆三楼自习室' },
      { floor: 4, room: '图书馆四楼自习室' },
      { floor: 5, room: '图书馆五楼自习室' }
    ];
    
    // 每层楼添加28个座位
    const seatsPerFloor = 28;
    
    for (const floor of floors) {
      console.log(`\n正在添加 ${floor.room} 的座位...`);
      
      // 检查该楼层是否已有座位
      const existingSeats = await Seat.findAll({
        where: { room: floor.room }
      });
      console.log(`- 已有座位: ${existingSeats.length} 个`);
      
      if (existingSeats.length >= seatsPerFloor) {
        console.log(`- ${floor.room} 已有足够的座位 (${existingSeats.length} 个)，跳过添加`);
        continue;
      }
      
      // 计算需要添加的座位数量
      const seatsToAdd = seatsPerFloor - existingSeats.length;
      console.log(`- 需要添加 ${seatsToAdd} 个座位`);
      
      // 生成座位数据
      const seats = [];
      for (let i = 1; i <= seatsToAdd; i++) {
        // 生成座位编号，格式为：楼层号 + 三位数序号
        const seatNumber = parseInt(`${floor.floor}${String(i + existingSeats.length).padStart(3, '0')}`);
        seats.push({
          seatNumber: seatNumber,
          room: floor.room,
          status: 'available'
        });
      }
      
      // 批量添加座位
      if (seats.length > 0) {
        await Seat.bulkCreate(seats);
        console.log(`- 成功添加 ${seats.length} 个座位`);
      }
      
      // 验证添加结果
      const updatedCount = await Seat.count({
        where: { room: floor.room }
      });
      console.log(`- ${floor.room} 最终座位数: ${updatedCount} 个`);
      
    }
    
    // 输出总座位数
    const totalSeats = await Seat.count();
    console.log(`\n数据库中总座位数: ${totalSeats} 个`);
    
    // 输出各楼层座位分布
    for (const floor of floors) {
      const count = await Seat.count({ where: { room: floor.room } });
      console.log(`${floor.room}: ${count} 个座位`);
    }
    
  } catch (error) {
    console.error('添加座位失败:', error.message);
    console.error(error.stack);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行添加座位
addSeats();
