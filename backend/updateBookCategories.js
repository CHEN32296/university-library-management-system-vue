const { Book, BookCategory } = require('./models');

async function updateBookCategories() {
  try {
    console.log('开始更新图书分类...');
    
    // 检查是否已存在"计算机类"分类
    let computerCategory = await BookCategory.findOne({ where: { name: '计算机类' } });
    
    if (!computerCategory) {
      // 创建"计算机类"分类
      computerCategory = await BookCategory.create({
        name: '计算机类',
        parentId: null,
        description: '计算机相关图书分类'
      });
      console.log('创建分类成功: 计算机类');
    } else {
      console.log('分类已存在: 计算机类');
    }
    
    // 将所有图书的分类更新为"计算机类"
    const updatedCount = await Book.update(
      { categoryId: computerCategory.id },
      { where: {} }
    );
    
    console.log(`\n已将 ${updatedCount[0]} 本图书的分类更新为"计算机类"`);
    
    // 验证更新结果
    const allBooks = await Book.findAll({
      include: [{ model: BookCategory, as: 'category' }]
    });
    
    console.log('\n图书分类更新结果:');
    for (const book of allBooks) {
      console.log(`${book.title} - ${book.category?.name || '未分类'}`);
    }
    
  } catch (error) {
    console.error('更新图书分类失败:', error);
  } finally {
    process.exit();
  }
}

// 执行更新操作
updateBookCategories();
