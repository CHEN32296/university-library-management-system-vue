const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

// 创建数据库连接
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'library.db'),
  logging: false
});

// 定义模型
const Book = sequelize.define('Book', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: DataTypes.STRING,
  author: DataTypes.STRING,
  isbn: DataTypes.STRING,
  categoryId: DataTypes.INTEGER,
  coverUrl: DataTypes.STRING,
  description: DataTypes.TEXT,
  availableCopies: DataTypes.INTEGER,
  totalCopies: DataTypes.INTEGER,
  location: DataTypes.STRING,
  status: DataTypes.STRING,
  createdAt: DataTypes.DATE,
  updatedAt: DataTypes.DATE
});

const BorrowRecord = sequelize.define('BorrowRecord', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: DataTypes.INTEGER,
  bookId: DataTypes.INTEGER,
  borrowDate: DataTypes.DATE,
  dueDate: DataTypes.DATE,
  returnDate: DataTypes.DATE,
  status: DataTypes.STRING,
  createdAt: DataTypes.DATE,
  updatedAt: DataTypes.DATE
});

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  username: DataTypes.STRING,
  password: DataTypes.STRING,
  realName: DataTypes.STRING,
  email: DataTypes.STRING,
  phone: DataTypes.STRING,
  role: DataTypes.STRING,
  status: DataTypes.STRING,
  createdAt: DataTypes.DATE,
  updatedAt: DataTypes.DATE
});

// 检查数据库状态
async function checkDatabaseStatus() {
  try {
    // 连接到数据库
    await sequelize.authenticate();
    console.log('数据库连接成功！');

    // 检查数据数量
    const totalBooks = await Book.count();
    const totalBorrows = await BorrowRecord.count();
    const totalUsers = await User.count();

    console.log('\n数据库统计信息：');
    console.log(`- 图书总数：${totalBooks}`);
    console.log(`- 借阅记录总数：${totalBorrows}`);
    console.log(`- 用户总数：${totalUsers}`);

    // 检查最近的几条图书数据
    console.log('\n最近5条图书数据：');
    const recentBooks = await Book.findAll({
      limit: 5,
      order: [['createdAt', 'DESC']],
      attributes: ['id', 'title', 'author', 'availableCopies', 'totalCopies', 'status']
    });
    recentBooks.forEach(book => {
      console.log(`  ${book.id}: ${book.title} - ${book.author} (可用: ${book.availableCopies}/${book.totalCopies}, 状态: ${book.status})`);
    });

    // 检查最近的几条借阅记录
    console.log('\n最近5条借阅记录：');
    const recentBorrows = await BorrowRecord.findAll({
      limit: 5,
      order: [['createdAt', 'DESC']],
      attributes: ['id', 'userId', 'bookId', 'borrowDate', 'dueDate', 'returnDate', 'status']
    });
    recentBorrows.forEach(record => {
      console.log(`  ${record.id}: 用户${record.userId} 借阅图书${record.bookId} (状态: ${record.status})`);
    });

  } catch (error) {
    console.error('检查数据库状态失败:', error);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行检查
checkDatabaseStatus();
