const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// 创建数据库连接
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'library.db'),
  logging: false
});

// 真实的计算机科学相关图书数据
const realBooksData = [
  {
    title: '深入理解计算机系统（原书第3版）',
    author: 'Randal E. Bryant, David R. O\'Hallaron',
    isbn: '9787111544937',
    publisher: '机械工业出版社',
    publishYear: 2016,
    coverImage: '/book-covers/book9.jpg',
    description: '本书是一本经典的计算机系统教材，涵盖了计算机系统的各个方面，包括计算机体系结构、操作系统、网络、编译原理等。',
    totalCopies: 5,
    availableCopies: 5,
    location: '图书馆3楼书架5',
    language: '中文',
    pages: 722,
    price: 139.00,
    status: 'available'
  },
  {
    title: '算法导论（原书第3版）',
    author: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein',
    isbn: '9787111407010',
    publisher: '机械工业出版社',
    publishYear: 2013,
    coverImage: '/book-covers/book10.jpg',
    description: '本书是算法领域的经典著作，全面介绍了算法设计和分析的基本技术和方法。',
    totalCopies: 5,
    availableCopies: 4,
    location: '图书馆3楼书架5',
    language: '中文',
    pages: 780,
    price: 128.00,
    status: 'available'
  },
  {
    title: '计算机网络：自顶向下方法（原书第7版）',
    author: 'James F. Kurose, Keith W. Ross',
    isbn: '9787111608606',
    publisher: '机械工业出版社',
    publishYear: 2019,
    coverImage: '/book-covers/book11.jpg',
    description: '本书采用自顶向下的方法，从应用层开始，逐步深入到网络层、链路层和物理层，全面介绍了计算机网络的基本原理和技术。',
    totalCopies: 5,
    availableCopies: 5,
    location: '图书馆3楼书架6',
    language: '中文',
    pages: 568,
    price: 99.00,
    status: 'available'
  },
  {
    title: '操作系统概念（原书第9版）',
    author: 'Abraham Silberschatz, Peter Baer Galvin, Greg Gagne',
    isbn: '9787111632902',
    publisher: '机械工业出版社',
    publishYear: 2020,
    coverImage: '/book-covers/book12.jpg',
    description: '本书是操作系统领域的经典教材，全面介绍了操作系统的基本概念、原理和技术。',
    totalCopies: 5,
    availableCopies: 5,
    location: '图书馆3楼书架6',
    language: '中文',
    pages: 656,
    price: 119.00,
    status: 'available'
  },
  {
    title: '编译原理（原书第2版）',
    author: 'Alfred V. Aho, Monica S. Lam, Ravi Sethi, Jeffrey D. Ullman',
    isbn: '9787111421900',
    publisher: '机械工业出版社',
    publishYear: 2013,
    coverImage: '/book-covers/book13.jpg',
    description: '本书是编译原理领域的经典著作，全面介绍了编译器的设计和实现技术。',
    totalCopies: 5,
    availableCopies: 5,
    location: '图书馆3楼书架7',
    language: '中文',
    pages: 780,
    price: 89.00,
    status: 'available'
  },
  {
    title: '数据结构与算法分析：C语言描述（原书第2版）',
    author: 'Mark Allen Weiss',
    isbn: '9787111187776',
    publisher: '机械工业出版社',
    publishYear: 2004,
    coverImage: '/book-covers/book14.jpg',
    description: '本书采用C语言描述，全面介绍了数据结构和算法的基本概念、原理和实现技术。',
    totalCopies: 5,
    availableCopies: 5,
    location: '图书馆3楼书架7',
    language: '中文',
    pages: 394,
    price: 35.00,
    status: 'available'
  },
  {
    title: '机器学习（原书第3版）',
    author: 'Tom Mitchell',
    isbn: '9787111661210',
    publisher: '机械工业出版社',
    publishYear: 2020,
    coverImage: '/book-covers/book15.jpg',
    description: '本书是机器学习领域的经典教材，全面介绍了机器学习的基本概念、原理和算法。',
    totalCopies: 5,
    availableCopies: 5,
    location: '图书馆3楼书架8',
    language: '中文',
    pages: 428,
    price: 89.00,
    status: 'available'
  },
  {
    title: '深度学习（原书第1版）',
    author: 'Ian Goodfellow, Yoshua Bengio, Aaron Courville',
    isbn: '9787111600451',
    publisher: '机械工业出版社',
    publishYear: 2018,
    coverImage: '/book-covers/book16.jpg',
    description: '本书是深度学习领域的权威著作，全面介绍了深度学习的基本概念、原理和算法。',
    totalCopies: 5,
    availableCopies: 4,
    location: '图书馆3楼书架8',
    language: '中文',
    pages: 775,
    price: 168.00,
    status: 'available'
  },
  {
    title: 'Python编程：从入门到实践（第2版）',
    author: 'Eric Matthes',
    isbn: '9787115521689',
    publisher: '人民邮电出版社',
    publishYear: 2020,
    coverImage: '/book-covers/book17.jpg',
    description: '本书是一本Python入门教材，适合零基础的读者学习Python编程。',
    totalCopies: 5,
    availableCopies: 5,
    location: '图书馆3楼书架9',
    language: '中文',
    pages: 484,
    price: 69.00,
    status: 'available'
  },
  {
    title: 'JavaScript高级程序设计（第4版）',
    author: 'Matt Frisbie',
    isbn: '9787115524386',
    publisher: '人民邮电出版社',
    publishYear: 2020,
    coverImage: '/book-covers/book18.jpg',
    description: '本书是JavaScript领域的经典著作，全面介绍了JavaScript的高级特性和最佳实践。',
    totalCopies: 5,
    availableCopies: 5,
    location: '图书馆3楼书架9',
    language: '中文',
    pages: 1004,
    price: 139.00,
    status: 'available'
  }
];

// 生成真实图书数据
async function generateRealBooks() {
  try {
    // 连接到数据库
    await sequelize.authenticate();
    console.log('数据库连接成功！');

    // 获取现有的分类ID，使用第一个分类作为所有新图书的分类
    const [category] = await sequelize.query('SELECT id FROM bookCategories LIMIT 1;', { type: sequelize.QueryTypes.SELECT });
    if (!category) {
      console.error('没有找到图书分类，请先创建分类！');
      return;
    }

    console.log(`使用分类ID: ${category.id} 为新图书分类`);

    // 插入新的图书数据
    for (const bookData of realBooksData) {
      try {
        // 检查图书是否已存在
        const [existingBook] = await sequelize.query(
          'SELECT id FROM books WHERE isbn = ?;', 
          { replacements: [bookData.isbn], type: sequelize.QueryTypes.SELECT }
        );

        if (existingBook) {
          console.log(`图书 ${bookData.title} (ISBN: ${bookData.isbn}) 已存在，跳过插入`);
          continue;
        }

        // 生成UUID
        const bookId = uuidv4();
        
        // 插入图书数据
        await sequelize.query(
          `INSERT INTO books (
            id, title, author, isbn, publisher, publishYear, coverImage, 
            description, totalCopies, availableCopies, location, language, 
            pages, price, status, createdAt, updatedAt, categoryId
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          {
            replacements: [
              bookId,
              bookData.title,
              bookData.author,
              bookData.isbn,
              bookData.publisher,
              bookData.publishYear,
              bookData.coverImage,
              bookData.description,
              bookData.totalCopies,
              bookData.availableCopies,
              bookData.location,
              bookData.language,
              bookData.pages,
              bookData.price,
              bookData.status,
              new Date(),
              new Date(),
              category.id
            ],
            type: sequelize.QueryTypes.INSERT
          }
        );

        console.log(`成功插入图书: ${bookData.title}`);
      } catch (error) {
        console.error(`插入图书 ${bookData.title} 失败:`, error.message);
      }
    }

    console.log('\n所有图书数据插入完成！');

    // 检查更新后的图书总数
    const [bookCount] = await sequelize.query('SELECT COUNT(*) as total FROM books;', { type: sequelize.QueryTypes.SELECT });
    console.log(`更新后图书总数: ${bookCount.total}`);

  } catch (error) {
    console.error('生成真实图书数据失败:', error);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行生成
if (require.main === module) {
  generateRealBooks();
}

module.exports = generateRealBooks;
