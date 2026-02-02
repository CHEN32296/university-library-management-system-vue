const { User, BorrowRecord } = require('./models');
const { Op } = require('sequelize');

async function checkUserBorrows() {
  try {
    // 查找用户张三
    const user = await User.findOne({
      where: { username: '2106430121' }
    });
    
    if (user) {
      console.log(`找到用户: ${user.username} (${user.realName})`);
      
      // 查找所有借阅记录
      const allBorrows = await BorrowRecord.findAll({
        where: { userId: user.id }
      });
      
      // 查找有效借阅记录（未归还的）
      const activeBorrows = await BorrowRecord.findAll({
        where: {
          userId: user.id,
          status: { [Op.in]: ['borrowed', 'overdue', 'renewed'] }
        }
      });
      
      console.log(`\n总借阅记录数: ${allBorrows.length}`);
      console.log(`有效借阅记录数: ${activeBorrows.length}`);
      
      console.log('\n所有借阅记录状态:');
      allBorrows.forEach(borrow => {
        console.log(`- ID: ${borrow.id}, 状态: ${borrow.status}`);
      });
      
    } else {
      console.log('未找到用户 2106430121');
    }
  } catch (error) {
    console.error('查询失败:', error.message);
  }
}

checkUserBorrows();
