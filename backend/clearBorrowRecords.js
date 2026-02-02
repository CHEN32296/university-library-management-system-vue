const { BorrowRecord } = require('./models');

async function clearBorrowRecords() {
  try {
    // 清空所有借阅记录
    const deletedCount = await BorrowRecord.destroy({
      where: {}
    });
    
    console.log(`成功清空 ${deletedCount} 条借阅记录`);
  } catch (error) {
    console.error('清空借阅记录失败:', error.message);
  } finally {
    process.exit();
  }
}

clearBorrowRecords();
