const { Book, BookCategory } = require('../models');
const { sequelize } = require('../config/database');

// 新的图书分类列表
const newCategories = [
  { name: '思想政治类', description: '思想政治教育相关图书' },
  { name: '经济管理类', description: '经济管理相关图书' },
  { name: '文史哲类', description: '文学、历史、哲学相关图书' },
  { name: '教育学习类', description: '教育学习相关图书' },
  { name: '艺术体育类', description: '艺术、体育相关图书' },
  { name: '理工科技类', description: '理工科科技相关图书' },
  { name: '工程技术类', description: '工程技术相关图书' },
  { name: '医药生活类', description: '医药、生活相关图书' },
  { name: '农业交通类', description: '农业、交通相关图书' },
  { name: '综合类', description: '其他综合类图书' }
];

async function updateCategories() {
  try {
    // 连接数据库
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    // 开始事务
    await sequelize.transaction(async (transaction) => {
      console.log('\n=== 开始更新图书分类 ===\n');
      
      // 1. 删除所有现有图书分类
      console.log('1. 删除现有分类...');
      await BookCategory.destroy({
        where: {},
        transaction
      });
      console.log('现有分类删除完成\n');
      
      // 2. 创建新的分类
      console.log('2. 创建新分类...');
      const createdCategories = await BookCategory.bulkCreate(newCategories, {
        transaction
      });
      
      // 输出创建的分类
      console.log('创建的分类列表:');
      createdCategories.forEach((category, index) => {
        console.log(`${index + 1}. ${category.name} (ID: ${category.id})`);
      });
      console.log();
      
      // 3. 查找工程技术类分类
      const engineeringCategory = createdCategories.find(category => category.name === '工程技术类');
      if (!engineeringCategory) {
        throw new Error('未找到工程技术类分类');
      }
      console.log(`3. 找到工程技术类分类: ${engineeringCategory.name} (ID: ${engineeringCategory.id})\n`);
      
      // 4. 将所有图书更新到工程技术类
      console.log('4. 更新所有图书到工程技术类...');
      const updatedCount = await Book.update({
        categoryId: engineeringCategory.id
      }, {
        where: {},
        transaction
      });
      console.log(`成功更新 ${updatedCount[0]} 本图书到工程技术类\n`);
      
      // 5. 验证更新结果
      console.log('5. 验证更新结果...');
      const booksCount = await Book.count({
        where: { categoryId: engineeringCategory.id },
        transaction
      });
      console.log(`当前工程技术类图书数量: ${booksCount}`);
      
      // 6. 检查所有图书分类
      const allBooks = await Book.count({
        transaction
      });
      console.log(`图书馆总图书数量: ${allBooks}`);
      
      console.log('\n=== 图书分类更新完成 ===');
      console.log(`创建了 ${createdCategories.length} 个新分类`);
      console.log(`将 ${booksCount} 本图书添加到工程技术类`);
    });
    
  } catch (error) {
    console.error('更新图书分类失败:', error);
    process.exit(1);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
    process.exit(0);
  }
}

// 执行更新
updateCategories();
