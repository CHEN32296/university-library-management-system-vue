const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { Book, BookCategory } = require('../models');
const { sequelize } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBookSearch, validateBookCreate, validateBookUpdate, validatePagination } = require('../middleware/validationMiddleware');
const { setCache, getCache, deleteCacheByPattern, refreshCache } = require('../services/cacheService');
const { CACHE_PREFIX } = require('../services/cacheService');

// 图书检索
router.get('/search', validateBookSearch, async (req, res) => {
  try {
    const { keyword, category, publisher, year, page = 1, limit = 10, sortBy = 'newest', availability = '' } = req.query;
    
    // 生成缓存键，使用请求参数作为缓存标识
    const cacheKey = `${CACHE_PREFIX.BOOKS}search_${keyword || 'all'}_${category || 'all'}_${publisher || 'all'}_${year || 'all'}_${page}_${limit}_${sortBy}_${availability}`;
    
    // 尝试从缓存获取数据
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      // 更新缓存过期时间，实现热点数据自动延长缓存
      refreshCache(cacheKey, 600);
      return res.json(cachedData);
    }
    
    const offset = (page - 1) * limit;
    const where = {};
    
    // 关键字搜索：模糊和精准结合，优化索引使用
    if (keyword) {
      where[Op.or] = [
        // 精准匹配：ISBN、图书ID（使用索引）
        { isbn: keyword },
        { id: keyword },
        // 模糊匹配：标题、作者、出版社（使用索引）
        { title: { [Op.like]: `%${keyword}%` } },
        { author: { [Op.like]: `%${keyword}%` } },
        { publisher: { [Op.like]: `%${keyword}%` } }
      ];
    }
    
    // 分类筛选（使用索引）
    if (category) {
      where.categoryId = category;
    }
    
    // 出版社筛选（使用索引）
    if (publisher) {
      where.publisher = { [Op.like]: `%${publisher}%` };
    }
    
    // 年份筛选（使用索引）
    if (year) {
      where.publishYear = year;
    }
    
    // 可用性筛选（使用索引）
    if (availability === 'available') {
      where.availableCopies = { [Op.gt]: 0 };
    } else if (availability === 'borrowed') {
      where.availableCopies = 0;
    }
    
    // 排序（使用索引）
    let order = [['createdAt', 'DESC']];
    
    switch (sortBy) {
      case 'newest':
        order = [['publishYear', 'DESC']];
        break;
      case 'oldest':
        order = [['publishYear', 'ASC']];
        break;
      case 'popular':
        // 这里可以根据借阅量排序，暂时使用默认排序
        order = [['createdAt', 'DESC']];
        break;
      case 'available':
        order = [['availableCopies', 'DESC']];
        break;
      default:
        order = [['createdAt', 'DESC']];
    }
    
    // 获取图书列表，优化查询性能
    const { count, rows } = await Book.findAndCountAll({
      where,
      include: [{
        model: BookCategory,
        as: 'category',
        required: false,
        attributes: ['id', 'name'] // 只返回分类ID和名称，减少数据传输
      }],
      attributes: ['id', 'title', 'author', 'publisher', 'publishYear', 'coverImage', 'totalCopies', 'availableCopies', 'isbn'], // 只返回必要字段
      offset,
      limit: parseInt(limit),
      order,
      // 优化查询性能的其他选项
      subQuery: false, // 禁用子查询，提高查询效率
      raw: true, // 返回原始数据，减少对象序列化开销
      nest: true // 将关联数据嵌套到结果中
    });
    
    // 构建统一格式的响应数据
    const pagination = {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(count / limit)
    };
    
    const cachedResponse = {
      success: true,
      message: '图书检索成功',
      data: {
        items: rows,
        pagination
      },
      timestamp: new Date().toISOString(),
      status: 200
    };
    
    // 设置缓存，有效期10分钟
    await setCache(cacheKey, cachedResponse, 600);
    
    // 使用统一的分页响应格式
    res.paginated(rows, count, page, limit, '图书检索成功');
  } catch (error) {
    res.error('搜索图书失败', 500, error.message);
  }
});

// 获取热门图书
router.get('/popular', async (req, res) => {
  try {
    // 生成缓存键
    const cacheKey = `${CACHE_PREFIX.POPULAR_BOOKS}top_4`;
    
    // 尝试从缓存获取数据
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }
    
    // 返回最新的4本图书
    const books = await Book.findAll({
      limit: 4,
      include: [{
        model: BookCategory,
        as: 'category',
        required: false,
        attributes: ['id', 'name'] // 只返回分类ID和名称
      }],
      attributes: ['id', 'title', 'author', 'publisher', 'publishYear', 'coverImage', 'availableCopies'], // 返回完整的图书信息
      order: [['createdAt', 'DESC']]
    });
    
    // 构建统一格式的响应数据
    const cachedResponse = {
      success: true,
      message: '获取热门图书成功',
      data: books,
      timestamp: new Date().toISOString(),
      status: 200
    };
    
    // 设置缓存，有效期15分钟
    await setCache(cacheKey, cachedResponse, 900);
    
    // 使用统一的成功响应格式
    res.success(books, '获取热门图书成功');
  } catch (error) {
    res.error('获取热门图书失败', 500, error.message);
  }
});

// 获取图书分类
router.get('/categories', async (req, res) => {
  try {
    // 生成缓存键
    const cacheKey = `${CACHE_PREFIX.CATEGORIES}all`;
    
    // 尝试从缓存获取数据
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }
    
    const categories = await BookCategory.findAll({
      include: [{ 
        model: BookCategory, 
        as: 'children',
        attributes: ['id', 'name', 'parentId'] // 只返回分类ID、名称和父ID
      }],
      attributes: ['id', 'name', 'parentId'] // 只返回分类ID、名称和父ID
    });
    
    // 构建统一格式的响应数据
    const cachedResponse = {
      success: true,
      message: '获取图书分类成功',
      data: categories,
      timestamp: new Date().toISOString(),
      status: 200
    };
    
    // 设置缓存，有效期30分钟（分类数据不常变化）
    await setCache(cacheKey, cachedResponse, 1800);
    
    // 使用统一的成功响应格式
    res.success(categories, '获取图书分类成功');
  } catch (error) {
    res.error('获取图书分类失败', 500, error.message);
  }
});

// 获取图书馆统计数据（无需登录）
router.get('/statistics', async (req, res) => {
  try {
    // 生成缓存键
    const cacheKey = `${CACHE_PREFIX.SYSTEM}statistics`;
    
    // 尝试从缓存获取数据
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }
    
    // 获取图书总数（总副本数）
    const totalBooks = await Book.sum('totalCopies');
    
    // 获取可借图书数
    const availableBooks = await Book.sum('availableCopies');
    
    // 获取总借阅量
    const { BorrowRecord } = require('../models');
    const totalBorrows = await BorrowRecord.count();
    
    // 获取热门分类（简化实现）
    // 获取所有分类
    const categories = await BookCategory.findAll();
    
    // 获取所有图书，包含分类信息
    const allBooks = await Book.findAll({
      include: [{ 
        model: BookCategory, 
        as: 'category',
        attributes: ['id', 'name']
      }]
    });
    
    // 手动计算每个分类的图书数量
    const categoryBookCounts = {};
    allBooks.forEach(book => {
      if (book.category) {
        const categoryId = book.category.id;
        categoryBookCounts[categoryId] = (categoryBookCounts[categoryId] || 0) + 1;
      }
    });
    
    // 找出图书数量最多的分类
    let popularCategory = '综合类';
    let maxBookCount = 0;
    
    categories.forEach(category => {
      const bookCount = categoryBookCounts[category.id] || 0;
      if (bookCount > maxBookCount) {
        maxBookCount = bookCount;
        popularCategory = category.name;
      }
    });
    
    // 构建统一格式的响应数据
    const statsData = {
      totalBooks,
      availableBooks,
      popularCategory,
      totalBorrows
    };
    
    const cachedResponse = {
      success: true,
      message: '获取图书馆统计数据成功',
      data: statsData,
      timestamp: new Date().toISOString(),
      status: 200
    };
    
    // 设置缓存，有效期5分钟
    await setCache(cacheKey, cachedResponse, 300);
    
    // 使用统一的成功响应格式
    res.success(statsData, '获取图书馆统计数据成功');
  } catch (error) {
    res.error('获取图书馆统计数据失败', 500, error.message);
  }
});

// 获取图书详情
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // 生成缓存键
    const cacheKey = `${CACHE_PREFIX.BOOK}${id}`;
    
    // 尝试从缓存获取数据
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }
    
    const book = await Book.findByPk(id, {
      include: [{ 
        model: BookCategory, 
        as: 'category',
        required: false,
        attributes: ['id', 'name'] // 只返回分类ID和名称
      }],
      attributes: ['id', 'title', 'author', 'isbn', 'publisher', 'publishYear', 'coverImage', 'description', 'totalCopies', 'availableCopies', 'location', 'language', 'pages', 'price', 'categoryId'] // 只返回必要字段
    });
    
    if (!book) {
      return res.error('图书不存在', 404);
    }
    
    // 构建统一格式的响应数据
    const cachedResponse = {
      success: true,
      message: '获取图书详情成功',
      data: book,
      timestamp: new Date().toISOString(),
      status: 200
    };
    
    // 设置缓存，有效期10分钟
    await setCache(cacheKey, cachedResponse, 600);
    
    // 使用统一的成功响应格式
    res.success(book, '获取图书详情成功');
  } catch (error) {
    res.error('获取图书详情失败', 500);
  }
});

// 获取图书列表（用于管理员页面）
router.get('/', validatePagination, async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword, categoryId } = req.query;
    const offset = (page - 1) * limit;
    const where = {};
    
    // 生成缓存键
    const cacheKey = `${CACHE_PREFIX.BOOKS}admin_${keyword || 'all'}_${categoryId || 'all'}_${page}_${limit}`;
    
    // 尝试从缓存获取数据
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }
    
    // 关键字搜索：模糊和精准结合
    if (keyword) {
      where[Op.or] = [
        // 精准匹配：ISBN、图书ID
        { isbn: keyword },
        { id: keyword },
        // 模糊匹配：标题、作者、出版社
        { title: { [Op.like]: `%${keyword}%` } },
        { author: { [Op.like]: `%${keyword}%` } },
        { publisher: { [Op.like]: `%${keyword}%` } }
      ];
    }
    
    if (categoryId && categoryId !== 'all') {
      where.categoryId = categoryId;
    }
    
    const { count, rows } = await Book.findAndCountAll({
      where,
      include: [{ 
        model: BookCategory, 
        as: 'category',
        required: false,
        attributes: ['id', 'name'] // 只返回分类ID和名称
      }],
      attributes: ['id', 'title', 'author', 'isbn', 'publisher', 'publishYear', 'coverImage', 'totalCopies', 'availableCopies', 'status'], // 只返回管理员页面所需字段
      offset,
      limit: parseInt(limit),
      order: [['createdAt', 'DESC']]
    });
    
    // 构建统一格式的响应数据
    const pagination = {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(count / limit)
    };
    
    const cachedResponse = {
      success: true,
      message: '获取图书列表成功',
      data: {
        items: rows,
        pagination
      },
      timestamp: new Date().toISOString(),
      status: 200
    };
    
    // 设置缓存，有效期5分钟（管理员页面缓存时间较短）
    await setCache(cacheKey, cachedResponse, 300);
    
    // 使用统一的分页响应格式
    res.paginated(rows, count, page, limit, '获取图书列表成功');
  } catch (error) {
    res.error('获取图书列表失败', 500);
  }
});

// 添加新书（管理员）
router.post('/', authenticate, authorize('admin'), validateBookCreate, async (req, res) => {
  try {
    const { title, author, isbn, publisher, publishYear, coverImage, description, 
            totalCopies, location, language, pages, price, categoryId } = req.body;
    
    // 检查ISBN是否已存在
    const existingBook = await Book.findOne({ where: { isbn } });
    if (existingBook) {
      return res.error('ISBN已存在', 400);
    }
    
    // 创建图书
    const book = await Book.create({
      title,
      author,
      isbn,
      publisher,
      publishYear,
      coverImage,
      description,
      totalCopies,
      availableCopies: totalCopies,
      location,
      language,
      pages,
      price,
      categoryId
    });
    
    // 清除相关缓存
    await deleteCacheByPattern(`${CACHE_PREFIX.BOOKS}*`); // 清除图书列表缓存
    await deleteCacheByPattern(`${CACHE_PREFIX.POPULAR_BOOKS}*`); // 清除热门图书缓存
    await deleteCacheByPattern(`${CACHE_PREFIX.SYSTEM}*`); // 清除统计数据缓存
    
    const logger = require('../config/logger');
    logger.info('添加图书成功', { bookId: book.id, title: book.title, adminId: req.user.id });
    // 使用统一的成功响应格式，创建操作返回201状态码
    res.success(book, '添加图书成功', 201);
  } catch (error) {
    const logger = require('../config/logger');
    logger.error('添加图书失败', { error: error.message, stack: error.stack });
    res.error('添加图书失败', 500, error.message);
  }
});

// 编辑图书信息（管理员）
router.put('/:id', authenticate, authorize('admin'), validateBookUpdate, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, author, isbn, publisher, publishYear, coverImage, description, 
            totalCopies, location, language, pages, price, categoryId, status } = req.body;
    
    // 查找图书
    const book = await Book.findByPk(id);
    if (!book) {
      return res.error('图书不存在', 404);
    }
    
    // 检查ISBN是否已被其他图书使用
    if (isbn && isbn !== book.isbn) {
      const existingBook = await Book.findOne({ where: { isbn, id: { [Op.ne]: id } } });
      if (existingBook) {
        return res.error('ISBN已被其他图书使用', 400);
      }
    }
    
    // 计算新的可借数量
    const borrowedCount = book.totalCopies - book.availableCopies;
    const newAvailableCopies = Math.max(0, totalCopies - borrowedCount);
    
    // 更新图书信息
    await book.update({
      title,
      author,
      isbn,
      publisher,
      publishYear,
      coverImage,
      description,
      totalCopies,
      availableCopies: newAvailableCopies,
      location,
      language,
      pages,
      price,
      categoryId,
      status
    });
    
    // 清除相关缓存
    await deleteCacheByPattern(`${CACHE_PREFIX.BOOK}${id}`); // 清除单本图书缓存
    await deleteCacheByPattern(`${CACHE_PREFIX.BOOKS}*`); // 清除图书列表缓存
    await deleteCacheByPattern(`${CACHE_PREFIX.POPULAR_BOOKS}*`); // 清除热门图书缓存
    await deleteCacheByPattern(`${CACHE_PREFIX.SYSTEM}*`); // 清除统计数据缓存
    
    const logger = require('../config/logger');
    logger.info('编辑图书成功', { bookId: id, adminId: req.user.id });
    // 使用统一的成功响应格式
    res.success(book, '编辑图书成功');
  } catch (error) {
    const logger = require('../config/logger');
    logger.error('编辑图书失败', { error: error.message, stack: error.stack, bookId: req.params.id });
    res.error('编辑图书失败', 500, error.message);
  }
});

// 删除图书记录（管理员）
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    
    // 查找图书
    const book = await Book.findByPk(id);
    if (!book) {
      return res.error('图书不存在', 404);
    }
    
    // 检查是否有未归还的借阅记录
    const { BorrowRecord } = require('../models');
    const activeBorrows = await BorrowRecord.count({
      where: {
        bookId: id,
        status: { [Op.in]: ['borrowed', 'overdue', 'renewed', 'returning'] }
      }
    });
    
    if (activeBorrows > 0) {
      return res.error('该图书有未归还的借阅记录，无法删除', 400);
    }
    
    // 删除图书
    await book.destroy();
    
    // 清除相关缓存
    await deleteCacheByPattern(`${CACHE_PREFIX.BOOK}${id}`); // 清除单本图书缓存
    await deleteCacheByPattern(`${CACHE_PREFIX.BOOKS}*`); // 清除图书列表缓存
    await deleteCacheByPattern(`${CACHE_PREFIX.POPULAR_BOOKS}*`); // 清除热门图书缓存
    await deleteCacheByPattern(`${CACHE_PREFIX.SYSTEM}*`); // 清除统计数据缓存
    
    const logger = require('../config/logger');
    logger.info('删除图书成功', { bookId: id, adminId: req.user.id });
    // 使用统一的成功响应格式，删除操作不需要返回数据
    res.success(null, '删除图书成功');
  } catch (error) {
    const logger = require('../config/logger');
    logger.error('删除图书失败', { error: error.message, stack: error.stack, bookId: req.params.id });
    res.error('删除图书失败', 500, error.message);
  }
});

module.exports = router;