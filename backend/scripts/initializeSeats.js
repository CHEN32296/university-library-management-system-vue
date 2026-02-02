const { sequelize } = require('../config/database');
const Seat = require('../models/Seat');
const SeatReservation = require('../models/SeatReservation');

// 初始化座位数据
const initializeSeats = async () => {
  try {
    // 连接数据库
    await sequelize.authenticate();
    console.log('数据库连接成功');

    // 同步模型
    await Seat.sync({ alter: true });
    await SeatReservation.sync({ alter: true });
    console.log('座位相关模型同步完成');

    // 删除现有座位数据
    await Seat.destroy({ where: {} });
    console.log('已删除现有座位数据');

    // 创建5层楼，每层20个座位
    const floors = 5;
    const seatsPerFloor = 20;
    const seatsData = [];

    for (let floor = 1; floor <= floors; floor++) {
      for (let seatNum = 1; seatNum <= seatsPerFloor; seatNum++) {
        seatsData.push({
          seatNumber: seatNum,
          floor: floor,
          room: `图书馆${floor}楼自习室`,
          status: 'available'
        });
      }
    }

    // 批量创建座位
    await Seat.bulkCreate(seatsData);

    console.log(`座位数据初始化成功，共创建${floors}层楼，每层${seatsPerFloor}个座位，总计${seatsData.length}个座位`);

    // 查询所有座位，验证创建结果
    const seats = await Seat.findAll();
    console.log('\n座位列表 (前10个):');
    seats.slice(0, 10).forEach(seat => {
      console.log(`ID: ${seat.id}, 座位号: ${seat.seatNumber}, 楼层: ${seat.floor}, 房间: ${seat.room}, 状态: ${seat.status}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('初始化座位数据失败:', error.message);
    console.error('详细错误:', error);
    process.exit(1);
  }
};

// 执行初始化函数
initializeSeats();
