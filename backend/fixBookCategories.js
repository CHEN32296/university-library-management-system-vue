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
    allowNull: false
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

// 修复图书分类关联
async function fixBookCategories() {
  try {
    // 确保数据库连接已建立
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 获取现有的分类
    const categories = await BookCategory.findAll();
    if (categories.length === 0) {
      console.log('没有找到分类，先创建一个默认分类');
      const category = await BookCategory.create({ name: '计算机科学' });
      categories.push(category);
    }
    
    console.log(`\n现有分类:`);
    categories.forEach(category => {
      console.log(`- ${category.id}: ${category.name}`);
    });
    
    // 获取所有图书
    const books = await Book.findAll();
    console.log(`\n找到 ${books.length} 本图书`);
    
    // 为每本图书设置正确的分类ID
    for (const book of books) {
      if (!book.categoryId || book.categoryId === 'undefined') {
        console.log(`\n修复图书: ${book.title}`);
        await book.update({ categoryId: categories[0].id });
        console.log(`- 已设置分类为: ${categories[0].name}`);
      }
    }
    
    // 验证修复结果
    const updatedBooks = await Book.findAll({
      include: [{ model: BookCategory, as: 'category' }]
    });
    
    console.log(`\n修复后图书列表:`);
    updatedBooks.forEach(book => {
      console.log(`- ${book.title} - 分类: ${book.category?.name || '无分类'}`);
    });
    
    console.log(`\n修复完成！`);
    
  } catch (error) {
    console.error('修复失败:', error.message);
    console.error(error.stack);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行修复
fixBookCategories();
