const BookingSchema = new mongooseUser.Schema({
  userId: { type: mongooseUser.Schema.Types.ObjectId, ref: 'User' },
  restaurantId: { type: mongooseUser.Schema.Types.ObjectId, ref: 'User' },
  time: Date,
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled'], default: 'pending' },
}, { timestamps: true });
const Booking = mongooseUser.model('Booking', BookingSchema);