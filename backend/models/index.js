const User = require('./User');
const BookCategory = require('./BookCategory');
const Book = require('./Book');
const BorrowRecord = require('./BorrowRecord');
const Reservation = require('./Reservation');
const Seat = require('./Seat');
const SeatReservation = require('./SeatReservation');
const { Message, UserMessage } = require('./Message');

// 设置关联关系

// Book 和 BookCategory 之间的关联
Book.belongsTo(BookCategory, {
  foreignKey: 'categoryId',
  as: 'category'
});
BookCategory.hasMany(Book, {
  foreignKey: 'categoryId',
  as: 'books'
});

// 导出所有模型
module.exports = {
  User,
  BookCategory,
  Book,
  BorrowRecord,
  Reservation,
  Seat,
  SeatReservation,
  Message,
  UserMessage
};