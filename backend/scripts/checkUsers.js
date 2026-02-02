const { sequelize } = require('../config/database');
const User = require('../models/User');

// 检查用户信息
const checkUsers = async () => {
  try {
    // 连接数据库
    await sequelize.authenticate();
    console.log('数据库连接成功');

    // 查询所有用户
    const users = await User.findAll({
      attributes: ['id', 'username', 'realName', 'role', 'status', 'college']
    });
    
    console.log('\n数据库中的用户列表:');
    users.forEach(user => {
      console.log(`ID: ${user.id}`);
      console.log(`用户名: ${user.username}`);
      console.log(`姓名: ${user.realName}`);
      console.log(`角色: ${user.role}`);
      console.log(`状态: ${user.status}`);
      console.log(`学院: ${user.college}`);
      console.log('------------------------');
    });

    process.exit(0);
  } catch (error) {
    console.error('检查用户信息失败:', error.message);
    process.exit(1);
  }
};

// 执行检查
checkUsers();
