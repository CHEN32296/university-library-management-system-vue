const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const BookCategory = require('./BookCategory');

const Book = sequelize.define('Book', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  author: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  isbn: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true
  },
  publisher: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  publishYear: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  coverImage: {
    type: DataTypes.STRING(255),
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
    type: DataTypes.STRING(50),
    allowNull: true
  },
  language: {
    type: DataTypes.STRING(20),
    allowNull: true,
    defaultValue: '中文'
  },
  pages: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('available', 'unavailable', 'not_for_borrow', 'damaged', 'lost'),
    allowNull: false,
    defaultValue: 'available'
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
  tableName: 'books',
  timestamps: true,
  indexes: [
    // 为频繁查询的字段添加索引
    { name: 'idx_books_title', fields: ['title'] },
    { name: 'idx_books_author', fields: ['author'] },
    { name: 'idx_books_isbn', fields: ['isbn'], unique: true },
    { name: 'idx_books_status', fields: ['status'] },
    { name: 'idx_books_publish_year', fields: ['publishYear'] },
    { name: 'idx_books_available_copies', fields: ['availableCopies'] }
  ]
});

module.exports = Book;