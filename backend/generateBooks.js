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
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  parentId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'bookCategories',
      key: 'id'
    }
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    onUpdate: DataTypes.NOW
  }
}, {
  tableName: 'bookCategories',
  timestamps: true
});

// 定义Book模型
const Book = sequelize.define('Book', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  author: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  isbn: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true
  },
  publisher: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  publishYear: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  coverImage: {
    type: DataTypes.STRING(255),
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
    type: DataTypes.STRING(50),
    allowNull: true
  },
  language: {
    type: DataTypes.STRING(20),
    allowNull: true,
    defaultValue: '中文'
  },
  pages: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('available', 'unavailable', 'damaged', 'lost'),
    allowNull: false,
    defaultValue: 'available'
  },
  categoryId: {
    type: DataTypes.UUID,
    allowNull: true
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    onUpdate: DataTypes.NOW
  }
}, {
  tableName: 'books',
  timestamps: true
});

// 关联关系
Book.belongsTo(BookCategory, {
  foreignKey: 'categoryId',
  as: 'category'
});

// 生成图书数据
async function generateBooks() {
  try {
    // 确保数据库连接已建立
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 删除所有现有图书
    console.log('\n正在删除所有现有图书...');
    await Book.destroy({ where: {} });
    console.log('成功删除所有现有图书');
    
    // 确保有分类
    let category = await BookCategory.findOne({ where: { name: '计算机科学' } });
    if (!category) {
      category = await BookCategory.create({
        name: '计算机科学',
        description: '计算机科学相关书籍'
      });
      console.log('创建了新分类: 计算机科学');
    }
    
    // 生成8本新书，前5本与图片匹配
    const booksData = [
      {
        title: '从0手写x86计算机操作系统',
        author: '李述铜',
        isbn: 'ISBN9787302600001',
        publisher: '清华大学出版社',
        publishYear: 2022,
        coverImage: '/book-covers/book1.jpg',
        description: '全面覆盖系统引导、进程管理、存储管理、文件系统等核心实现，约6000行代码（C代码占比98%，汇编代码约100行），开发环境极易上手，一键编译调试，初学者轻松掌握。',
        totalCopies: 5,
        availableCopies: 5,
        location: '图书馆3楼书架1',
        language: '中文',
        pages: 480,
        price: 99.00,
        categoryId: category.id
      },
      {
        title: 'Python编程入门与实践（微视频版）',
        author: '席亮, 毕津滔, 马俊',
        isbn: 'ISBN9787302610002',
        publisher: '清华大学出版社',
        publishYear: 2023,
        coverImage: '/book-covers/book2.jpg',
        description: '200个实战案例演示，提供源代码，系统讲解Python编程技巧，适合Python初学者快速入门。',
        totalCopies: 5,
        availableCopies: 5,
        location: '图书馆3楼书架1',
        language: '中文',
        pages: 520,
        price: 89.00,
        categoryId: category.id
      },
      {
        title: 'MATLAB从入门到实践（第2版）',
        author: '梁普选',
        isbn: 'ISBN9787302620003',
        publisher: '清华大学出版社',
        publishYear: 2024,
        coverImage: '/book-covers/book3.jpg',
        description: '系统讲解MATLAB编程基础、数据分析、可视化等内容，包含丰富的实例和练习题，适合MATLAB初学者和进阶用户。',
        totalCopies: 5,
        availableCopies: 5,
        location: '图书馆3楼书架2',
        language: '中文',
        pages: 450,
        price: 79.00,
        categoryId: category.id
      },
      {
        title: 'Unity开发入门与实践（微课视频版）',
        author: '张尧',
        isbn: 'ISBN9787302630004',
        publisher: '清华大学出版社',
        publishYear: 2023,
        coverImage: '/book-covers/book4.jpg',
        description: '10多年游戏主程、CSDN博客专家手把手教学，Unity全案设计，涵盖2D、3D、引擎核心机制、C#脚本开发、游戏编程、数字孪生、虚拟仿真、AI实现等内容。',
        totalCopies: 5,
        availableCopies: 5,
        location: '图书馆3楼书架2',
        language: '中文',
        pages: 580,
        price: 109.00,
        categoryId: category.id
      },
      {
        title: 'AI+Java编程入门',
        author: '王辰飞',
        isbn: 'ISBN9787302640005',
        publisher: '清华大学出版社',
        publishYear: 2024,
        coverImage: '/book-covers/book5.jpg',
        description: 'AIGC高效编程，文心快码，实时纠错，效率翻倍。从Java基础语法到实战项目，步步拆解，零基础快速上手。覆盖面向对象、多线程、数据库、Swing界面，核心技能一网打尽。',
        totalCopies: 5,
        availableCopies: 5,
        location: '图书馆3楼书架3',
        language: '中文',
        pages: 420,
        price: 85.00,
        categoryId: category.id
      },
      {
        title: '零基础案例学Java编程实践365例',
        author: '王翠萍',
        isbn: 'ISBN9787302650006',
        publisher: '清华大学出版社',
        publishYear: 2024,
        coverImage: '/book-covers/book6.jpg',
        description: '零基础案例学编程，Java基础到Java核心技术，在做中学，每一步都有代码可练。175个范例+355个实战案例，AIGC高效编程，让你的代码跑起来。',
        totalCopies: 5,
        availableCopies: 5,
        location: '图书馆3楼书架3',
        language: '中文',
        pages: 560,
        price: 98.00,
        categoryId: category.id
      },
      {
        title: 'JavaScript修炼之路',
        author: '张云鹏, 戚爱斌',
        isbn: 'ISBN9787302660007',
        publisher: '清华大学出版社',
        publishYear: 2023,
        coverImage: '/book-covers/book7.jpg',
        description: '全面解读JavaScript基础语法及高级应用，助力读者开启JavaScript的探索旅程，包含程序代码示例，适合JavaScript学习者和开发者。',
        totalCopies: 5,
        availableCopies: 5,
        location: '图书馆3楼书架4',
        language: '中文',
        pages: 480,
        price: 89.00,
        categoryId: category.id
      },
      {
        title: 'SQL Server运维之道',
        author: '林勇桦',
        isbn: 'ISBN9787302670008',
        publisher: '清华大学出版社',
        publishYear: 2022,
        coverImage: '/book-covers/book8.jpg',
        description: '探讨SQL Server 2022的新特性，提供全面优化技巧和管理超大型数据库的经验。8位行业大咖联合推荐，中国DBA联盟（ACDU）成员、三届微软SQL Server方向MVP多年工作经验结晶。',
        totalCopies: 5,
        availableCopies: 5,
        location: '图书馆3楼书架4',
        language: '中文',
        pages: 520,
        price: 108.00,
        categoryId: category.id
      }
    ];
    
    // 批量添加图书
    console.log('\n正在添加8本新书...');
    await Book.bulkCreate(booksData);
    console.log('成功添加8本新书');
    
    // 验证添加结果
    const updatedCount = await Book.count();
    console.log(`\n添加后图书总数量: ${updatedCount}`);
    
    // 输出添加的图书信息
    const books = await Book.findAll({
      include: [{ model: BookCategory, as: 'category' }]
    });
    console.log('\n添加的图书列表:');
    books.forEach(book => {
      console.log(`- ${book.title} (${book.author}) - 封面: ${book.coverImage}`);
    });
    
    console.log('\n图书生成完成！');
    
  } catch (error) {
    console.error('生成图书失败:', error.message);
    console.error(error.stack);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行生成
console.log('开始生成图书数据...');
generateBooks();
