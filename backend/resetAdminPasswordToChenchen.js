const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
const bcrypt = require('bcryptjs');

// 创建数据库连接
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'library.db'),
  logging: false
});

// 重置管理员密码为chenchen
async function resetAdminPasswordToChenchen() {
  try {
    // 连接到数据库
    await sequelize.authenticate();
    console.log('数据库连接成功！');

    // 新密码
    const newPassword = 'chenchen';
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // 更新管理员用户的密码
    const result = await sequelize.query(
      'UPDATE users SET password = ? WHERE username = \'chenchen\' AND role = \'admin\';',
      { replacements: [hashedPassword], type: sequelize.QueryTypes.UPDATE }
    );

    if (result[1] > 0) {
      console.log(`\n✅ 管理员用户密码已成功重置为: ${newPassword}`);
      console.log('请使用新密码登录系统！');
    } else {
      console.log('\n❌ 未找到管理员用户，请检查用户名和角色是否正确！');
    }

  } catch (error) {
    console.error('重置管理员密码失败:', error);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行重置
resetAdminPasswordToChenchen();
