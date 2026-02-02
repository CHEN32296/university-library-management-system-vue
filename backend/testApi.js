const express = require('express');
const app = express();
const port = 3001;

// 引入必要的模块
const { sequelize } = require('./config/database');
const { Op } = require('sequelize');
const Book = require('./models/Book');
const BorrowRecord = require('./models/BorrowRecord');
const User = require('./models/User');

// 模拟前端的API调用
app.get('/api/admin/dashboard', async (req, res) => {
  try {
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
    const totalBooks = totalBooksResult ? totalBooksResult.dataValues.totalBooks : 0;
    
    // 获取用户总数（包括管理员）
    const totalUsers = await User.count();
    
    // 构建响应数据
    const response = {
      todayBorrows,
      totalBorrows,
      totalBooks,
      totalUsers,
      popularBooks: []
    };
    
    console.log('API响应数据:', response);
    
    res.json(response);
  } catch (error) {
    console.error('获取仪表盘数据失败:', error.message);
    res.status(500).json({ message: '获取仪表盘数据失败', error: error.message });
  }
});

// 启动服务器
app.listen(port, () => {
  console.log(`测试服务器运行在 http://localhost:${port}`);
  console.log(`测试API: http://localhost:${port}/api/admin/dashboard`);
});
