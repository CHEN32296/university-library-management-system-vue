const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

// 直接创建sequelize实例
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, './library.db'),
  logging: false
});

// 定义Seat模型
const Seat = sequelize.define('Seat', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  seatNumber: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true
  },
  room: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: '图书馆一楼自习室'
  },
  status: {
    type: DataTypes.ENUM('available', 'reserved', 'occupied', 'maintenance'),
    allowNull: false,
    defaultValue: 'available'
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'seats',
  timestamps: true
});

// 检查和添加座位的函数
async function checkAndAddSeats() {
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
      console.log(`\n正在检查 ${floor.room} 的座位...`);
      
      // 检查该楼层是否已有座位
      const existingSeats = await Seat.findAll({
        where: { room: floor.room }
      });
      console.log(`- 已有座位: ${existingSeats.length} 个`);
      
      // 如果座位不足，添加缺少的座位
      if (existingSeats.length < seatsPerFloor) {
        const seatsToAdd = seatsPerFloor - existingSeats.length;
        console.log(`- 需要添加 ${seatsToAdd} 个座位`);
        
        // 生成座位数据
        const newSeats = [];
        for (let i = 1; i <= seatsToAdd; i++) {
          // 生成座位编号，格式为：楼层号 + 三位数序号
          const seatNumber = parseInt(`${floor.floor}${String(i + existingSeats.length).padStart(3, '0')}`);
          newSeats.push({
            seatNumber: seatNumber,
            room: floor.room,
            status: 'available'
          });
        }
        
        // 批量添加座位
        if (newSeats.length > 0) {
          await Seat.bulkCreate(newSeats);
          console.log(`- 成功添加 ${newSeats.length} 个座位`);
        }
        
        // 验证添加结果
        const updatedCount = await Seat.count({
          where: { room: floor.room }
        });
        console.log(`- ${floor.room} 最终座位数: ${updatedCount} 个`);
      } else {
        console.log(`- ${floor.room} 已有足够的座位 (${existingSeats.length} 个)`);
      }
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
    console.error('操作失败:', error.message);
    console.error(error.stack);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行检查和添加座位
checkAndAddSeats();
