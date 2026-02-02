const { sequelize } = require('../config/database');
const { User } = require('../models');
const bcrypt = require('bcryptjs');

async function initUsers() {
  try {
    // 连接数据库
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 创建管理员账号
    const adminPassword = await bcrypt.hash('chenchen', 10);
    const admin = await User.findOrCreate({
      where: { username: 'chenchen' },
      defaults: {
        password: adminPassword,
        realName: '陈晨',
        email: 'chenchen@example.com',
        phone: '13800138000',
        role: 'admin',
        college: '信息工程学院'
      }
    });
    console.log('管理员账号已创建:', admin[0].username);
    
    // 创建用户账号
    const userPassword = await bcrypt.hash('123456', 10);
    const user = await User.findOrCreate({
      where: { username: '2106430121' },
      defaults: {
        password: userPassword,
        realName: '张三',
        email: 'zhangsan@example.com',
        phone: '13900139000',
        role: 'student',
        college: '信息工程学院',
        studentId: '2106430121'
      }
    });
    console.log('用户账号已创建:', user[0].username);
    
    // 关闭数据库连接
    await sequelize.close();
    console.log('数据库连接已关闭');
  } catch (error) {
    console.error('初始化用户失败:', error);
    process.exit(1);
  }
}

// 执行脚本
initUsers();