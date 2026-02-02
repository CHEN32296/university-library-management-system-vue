const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

// 直接创建sequelize实例
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, './library.db'),
  logging: false
});

// 定义BookCategory模型
const BookCategory = sequelize.define('BookCategory', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  parentId: {
    type: DataTypes.UUID,
    allowNull: true
  }
}, {
  tableName: 'book_categories',
  timestamps: true
});

// 定义Book模型
const Book = sequelize.define('Book', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  author: {
    type: DataTypes.STRING,
    allowNull: false
  },
  isbn: {
    type: DataTypes.STRING,
    allowNull: false
  },
  publisher: {
    type: DataTypes.STRING,
    allowNull: false
  },
  publishYear: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  coverImage: {
    type: DataTypes.STRING,
    allowNull: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  totalCopies: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1
  },
  availableCopies: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1
  },
  location: {
    type: DataTypes.STRING,
    allowNull: false
  },
  language: {
    type: DataTypes.STRING,
    allowNull: false
  },
  pages: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  categoryId: {
    type: DataTypes.UUID,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('available', 'unavailable'),
    allowNull: false,
    defaultValue: 'available'
  }
}, {
  tableName: 'books',
  timestamps: true
});

// 建立关联
Book.belongsTo(BookCategory, { as: 'category', foreignKey: 'categoryId' });
BookCategory.hasMany(Book, { as: 'books', foreignKey: 'categoryId' });

// 重置图书数据
async function resetBooks() {
  try {
    // 确保数据库连接已建立
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 删除所有图书
    await Book.destroy({ where: {} });
    console.log('已删除所有图书');
    
    // 确保有分类
    let category = await BookCategory.findOne({ where: { name: '计算机科学' } });
    if (!category) {
      category = await BookCategory.create({ name: '计算机科学' });
      console.log('创建了新分类: 计算机科学');
    }
    
    // 添加5本测试图书
    const testBooks = [
      {
        title: 'JavaScript高级程序设计',
        author: 'Nicholas C. Zakas',
        isbn: '9787115546081',
        publisher: '人民邮电出版社',
        publishYear: 2020,
        coverImage: '',
        description: '本书是JavaScript领域的经典著作，全面介绍了JavaScript语言核心、DOM、BOM、事件、Canvas、Web Workers、TypeScript等内容，是学习JavaScript的权威指南。',
        totalCopies: 5,
        availableCopies: 3,
        location: '图书馆三楼',
        language: '中文',
        pages: 934,
        price: 139.00,
        categoryId: category.id
      },
      {
        title: 'Vue.js设计与实现',
        author: '霍春阳',
        isbn: '9787121416442',
        publisher: '电子工业出版社',
        publishYear: 2022,
        coverImage: '',
        description: '本书深入剖析Vue.js 3的设计理念和实现原理，包括响应式系统、虚拟DOM、组件系统、编译器等核心模块，适合有一定Vue.js使用经验的开发者阅读。',
        totalCopies: 3,
        availableCopies: 0,
        location: '图书馆三楼',
        language: '中文',
        pages: 512,
        price: 99.00,
        categoryId: category.id
      },
      {
        title: '深入理解计算机系统',
        author: 'Randal E. Bryant',
        isbn: '9787111544937',
        publisher: '机械工业出版社',
        publishYear: 2016,
        coverImage: '',
        description: '本书从程序员的角度全面讲解计算机系统的内部工作原理，包括计算机体系结构、操作系统、网络等内容，是计算机专业学生和程序员的必读经典。',
        totalCopies: 4,
        availableCopies: 2,
        location: '图书馆二楼',
        language: '中文',
        pages: 720,
        price: 139.00,
        categoryId: category.id
      },
      {
        title: 'Python编程：从入门到实践',
        author: 'Eric Matthes',
        isbn: '9787115428028',
        publisher: '人民邮电出版社',
        publishYear: 2016,
        coverImage: '',
        description: '本书是一本Python入门经典教程，采用实用的教学方法，通过项目驱动学习，适合零基础的Python学习者。',
        totalCopies: 6,
        availableCopies: 4,
        location: '图书馆三楼',
        language: '中文',
        pages: 442,
        price: 69.00,
        categoryId: category.id
      },
      {
        title: 'Java核心技术卷I：基础知识',
        author: 'Cay S. Horstmann',
        isbn: '9787111641247',
        publisher: '机械工业出版社',
        publishYear: 2020,
        coverImage: '',
        description: '本书是Java领域的经典教材，全面介绍Java语言的核心概念和基础知识，适合Java初学者和有经验的开发者阅读。',
        totalCopies: 5,
        availableCopies: 3,
        location: '图书馆三楼',
        language: '中文',
        pages: 704,
        price: 119.00,
        categoryId: category.id
      }
    ];
    
    await Book.bulkCreate(testBooks);
    console.log('成功添加5本测试图书');
    
    // 验证添加结果
    const updatedBooks = await Book.findAll({
      include: [{ model: BookCategory, as: 'category' }]
    });
    
    console.log(`\n添加后图书列表:`);
    updatedBooks.forEach(book => {
      console.log(`- ${book.title} (${book.author}) - 分类: ${book.category?.name || '无分类'}`);
    });
    
    // 测试模糊搜索
    console.log('\n测试模糊搜索:');
    const searchBooks = await Book.findAll({
      where: {
        [Sequelize.Op.or]: [
          { title: { [Sequelize.Op.like]: `%JavaScript%` } },
          { author: { [Sequelize.Op.like]: `%Zakas%` } }
        ]
      },
      include: [{ model: BookCategory, as: 'category' }]
    });
    
    console.log(`搜索结果数量: ${searchBooks.length}`);
    searchBooks.forEach(book => {
      console.log(`- ${book.title} (${book.author})`);
    });
    
    console.log(`\n重置图书数据完成！`);
    
  } catch (error) {
    console.error('重置图书数据失败:', error.message);
    console.error(error.stack);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行重置
resetBooks();
