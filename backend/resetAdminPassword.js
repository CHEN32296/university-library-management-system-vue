const { sequelize } = require('./config/database');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

// 重置管理员密码
const resetAdminPassword = async () => {
  try {
    // 连接数据库
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 查询管理员用户
    const adminUser = await User.findOne({
      where: { role: 'admin' }
    });
    
    if (!adminUser) {
      console.error('未找到管理员用户');
      process.exit(1);
    }
    
    // 设置新密码
    const newPassword = 'chenchen';
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // 更新管理员密码
    await adminUser.update({ password: hashedPassword });
    
    console.log(`管理员密码已重置为: ${newPassword}`);
    console.log(`管理员账号: ${adminUser.username}`);
    
    process.exit(0);
  } catch (error) {
    console.error('重置管理员密码失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
};

// 执行重置
resetAdminPassword();
