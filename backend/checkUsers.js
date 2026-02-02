const { User } = require('./models');

async function checkUsers() {
  try {
    console.log('检查当前用户数据...');
    
    // 获取所有用户
    const allUsers = await User.findAll({
      attributes: ['id', 'username', 'realName', 'role', 'status']
    });
    console.log(`当前共有 ${allUsers.length} 个用户`);
    
    // 打印每个用户的详细信息
    for (const user of allUsers) {
      console.log(`\n用户详情:`);
      console.log(`ID: ${user.id}`);
      console.log(`用户名: ${user.username}`);
      console.log(`真实姓名: ${user.realName}`);
      console.log(`角色: ${user.role}`);
      console.log(`状态: ${user.status}`);
    }
    
  } catch (error) {
    console.error('检查用户数据失败:', error);
  } finally {
    process.exit();
  }
}

// 执行检查操作
checkUsers();