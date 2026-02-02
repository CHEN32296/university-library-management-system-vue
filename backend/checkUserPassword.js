const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
const bcrypt = require('bcryptjs');

// 创建数据库连接
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'library.db'),
  logging: false
});

// 检查用户密码
async function checkUserPassword() {
  try {
    // 连接到数据库
    await sequelize.authenticate();
    console.log('数据库连接成功！');

    // 获取所有用户数据
    const allUsers = await sequelize.query('SELECT id, username, password, role FROM users;', { type: sequelize.QueryTypes.SELECT });
    
    console.log('\n用户密码检查：');
    allUsers.forEach(async (user) => {
      console.log(`\n用户: ${user.username} (${user.role})`);
      console.log(`ID: ${user.id}`);
      console.log(`密码哈希: ${user.password}`);
      
      // 测试默认密码
      const testPasswords = ['123456', 'password', 'password123', 'admin123', 'admin', 'chenchen'];
      for (const password of testPasswords) {
        const isMatch = await bcrypt.compare(password, user.password);
        if (isMatch) {
          console.log(`✅ 密码匹配: ${password}`);
        }
      }
    });

  } catch (error) {
    console.error('检查用户密码失败:', error);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行检查
checkUserPassword();
