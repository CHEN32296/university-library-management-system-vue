const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

// 创建数据库连接
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'library.db'),
  logging: false
});

// 获取用户ID
async function getUserId() {
  try {
    // 连接到数据库
    await sequelize.authenticate();
    console.log('数据库连接成功！');

    // 获取用户列表
    const users = await sequelize.query('SELECT id, username, role FROM users;', { type: sequelize.QueryTypes.SELECT });
    
    console.log('\n用户列表：');
    users.forEach((user, index) => {
      console.log(`${index + 1}. ID: ${user.id}, 用户名: ${user.username}, 角色: ${user.role}`);
    });

  } catch (error) {
    console.error('获取用户ID失败:', error);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行获取
getUserId();
