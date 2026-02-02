const { Sequelize } = require('sequelize');
const path = require('path');

// 创建数据库连接
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'library.db')
});

// 定义模型
const BookCategory = sequelize.define('BookCategory', {
  id: {
    type: Sequelize.UUID,
    defaultValue: Sequelize.UUIDV4,
    primaryKey: true
  },
  name: Sequelize.STRING(50),
  description: Sequelize.TEXT,
  parentId: Sequelize.UUID
}, {
  tableName: 'bookCategories',
  timestamps: true
});

const Book = sequelize.define('Book', {
  id: {
    type: Sequelize.UUID,
    defaultValue: Sequelize.UUIDV4,
    primaryKey: true
  },
  title: Sequelize.STRING(200),
  author: Sequelize.STRING(100),
  isbn: Sequelize.STRING(20),
  categoryId: Sequelize.UUID
}, {
  tableName: 'books',
  timestamps: true
});

// 建立关联
Book.belongsTo(BookCategory, { foreignKey: 'categoryId', as: 'category' });
BookCategory.hasMany(Book, { foreignKey: 'categoryId', as: 'books' });

// 检查分类数据
async function checkCategories() {
  try {
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 检查分类总数
    const categoryCount = await BookCategory.count();
    console.log(`\n数据库中分类总数: ${categoryCount}`);
    
    // 获取所有分类
    const categories = await BookCategory.findAll();
    if (categories.length > 0) {
      console.log('\n分类列表:');
      categories.forEach((category, index) => {
        console.log(`${index + 1}. ${category.name} (ID: ${category.id})`);
      });
    } else {
      console.log('\n数据库中没有分类数据，需要添加分类');
      
      // 添加默认分类
      const defaultCategory = await BookCategory.create({
        name: '计算机科学',
        description: '计算机相关书籍',
        parentId: null
      });
      console.log(`\n已添加默认分类: ${defaultCategory.name} (ID: ${defaultCategory.id})`);
      
      // 更新所有书籍的categoryId为默认分类ID
      await Book.update(
        { categoryId: defaultCategory.id },
        { where: { categoryId: null } }
      );
      console.log('\n已更新所有书籍的分类为默认分类');
    }
    
    // 检查书籍的categoryId
    console.log('\n检查书籍的分类ID:');
    const books = await Book.findAll({
      attributes: ['id', 'title', 'categoryId'],
      include: [{ model: BookCategory, as: 'category' }]
    });
    books.forEach((book, index) => {
      console.log(`${index + 1}. ${book.title} - categoryId: ${book.categoryId}, category: ${book.category ? book.category.name : '无'}`);
    });
    
    // 测试带关联的搜索
    console.log('\n测试带关联的搜索 JavaScript:');
    const searchResult = await Book.findAll({
      where: {
        [Sequelize.Op.or]: [
          { title: { [Sequelize.Op.like]: '%JavaScript%' } },
          { author: { [Sequelize.Op.like]: '%JavaScript%' } },
          { isbn: { [Sequelize.Op.like]: '%JavaScript%' } }
        ]
      },
      include: [{ model: BookCategory, as: 'category' }]
    });
    console.log(`搜索结果: ${searchResult.length} 条`);
    searchResult.forEach((book, index) => {
      console.log(`${index + 1}. ${book.title} by ${book.author} (分类: ${book.category ? book.category.name : '无'})`);
    });
    
  } catch (error) {
    console.error('检查分类数据失败:', error.message);
    console.error(error.stack);
  } finally {
    await sequelize.close();
  }
}

// 执行检查
checkCategories();
