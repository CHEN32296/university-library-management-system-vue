// 导入数据库配置和模型
const { sequelize } = require('../config/database');
const { Book, BookCategory } = require('../models');

// 初始化图书数据
const initializeBooks = async () => {
  try {
    console.log('开始初始化图书数据...');
    
    // 测试数据库连接
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 查找所有分类
    const categories = await BookCategory.findAll();
    console.log(`找到 ${categories.length} 个分类`);
    
    if (categories.length === 0) {
      console.error('没有找到任何分类，请先初始化分类数据');
      process.exit(1);
    }
    
    // 测试图书数据
    const testBooks = [
      {
        title: 'JavaScript高级程序设计',
        author: 'Nicholas C. Zakas',
        isbn: '9787115546081',
        publisher: '人民邮电出版社',
        publishYear: 2020,
        coverImage: 'https://via.placeholder.com/128x192?text=JavaScript高级程序设计',
        description: '本书是JavaScript领域的经典著作，全面介绍了JavaScript语言核心、DOM、BOM、事件、Canvas、Web Workers、TypeScript等内容，是学习JavaScript的权威指南。',
        totalCopies: 5,
        availableCopies: 5,
        location: '图书馆3楼',
        language: '中文',
        pages: 864
      },
      {
        title: 'Python编程：从入门到实践',
        author: 'Eric Matthes',
        isbn: '9787115428028',
        publisher: '人民邮电出版社',
        publishYear: 2016,
        coverImage: 'https://via.placeholder.com/128x192?text=Python编程',
        description: '本书是一本Python入门书籍，适合初学者学习Python编程。',
        totalCopies: 4,
        availableCopies: 4,
        location: '图书馆3楼',
        language: '中文',
        pages: 466
      },
      {
        title: '算法导论',
        author: 'Thomas H. Cormen',
        isbn: '9787111407010',
        publisher: '机械工业出版社',
        publishYear: 2013,
        coverImage: 'https://via.placeholder.com/128x192?text=算法导论',
        description: '本书是算法领域的经典著作，全面介绍了算法设计和分析的基本原理和技术。',
        totalCopies: 3,
        availableCopies: 3,
        location: '图书馆4楼',
        language: '中文',
        pages: 880
      },
      {
        title: '设计模式：可复用面向对象软件的基础',
        author: 'Erich Gamma',
        isbn: '9787111421900',
        publisher: '机械工业出版社',
        publishYear: 2013,
        coverImage: 'https://via.placeholder.com/128x192?text=设计模式',
        description: '本书是设计模式领域的经典著作，介绍了23种设计模式。',
        totalCopies: 2,
        availableCopies: 2,
        location: '图书馆4楼',
        language: '中文',
        pages: 395
      },
      {
        title: '深入理解计算机系统',
        author: 'Randal E. Bryant',
        isbn: '9787111544937',
        publisher: '机械工业出版社',
        publishYear: 2016,
        coverImage: 'https://via.placeholder.com/128x192?text=深入理解计算机系统',
        description: '本书从程序员的角度全面介绍了计算机系统的工作原理。',
        totalCopies: 3,
        availableCopies: 3,
        location: '图书馆5楼',
        language: '中文',
        pages: 768
      },
      {
        title: '流畅的Python',
        author: 'Luciano Ramalho',
        isbn: '9787115469440',
        publisher: '人民邮电出版社',
        publishYear: 2017,
        coverImage: 'https://via.placeholder.com/128x192?text=流畅的Python',
        description: '本书深入介绍了Python语言的高级特性和最佳实践。',
        totalCopies: 4,
        availableCopies: 4,
        location: '图书馆3楼',
        language: '中文',
        pages: 752
      },
      {
        title: 'React设计模式与最佳实践',
        author: 'Michele Bertoli',
        isbn: '9787115498543',
        publisher: '人民邮电出版社',
        publishYear: 2019,
        coverImage: 'https://via.placeholder.com/128x192?text=React设计模式',
        description: '本书介绍了React应用的设计模式和最佳实践。',
        totalCopies: 3,
        availableCopies: 3,
        location: '图书馆3楼',
        language: '中文',
        pages: 236
      },
      {
        title: 'Vue.js设计与实现',
        author: '霍春阳',
        isbn: '9787115583867',
        publisher: '人民邮电出版社',
        publishYear: 2022,
        coverImage: 'https://via.placeholder.com/128x192?text=Vue.js设计与实现',
        description: '本书深入讲解了Vue.js的设计理念和实现原理。',
        totalCopies: 3,
        availableCopies: 3,
        location: '图书馆3楼',
        language: '中文',
        pages: 544
      }
    ];
    
    // 为每本书分配一个分类
    const booksWithCategories = testBooks.map((book, index) => ({
      ...book,
      categoryId: categories[index % categories.length].id
    }));
    
    // 批量创建图书
    const createdBooks = await Book.bulkCreate(booksWithCategories);
    
    console.log(`成功创建 ${createdBooks.length} 本图书`);
    
    // 输出创建的图书信息
    console.log('创建的图书列表:');
    createdBooks.forEach(book => {
      console.log(`${book.title} (ID: ${book.id}) - 分类: ${categories.find(c => c.id === book.categoryId)?.name}`);
    });
    
    console.log('图书数据初始化完成！');
    process.exit(0);
  } catch (error) {
    console.error('初始化图书数据失败:', error);
    console.error('详细错误:', error);
    process.exit(1);
  }
};

// 执行初始化函数
initializeBooks();