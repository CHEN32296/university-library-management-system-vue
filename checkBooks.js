const { Sequelize } = require('sequelize');
const path = require('path');

// 创建数据库连接
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'backend', 'library.db')
});

// 定义书籍模型
const Book = sequelize.define('Book', {
  id: {
    type: Sequelize.UUID,
    defaultValue: Sequelize.UUIDV4,
    primaryKey: true
  },
  title: Sequelize.STRING(200),
  author: Sequelize.STRING(100),
  isbn: Sequelize.STRING(20),
  publisher: Sequelize.STRING(100),
  publishYear: Sequelize.INTEGER,
  coverImage: Sequelize.STRING(255),
  description: Sequelize.TEXT,
  totalCopies: Sequelize.INTEGER,
  availableCopies: Sequelize.INTEGER,
  location: Sequelize.STRING(50),
  language: Sequelize.STRING(20),
  pages: Sequelize.INTEGER,
  price: Sequelize.DECIMAL(10, 2),
  status: Sequelize.STRING
}, {
  tableName: 'books',
  timestamps: true
});

// 检查书籍数据
async function checkBooks() {
  try {
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 检查书籍总数
    const count = await Book.count();
    console.log(`\n数据库中书籍总数: ${count}`);
    
    // 获取所有书籍
    const books = await Book.findAll({
      attributes: ['id', 'title', 'author', 'isbn', 'publishYear'],
      limit: 20
    });
    
    if (books.length > 0) {
      console.log('\n书籍列表:');
      books.forEach((book, index) => {
        console.log(`${index + 1}. ${book.title} by ${book.author} (ISBN: ${book.isbn}) - ${book.publishYear}`);
      });
    } else {
      console.log('\n数据库中没有书籍数据，需要重新添加');
      
      // 插入一些测试数据
      const testBooks = [
        {
          title: 'JavaScript高级程序设计',
          author: 'Nicholas C. Zakas',
          isbn: '9787115275790',
          publisher: '人民邮电出版社',
          publishYear: 2012,
          totalCopies: 5,
          availableCopies: 5,
          location: 'A区3层',
          language: '中文',
          pages: 734,
          price: 99.00,
          status: 'available'
        },
        {
          title: 'Vue.js设计与实现',
          author: '霍春阳',
          isbn: '9787115583866',
          publisher: '人民邮电出版社',
          publishYear: 2022,
          totalCopies: 6,
          availableCopies: 6,
          location: 'A区3层',
          language: '中文',
          pages: 520,
          price: 109.00,
          status: 'available'
        }
      ];
      
      await Book.bulkCreate(testBooks);
      console.log('\n已添加2本测试书籍');
      
      // 再次查询
      const newBooks = await Book.findAll({
        attributes: ['id', 'title', 'author', 'isbn', 'publishYear']
      });
      console.log('\n更新后的书籍列表:');
      newBooks.forEach((book, index) => {
        console.log(`${index + 1}. ${book.title} by ${book.author} (ISBN: ${book.isbn}) - ${book.publishYear}`);
      });
    }
    
  } catch (error) {
    console.error('检查书籍数据失败:', error.message);
    console.error(error.stack);
  } finally {
    await sequelize.close();
  }
}

// 执行检查
checkBooks();
