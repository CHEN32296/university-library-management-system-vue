const { Book } = require('./models');

// 定义要添加的5本图书信息
const booksToAdd = [
  {
    title: '从0手写x86计算机操作系统',
    author: '李述铜',
    publisher: '清华大学出版社',
    publishYear: 2024,
    isbn: 'ISBN9787302650001',
    coverImage: '/book-covers/book1.jpg',
    description: '全面覆盖系统引导、进程管理、存储管理、文件系统等核心实现，约6000行代码（C代码占比98%，汇编代码约100行），开发环境极易上手，一键编译调试，初学者轻松掌握。',
    totalCopies: 5,
    availableCopies: 5,
    location: '计算机科学区',
    language: '中文',
    pages: 500,
    price: 99.00,
    categoryId: null,
    status: 'available'
  },
  {
    title: 'Python编程入门与实践（微视频版）',
    author: '席亮 毕津滔 马俊',
    publisher: '清华大学出版社',
    publishYear: 2024,
    isbn: 'ISBN9787302650002',
    coverImage: '/book-covers/book2.jpg',
    description: '200个实战案例演示，提供源代码，系统讲解Python编程技巧。',
    totalCopies: 5,
    availableCopies: 5,
    location: '计算机科学区',
    language: '中文',
    pages: 450,
    price: 89.00,
    categoryId: null,
    status: 'available'
  },
  {
    title: 'MATLAB从入门到实践（第2版）',
    author: '刘培玉',
    publisher: '清华大学出版社',
    publishYear: 2024,
    isbn: 'ISBN9787302650003',
    coverImage: '/book-covers/book3.jpg',
    description: '小容量，轻量化，易携带；易操作，易上手，易掌握；模块化，案例化，工程化；数据处理与分析，图形可视化与仿真，智能算法与应用。',
    totalCopies: 5,
    availableCopies: 5,
    location: '计算机科学区',
    language: '中文',
    pages: 400,
    price: 79.00,
    categoryId: null,
    status: 'available'
  },
  {
    title: 'Unity开发入门与实践（微课视频版）',
    author: '张尧',
    publisher: '清华大学出版社',
    publishYear: 2024,
    isbn: 'ISBN9787302650004',
    coverImage: '/book-covers/book4.jpg',
    description: '10多年游戏主程、CSDN博客专家手把手教学，Unity全案设计，双轨教学，工程思维培养，资源丰富。',
    totalCopies: 5,
    availableCopies: 5,
    location: '计算机科学区',
    language: '中文',
    pages: 550,
    price: 109.00,
    categoryId: null,
    status: 'available'
  },
  {
    title: 'AI+Java编程入门',
    author: '王辰飞',
    publisher: '清华大学出版社',
    publishYear: 2024,
    isbn: 'ISBN9787302640005',
    coverImage: '/book-covers/book5.jpg',
    description: 'AIGC高效编程，文心快码实时纠错，效率翻倍；从Java基础语法到实战项目，步步拆解，零基础快速上手；覆盖面向对象、多线程、数据库、Swing界面，核心技能一网打尽；配套视频教程、源码下载，学习无忧。',
    totalCopies: 5,
    availableCopies: 5,
    location: '计算机科学区',
    language: '中文',
    pages: 480,
    price: 95.00,
    categoryId: null,
    status: 'available'
  }
];

async function rebuildBooks() {
  try {
    console.log('开始重建图书数据...');
    
    // 先删除所有图书
    const deletedCount = await Book.destroy({ where: {} });
    console.log(`删除了 ${deletedCount} 本旧图书`);
    
    // 再添加新的5本图书
    let addedCount = 0;
    for (const bookData of booksToAdd) {
      await Book.create(bookData);
      addedCount++;
      console.log(`添加图书成功: ${bookData.title}`);
    }
    
    console.log(`\n重建完成！共添加了 ${addedCount} 本图书`);
    
    // 验证添加结果
    const allBooks = await Book.findAll();
    console.log(`当前共有 ${allBooks.length} 本图书`);
    
  } catch (error) {
    console.error('重建图书数据失败:', error);
  } finally {
    process.exit();
  }
}

// 执行重建操作
rebuildBooks();
