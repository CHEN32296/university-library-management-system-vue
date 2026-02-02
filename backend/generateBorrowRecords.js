const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// 创建数据库连接
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'library.db'),
  logging: false
});

// 生成随机的日期范围
function getRandomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

// 生成真实的借阅记录数据
async function generateBorrowRecords() {
  try {
    // 连接到数据库
    await sequelize.authenticate();
    console.log('数据库连接成功！');

    // 获取现有的用户ID列表（包括学生和教师）
    const users = await sequelize.query('SELECT id FROM users WHERE role != \'admin\';', { type: sequelize.QueryTypes.SELECT });
    if (users.length === 0) {
      console.error('没有找到普通用户，请先创建用户！');
      return;
    }

    // 获取现有的图书ID列表
    const books = await sequelize.query('SELECT id FROM books;', { type: sequelize.QueryTypes.SELECT });
    if (books.length === 0) {
      console.error('没有找到图书，请先创建图书！');
      return;
    }

    console.log(`找到 ${users.length} 个用户和 ${books.length} 本图书`);

    // 生成借阅记录
    const recordCount = 20; // 要生成的借阅记录数量
    const borrowRecords = [];
    const today = new Date();

    for (let i = 0; i < recordCount; i++) {
      // 随机选择用户和图书
      const randomUser = users[Math.floor(Math.random() * users.length)];
      const randomBook = books[Math.floor(Math.random() * books.length)];
      
      // 生成借阅日期（最近3个月内）
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(today.getMonth() - 3);
      const borrowDate = getRandomDate(threeMonthsAgo, today);
      
      // 生成到期日期（借阅后30天）
      const dueDate = new Date(borrowDate);
      dueDate.setDate(dueDate.getDate() + 30);
      
      // 随机决定是否已归还（70%概率已归还）
      const isReturned = Math.random() > 0.3;
      let returnDate = null;
      let status = 'borrowed';
      
      if (isReturned) {
        // 生成归还日期（到期日期前后10天内）
        const returnDateStart = new Date(dueDate);
        returnDateStart.setDate(returnDateStart.getDate() - 10);
        const returnDateEnd = new Date(dueDate);
        returnDateEnd.setDate(returnDateEnd.getDate() + 10);
        returnDate = getRandomDate(returnDateStart, returnDateEnd);
        
        // 检查是否逾期
        if (returnDate > dueDate) {
          status = 'overdue';
        } else {
          status = 'returned';
        }
      }

      // 生成借阅记录
      borrowRecords.push({
        id: uuidv4(),
        userId: randomUser.id,
        bookId: randomBook.id,
        borrowDate: borrowDate,
        dueDate: dueDate,
        returnDate: returnDate,
        renewCount: Math.floor(Math.random() * 2), // 0或1次续借
        lateFee: returnDate > dueDate ? (Math.ceil((returnDate - dueDate) / (1000 * 60 * 60 * 24)) * 0.5).toFixed(2) : 0,
        status: status,
        damageStatus: Math.random() > 0.9 ? 'damaged' : 'normal', // 10%概率损坏
        damageFee: Math.random() > 0.9 ? (Math.random() * 50).toFixed(2) : 0,
        notes: Math.random() > 0.8 ? '无特殊说明' : '',
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    // 插入借阅记录数据
    for (const record of borrowRecords) {
      try {
        await sequelize.query(
          `INSERT INTO borrowRecords (
            id, userId, bookId, borrowDate, dueDate, returnDate, 
            renewCount, lateFee, status, damageStatus, damageFee, 
            notes, createdAt, updatedAt
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          {
            replacements: [
              record.id,
              record.userId,
              record.bookId,
              record.borrowDate,
              record.dueDate,
              record.returnDate,
              record.renewCount,
              record.lateFee,
              record.status,
              record.damageStatus,
              record.damageFee,
              record.notes,
              record.createdAt,
              record.updatedAt
            ],
            type: sequelize.QueryTypes.INSERT
          }
        );

        console.log(`成功插入借阅记录: 用户${record.userId.substring(0, 8)} 借阅图书${record.bookId.substring(0, 8)}`);
      } catch (error) {
        console.error(`插入借阅记录失败:`, error.message);
      }
    }

    console.log('\n所有借阅记录数据插入完成！');

    // 检查更新后的借阅记录总数
    const [borrowCount] = await sequelize.query('SELECT COUNT(*) as total FROM borrowRecords;', { type: sequelize.QueryTypes.SELECT });
    console.log(`更新后借阅记录总数: ${borrowCount.total}`);

  } catch (error) {
    console.error('生成借阅记录数据失败:', error);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行生成
if (require.main === module) {
  generateBorrowRecords();
}

module.exports = generateBorrowRecords;
