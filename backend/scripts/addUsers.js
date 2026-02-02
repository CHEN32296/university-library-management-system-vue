const bcrypt = require('bcrypt');
const { sequelize } = require('../config/database');
const User = require('../models/User');

// 添加初始用户
const addInitialUsers = async () => {
  try {
    // 连接数据库
    await sequelize.authenticate();
    console.log('数据库连接成功');

    // 同步模型
    await User.sync({ alter: true });
    console.log('用户模型同步完成');

    // 生成密码哈希
    const adminPassword = await bcrypt.hash('chenchen', 10);
    const studentPassword = await bcrypt.hash('123456', 10);

    // 创建管理员用户
    await User.findOrCreate({
      where: { username: 'chenchen' },
      defaults: {
        password: adminPassword,
        realName: '陈陈',
        email: 'chenchen@example.com',
        phone: '13800138000',
        role: 'admin',
        college: '图书馆',
        status: 'active'
      }
    });
    console.log('管理员用户创建/更新成功');

    // 创建学生用户
    await User.findOrCreate({
      where: { username: '2106430121' },
      defaults: {
        password: studentPassword,
        realName: '张三',
        email: 'zhangsan@example.com',
        phone: '13900139000',
        role: 'student',
        studentId: '2106430121',
        college: '计算机学院',
        status: 'active'
      }
    });
    console.log('学生用户创建/更新成功');

    // 查询所有用户，验证创建结果
    const users = await User.findAll({
      attributes: ['id', 'username', 'realName', 'role', 'email', 'phone', 'college', 'studentId', 'teacherId', 'status']
    });
    console.log('\n所有用户列表:');
    users.forEach(user => {
      console.log(`ID: ${user.id}, 用户名: ${user.username}, 姓名: ${user.realName}, 角色: ${user.role}, 学院: ${user.college}, 状态: ${user.status}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('添加初始用户失败:', error.message);
    process.exit(1);
  }
};

// 执行添加用户函数
addInitialUsers();