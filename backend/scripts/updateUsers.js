const { sequelize } = require('../config/database');
const User = require('../models/User');

// 更新现有用户信息
const updateExistingUsers = async () => {
  try {
    // 连接数据库
    await sequelize.authenticate();
    console.log('数据库连接成功');

    // 同步模型
    await User.sync({ alter: true });
    console.log('用户模型同步完成');

    // 更新管理员信息：姓名改为陈晨，学院改为信息工程学院
    const adminUpdate = await User.update(
      { realName: '陈晨', college: '信息工程学院' },
      { where: { username: 'chenchen' } }
    );
    console.log(`管理员信息更新成功: ${adminUpdate[0]} 条记录`);

    // 更新学生信息：学院改为信息工程学院
    const studentUpdate = await User.update(
      { college: '信息工程学院' },
      { where: { username: '2106430121' } }
    );
    console.log(`学生信息更新成功: ${studentUpdate[0]} 条记录`);

    // 更新张三的学院为信息工程学院
    const zhangsanUpdate = await User.update(
      { college: '信息工程学院' },
      { where: { username: 'zhangsan' } }
    );
    console.log(`张三信息更新成功: ${zhangsanUpdate[0]} 条记录`);

    // 查询所有用户，验证更新结果
    const users = await User.findAll({
      attributes: ['id', 'username', 'realName', 'role', 'email', 'phone', 'college', 'studentId', 'teacherId', 'status']
    });
    console.log('\n更新后的用户列表:');
    users.forEach(user => {
      console.log(`ID: ${user.id}, 用户名: ${user.username}, 姓名: ${user.realName}, 角色: ${user.role}, 学院: ${user.college}, 状态: ${user.status}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('更新用户信息失败:', error.message);
    process.exit(1);
  }
};

// 执行更新函数
updateExistingUsers();