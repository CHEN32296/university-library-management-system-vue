const { sequelize } = require('./config/database');
const User = require('./models/User');

// 检查管理员用户
const checkAdminUser = async () => {
  try {
    // 连接数据库
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 查询所有用户
    const users = await User.findAll({
      attributes: ['id', 'username', 'realName', 'role', 'status', 'createdAt']
    });
    
    console.log('所有用户:', users);
    
    // 查询管理员用户
    const adminUsers = await User.findAll({
      where: { role: 'admin' },
      attributes: ['id', 'username', 'realName', 'role', 'status', 'createdAt']
    });
    
    console.log('管理员用户:', adminUsers);
    
    process.exit(0);
  } catch (error) {
    console.error('检查管理员用户失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
};

// 执行检查
checkAdminUser();
