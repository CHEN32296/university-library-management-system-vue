const { sequelize } = require('./config/database');
const Book = require('./models/Book');

// 检查图书数据
const checkBookData = async () => {
  try {
    // 连接数据库
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 查询所有图书
    const books = await Book.findAll({
      attributes: ['id', 'title', 'totalCopies', 'availableCopies']
    });
    
    console.log('\n所有图书数据：');
    books.forEach(book => {
      console.log(`ID: ${book.id}, 书名: ${book.title}, 总副本数: ${book.totalCopies}, 可借副本数: ${book.availableCopies}`);
    });
    
    // 计算总图书数量
    const totalBooksResult = await Book.findOne({
      attributes: [[sequelize.fn('COUNT', sequelize.col('id')), 'bookCount'], [sequelize.fn('SUM', sequelize.col('totalCopies')), 'totalCopies']]
    });
    
    console.log('\n图书统计：');
    console.log(`图书种类数: ${totalBooksResult.bookCount}`);
    console.log(`图书总副本数: ${totalBooksResult.totalCopies}`);
    
    process.exit(0);
  } catch (error) {
    console.error('检查图书数据失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
};

// 执行检查
checkBookData();
