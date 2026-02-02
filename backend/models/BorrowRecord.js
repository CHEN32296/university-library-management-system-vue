const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');
const Book = require('./Book');

const BorrowRecord = sequelize.define('BorrowRecord', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  bookId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'books',
      key: 'id'
    }
  },
  borrowDate: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  dueDate: {
    type: DataTypes.DATE,
    allowNull: false
  },
  returnDate: {
    type: DataTypes.DATE,
    allowNull: true
  },
  renewCount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  lateFee: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  status: {
    type: DataTypes.ENUM('borrowed', 'returned', 'overdue', 'renewed', 'returning', 'unreturned'),
    allowNull: false,
    defaultValue: 'borrowed'
  },
  damageStatus: {
    type: DataTypes.ENUM('normal', 'damaged', 'lost'),
    allowNull: false,
    defaultValue: 'normal'
  },
  damageFee: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  notes: {
    type: DataTypes.TEXT,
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
  tableName: 'borrowRecords',
  timestamps: true,
  indexes: [
    // 为频繁查询的字段添加索引
    { name: 'idx_borrow_records_user_id', fields: ['userId'] },
    { name: 'idx_borrow_records_book_id', fields: ['bookId'] },
    { name: 'idx_borrow_records_status', fields: ['status'] },
    { name: 'idx_borrow_records_due_date', fields: ['dueDate'] },
    { name: 'idx_borrow_records_borrow_date', fields: ['borrowDate'] },
    { name: 'idx_borrow_records_return_date', fields: ['returnDate'] },
    { name: 'idx_borrow_records_user_book', fields: ['userId', 'bookId'] },
    { name: 'idx_borrow_records_status_due_date', fields: ['status', 'dueDate'] }
  ]
});

// 关联关系
BorrowRecord.belongsTo(User, { as: 'user', foreignKey: 'userId' });
BorrowRecord.belongsTo(Book, { as: 'book', foreignKey: 'bookId' });

module.exports = BorrowRecord;