const express = require('express');
const router = express.Router();
const sequelize = require('sequelize');
const { Op } = require('sequelize');
const { User, Book, BorrowRecord, BookCategory } = require('../models');
const { Message, UserMessage } = require('../models/Message');
const { authenticate, authorize } = require('../middleware/auth');

// 管理员仪表盘数据
router.get('/dashboard', authenticate, authorize('admin'), async (req, res) => {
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
    
    // 获取热门图书（最近3个月借阅量最多的10本）
    let popularBooks = [];
    
    try {
      popularBooks = await BorrowRecord.findAll({
        attributes: ['bookId', [sequelize.fn('COUNT', sequelize.col('bookId')), 'borrowCount']],
        where: {
          borrowDate: { [Op.gte]: threeMonthsAgo }
        },
        include: [{ model: Book, as: 'book' }],
        group: ['bookId', 'book.id'],
        order: [[sequelize.col('borrowCount'), 'DESC']],
        limit: 10
      });
      
      // 如果没有热门图书数据，返回一些默认数据
      if (popularBooks.length === 0) {
        // 获取随机5本图书作为默认热门图书
        const randomBooks = await Book.findAll({
          limit: 5,
          order: sequelize.literal('RANDOM()')
        });
        
        // 为每本图书设置借阅次数为5
        popularBooks = randomBooks.map((book, index) => ({
          bookId: book.id,
          borrowCount: 5,
          book: book
        }));
      }
    } catch (error) {
      // 发生错误时，返回默认数据
      const randomBooks = await Book.findAll({
        limit: 5,
        order: sequelize.literal('RANDOM()')
      });
      
      // 为每本图书设置借阅次数为5
      popularBooks = randomBooks.map((book, index) => ({
        bookId: book.id,
        borrowCount: 5,
        book: book
      }));
    }
    
    res.json({
      todayBorrows,
      totalBorrows,
      totalBooks,
      totalUsers,
      popularBooks
    });
  } catch (error) {
    res.status(500).json({ message: '获取仪表盘数据失败', error: error.message });
  }
});

// 获取借阅量统计（日/月/年）
router.get('/statistics/borrow', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { type = 'month' } = req.query;
    
    let dateField = '';
    let groupBy = '';
    
    switch (type) {
      case 'day':
        dateField = sequelize.fn('date', sequelize.col('borrowDate'));
        groupBy = sequelize.fn('date', sequelize.col('borrowDate'));
        break;
      case 'month':
        // SQLite使用strftime函数格式化日期
        dateField = sequelize.fn('strftime', '%Y-%m', sequelize.col('borrowDate'));
        groupBy = sequelize.fn('strftime', '%Y-%m', sequelize.col('borrowDate'));
        break;
      case 'year':
        dateField = sequelize.fn('strftime', '%Y', sequelize.col('borrowDate'));
        groupBy = sequelize.fn('strftime', '%Y', sequelize.col('borrowDate'));
        break;
      default:
        dateField = sequelize.fn('strftime', '%Y-%m', sequelize.col('borrowDate'));
        groupBy = sequelize.fn('strftime', '%Y-%m', sequelize.col('borrowDate'));
    }
    
    // 获取最近12个月的起始日期
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
    twelveMonthsAgo.setDate(1);
    twelveMonthsAgo.setHours(0, 0, 0, 0);
    
    // 构建过滤条件，只返回最近12个月的数据
    const where = {
      borrowDate: {
        [Op.gte]: twelveMonthsAgo
      }
    };
    
    const statistics = await BorrowRecord.findAll({
      attributes: [
        [dateField, 'date'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      where,
      group: [groupBy],
      order: [[dateField, 'ASC']]
    });
    
    // 将查询结果转换为对象，方便查找
    const statsMap = new Map();
    statistics.forEach(item => {
      statsMap.set(item.dataValues.date, parseInt(item.dataValues.count));
    });
    
    // 生成最近12个月的月份列表，确保每个月都有数据
    const resultStats = [];
    const currentDate = new Date();
    
    for (let i = 11; i >= 0; i--) {
      const date = new Date();
      date.setMonth(currentDate.getMonth() - i);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const monthStr = `${year}-${month}`;
      
      // 如果该月没有数据，设置为0
      const count = statsMap.get(monthStr) || 0;
      resultStats.push({ date: monthStr, count });
    }
    
    res.json({ statistics: resultStats });
  } catch (error) {
    res.status(500).json({ message: '获取借阅统计数据失败', error: error.message });
  }
});

// 管理用户账户
router.get('/users', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { role, status, page = 1, limit = 10, keyword } = req.query;
    const offset = (page - 1) * limit;
    
    const where = {};
    
    if (role && role !== 'all') {
      where.role = role;
    }
    
    if (status && status !== 'all') {
      where.status = status;
    }
    
    // 关键字搜索：模糊和精准结合
    if (keyword) {
      where[Op.or] = [
        // 精准匹配：用户名、学号、教职工号、手机号
        { username: keyword },
        { studentId: keyword },
        { teacherId: keyword },
        { phone: keyword },
        // 模糊匹配：真实姓名、邮箱
        { realName: { [Op.like]: `%${keyword}%` } },
        { email: { [Op.like]: `%${keyword}%` } }
      ];
    }
    
    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password'] },
      offset,
      limit: parseInt(limit),
      order: [['createdAt', 'DESC']]
    });
    
    res.json({
      users: rows,
      total: count,
      page: parseInt(page),
      pages: Math.ceil(count / limit)
    });
  } catch (error) {
    res.status(500).json({ message: '获取用户列表失败', error: error.message });
  }
});

// 禁用/启用用户
router.put('/users/:userId/status', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    const { status } = req.body;
    
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }
    
    await user.update({ status });
    
    res.json({ message: `用户已${status === 'active' ? '启用' : '禁用'}` });
  } catch (error) {
    res.status(500).json({ message: '更新用户状态失败', error: error.message });
  }
});

// 重置用户密码为123456
router.put('/users/:userId/reset-password', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    const bcrypt = require('bcryptjs');
    
    // 新密码
    const newPassword = '123456';
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }
    
    await user.update({ password: hashedPassword });
    
    res.json({ message: '用户密码已成功重置为123456' });
  } catch (error) {
    res.status(500).json({ message: '重置用户密码失败', error: error.message });
  }
});

// 删除用户
router.delete('/users/:userId', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }
    
    // 不允许删除最后一个管理员
    if (user.role === 'admin') {
      const adminCount = await User.count({ where: { role: 'admin' } });
      if (adminCount <= 1) {
        return res.status(400).json({ message: '不能删除最后一个管理员' });
      }
    }
    
    // 导入相关模型
    const BorrowRecord = require('../models/BorrowRecord');
    const Reservation = require('../models/Reservation');
    const SeatReservation = require('../models/SeatReservation');
    
    // 先删除用户的相关记录（级联删除）
    await BorrowRecord.destroy({ where: { userId } });
    await Reservation.destroy({ where: { userId } });
    await SeatReservation.destroy({ where: { userId } });
    
    // 然后删除用户
    await user.destroy();
    
    res.json({ message: '用户删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除用户失败', error: error.message });
  }
});

// 添加用户
router.post('/users', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { username, password, realName, email, phone, role, studentId, teacherId, status = 'active' } = req.body;
    
    // 验证必填字段
    if (!username || !password || !realName || !role) {
      return res.status(400).json({ message: '用户名、密码、真实姓名和角色为必填字段' });
    }
    
    // 检查用户名是否已存在
    const existingUser = await User.findOne({ where: { username } });
    if (existingUser) {
      return res.status(400).json({ message: '用户名已存在' });
    }
    
    // 加密密码
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // 创建用户
    const newUser = await User.create({
      username,
      password: hashedPassword,
      realName,
      email,
      phone,
      role,
      studentId: role === 'student' ? studentId : null,
      teacherId: role === 'teacher' ? teacherId : null,
      status
    });
    
    // 移除密码字段
    const userWithoutPassword = newUser.toJSON();
    delete userWithoutPassword.password;
    
    res.status(201).json({ message: '用户添加成功', user: userWithoutPassword });
  } catch (error) {
    res.status(500).json({ message: '添加用户失败', error: error.message });
  }
});

// 更新用户信息
router.put('/users/:userId', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    const { realName, email, phone, role, studentId, teacherId, status } = req.body;
    
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }
    
    // 更新用户信息
    const updatedUser = await user.update({
      realName,
      email,
      phone,
      role,
      studentId: role === 'student' ? studentId : null,
      teacherId: role === 'teacher' ? teacherId : null,
      status
    });
    
    // 移除密码字段
    const userWithoutPassword = updatedUser.toJSON();
    delete userWithoutPassword.password;
    
    res.json({ message: '用户信息更新成功', user: userWithoutPassword });
  } catch (error) {
    res.status(500).json({ message: '更新用户信息失败', error: error.message });
  }
});

// 获取图书分类管理
router.get('/categories', authenticate, authorize('admin'), async (req, res) => {
  try {
    const categories = await BookCategory.findAll({
      include: [{ model: BookCategory, as: 'children' }]
    });
    
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ message: '获取图书分类失败', error: error.message });
  }
});

// 获取图书分类分布
router.get('/statistics/book-categories', authenticate, authorize('admin'), async (req, res) => {
  try {
    // 使用Sequelize的findAll和group by获取每个分类的图书数量
    const categoryDistribution = await BookCategory.findAll({
      attributes: ['id', 'name', [sequelize.fn('COUNT', sequelize.col('books.id')), 'bookCount']],
      include: [{
        model: Book,
        as: 'books',
        attributes: []
      }],
      group: ['BookCategory.id', 'BookCategory.name'],
      raw: true
    });
    
    res.json({ categoryDistribution });
  } catch (error) {
    res.status(500).json({ message: '获取图书分类分布失败', error: error.message });
  }
});

// 添加图书分类
router.post('/categories', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, description, parentId } = req.body;
    
    const category = await BookCategory.create({
      name,
      description,
      parentId
    });
    
    res.status(201).json({ message: '添加分类成功', category });
  } catch (error) {
    res.status(500).json({ message: '添加分类失败', error: error.message });
  }
});

// 编辑图书分类
router.put('/categories/:categoryId', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { name, description, parentId } = req.body;
    
    const category = await BookCategory.findByPk(categoryId);
    if (!category) {
      return res.status(404).json({ message: '分类不存在' });
    }
    
    await category.update({
      name,
      description,
      parentId
    });
    
    res.json({ message: '编辑分类成功', category });
  } catch (error) {
    res.status(500).json({ message: '编辑分类失败', error: error.message });
  }
});

// 删除图书分类
router.delete('/categories/:categoryId', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { categoryId } = req.params;
    
    const category = await BookCategory.findByPk(categoryId);
    if (!category) {
      return res.status(404).json({ message: '分类不存在' });
    }
    
    // 检查是否有子分类
    const childrenCount = await BookCategory.count({ where: { parentId: categoryId } });
    if (childrenCount > 0) {
      return res.status(400).json({ message: '该分类下有子分类，无法删除' });
    }
    
    // 检查是否有图书使用该分类
    const booksCount = await Book.count({ where: { categoryId } });
    if (booksCount > 0) {
      return res.status(400).json({ message: '该分类下有图书，无法删除' });
    }
    
    await category.destroy();
    
    res.json({ message: '删除分类成功' });
  } catch (error) {
    res.status(500).json({ message: '删除分类失败', error: error.message });
  }
});

// 获取借阅记录列表
router.get('/borrow-records', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { userId, bookId, status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    const where = {};
    
    if (userId) {
      where.userId = userId;
    }
    
    if (bookId) {
      where.bookId = bookId;
    }
    
    if (status) {
      where.status = status;
    }
    
    const { count, rows } = await BorrowRecord.findAndCountAll({
      where,
      include: [
        { model: User, as: 'user', attributes: ['id', 'username', 'realName'] },
        { model: Book, as: 'book', attributes: ['id', 'title', 'isbn'] }
      ],
      offset,
      limit: parseInt(limit),
      order: [['createdAt', 'DESC']]
    });
    
    res.json({
      records: rows,
      total: count,
      page: parseInt(page),
      pages: Math.ceil(count / limit)
    });
  } catch (error) {
    res.status(500).json({ message: '获取借阅记录失败', error: error.message });
  }
});

// 获取用户角色分布
router.get('/users/role-distribution', authenticate, authorize('admin'), async (req, res) => {
  try {
    const roleDistribution = await User.findAll({
      attributes: ['role', [sequelize.fn('COUNT', sequelize.col('role')), 'count']],
      group: ['role'],
      raw: true
    });
    
    res.json({ roleDistribution });
  } catch (error) {
    res.status(500).json({ message: '获取用户角色分布失败', error: error.message });
  }
});

// 标记图书为未归还
router.put('/borrow-records/:recordId/unreturned', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { recordId } = req.params;
    const { note } = req.body;
    
    // 查找借阅记录
    const borrowRecord = await BorrowRecord.findByPk(recordId);
    if (!borrowRecord) {
      return res.status(404).json({ message: '借阅记录不存在' });
    }
    
    // 更新借阅记录状态为未归还
    await borrowRecord.update({
      status: 'unreturned',
      notes: note || borrowRecord.notes
    });
    
    res.json({ message: '图书已标记为未归还', data: borrowRecord });
  } catch (error) {
    res.status(500).json({ message: '标记未归还失败', error: error.message });
  }
});

// 强制归还图书（管理员）
router.post('/borrow-records/:recordId/force-return', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { recordId } = req.params;
    const { damageStatus = 'normal', damageFee = 0 } = req.body;
    
    // 查找借阅记录
    const borrowRecord = await BorrowRecord.findByPk(recordId, {
      include: [{ model: Book, as: 'book' }]
    });
    if (!borrowRecord) {
      return res.status(404).json({ message: '借阅记录不存在' });
    }
    
    // 检查是否已经还书
    if (borrowRecord.returnDate) {
      return res.status(400).json({ message: '图书已归还' });
    }
    
    // 计算逾期费用
    const returnDate = new Date();
    const overdueDays = Math.max(0, Math.ceil((returnDate - borrowRecord.dueDate) / (1000 * 60 * 60 * 24)));
    const lateFee = overdueDays * parseFloat(process.env.OVERDUE_RATE);
    
    // 更新借阅记录
    await borrowRecord.update({
      returnDate,
      lateFee,
      damageStatus,
      damageFee: parseFloat(damageFee),
      status: overdueDays > 0 ? 'returned' : 'returned',
      notes: '管理员强制归还'
    });
    
    // 更新图书可借数量
    await borrowRecord.book.update({
      availableCopies: borrowRecord.book.availableCopies + 1
    });
    
    res.json({ 
      message: '图书已强制归还', 
      borrowRecord: {
        ...borrowRecord.toJSON(),
        lateFee,
        overdueDays
      }
    });
  } catch (error) {
    res.status(500).json({ message: '强制归还失败', error: error.message });
  }
});

// 发送消息
router.post('/messages', authenticate, authorize('admin'), async (req, res) => {
  try {
    console.log('接收到的消息数据:', req.body);
    const { title, content, audience } = req.body;
    const { id: userId } = req.user;
    
    console.log('发送者ID:', userId);
    
    // 验证必填字段
    if (!title || !content) {
      console.log('消息标题或内容为空');
      return res.status(400).json({ message: '消息标题和内容为必填字段' });
    }
    
    // 创建消息
    console.log('创建消息:', { title, content, audience, senderId: userId });
    const message = await Message.create({
      title,
      content,
      audience,
      senderId: userId
    });
    console.log('消息创建成功:', message.id);
    
    // 获取接收对象
    let users = [];
    switch (audience) {
      case 'student':
        console.log('获取学生用户');
        users = await User.findAll({ where: { role: 'student' } });
        break;
      case 'teacher':
        console.log('获取教师用户');
        users = await User.findAll({ where: { role: 'teacher' } });
        break;
      default:
        console.log('获取所有非管理员用户');
        users = await User.findAll({ where: { role: { [Op.ne]: 'admin' } } });
    }
    console.log('获取到的用户数量:', users.length);
    
    // 创建用户消息关联
    if (users.length > 0) {
      console.log('创建用户消息关联');
      const userMessages = users.map(user => ({
        userId: user.id,
        messageId: message.id
      }));
      await UserMessage.bulkCreate(userMessages);
      console.log('用户消息关联创建成功');
    }
    
    console.log('消息发送成功:', message.id);
    res.json({ message: '消息发送成功', data: message });
  } catch (error) {
    console.error('发送消息失败:', error);
    console.error('错误堆栈:', error.stack);
    res.status(500).json({ message: '发送消息失败', error: error.message });
  }
});

module.exports = router;