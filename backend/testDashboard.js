const { sequelize } = require('./config/database');
const { Op } = require('sequelize');
const Book = require('./models/Book');
const BorrowRecord = require('./models/BorrowRecord');
const User = require('./models/User');

// 测试仪表盘数据获取
const testDashboardData = async () => {
  try {
    // 连接数据库
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 获取今日借阅量
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayBorrows = await BorrowRecord.count({
      where: {
        borrowDate: { [Op.gte]: today }
      }
    });
    
    // 获取最近3个月的起始日期
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    threeMonthsAgo.setDate(1);
    threeMonthsAgo.setHours(0, 0, 0, 0);
    
    // 获取最近3个月的总借阅量
    const totalBorrows = await BorrowRecord.count({
      where: {
        borrowDate: { [Op.gte]: threeMonthsAgo }
      }
    });
    
    // 获取图书总数（所有图书的totalCopies之和）
    const totalBooksResult = await Book.findOne({
      attributes: [[sequelize.fn('SUM', sequelize.col('totalCopies')), 'totalBooks']]
    });
    
    console.log('totalBooksResult:', totalBooksResult);
    console.log('totalBooksResult.dataValues:', totalBooksResult?.dataValues);
    
    const totalBooks = totalBooksResult?.dataValues?.totalBooks || 0;
    
    // 获取用户总数（包括管理员）
    const totalUsers = await User.count();
    
    console.log('仪表盘数据:', {
      todayBorrows,
      totalBorrows,
      totalBooks,
      totalUsers
    });
    
    process.exit(0);
  } catch (error) {
    console.error('获取仪表盘数据失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
};

// 执行测试
testDashboardData();
