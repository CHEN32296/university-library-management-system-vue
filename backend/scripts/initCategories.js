const { sequelize } = require('../config/database');
const BookCategory = require('../models/BookCategory');

// 默认图书分类数据
const defaultCategories = [
  {
    name: '计算机科学',
    description: '计算机科学相关图书',
    parentId: null
  },
  {
    name: '文学',
    description: '文学作品',
    parentId: null
  },
  {
    name: '历史',
    description: '历史类图书',
    parentId: null
  },
  {
    name: '经济',
    description: '经济类图书',
    parentId: null
  },
  {
    name: '教育',
    description: '教育类图书',
    parentId: null
  },
  {
    name: '思想政治类',
    description: '思想政治教育相关图书',
    parentId: null
  },
  {
    name: '艺术',
    description: '艺术类图书',
    parentId: null
  },
  {
    name: '科学',
    description: '科学类图书',
    parentId: null
  },
  {
    name: '体育',
    description: '体育类图书',
    parentId: null
  },
  {
    name: '医学',
    description: '医学类图书',
    parentId: null
  }
];

// 初始化图书分类
async function initCategories() {
  try {
    // 连接数据库
    await sequelize.authenticate();
    console.log('✅ 数据库连接成功');

    // 检查是否已有分类数据
    const existingCategories = await BookCategory.findAll();
    if (existingCategories.length > 0) {
      console.log(`ℹ️  数据库中已有 ${existingCategories.length} 个图书分类，无需初始化`);
      console.log('📚 现有分类：', existingCategories.map(cat => cat.name));
      process.exit(0);
    }

    // 创建默认分类
    console.log('🔄 正在初始化图书分类...');
    await BookCategory.bulkCreate(defaultCategories);
    console.log('✅ 成功创建默认图书分类');

    // 验证创建结果
    const createdCategories = await BookCategory.findAll();
    console.log(`📚 创建的分类：`, createdCategories.map(cat => cat.name));
    console.log(`✅ 共创建 ${createdCategories.length} 个图书分类`);

    process.exit(0);
  } catch (error) {
    console.error('❌ 初始化图书分类失败：', error.message);
    process.exit(1);
  }
}

initCategories();