const ChatSchema = new mongooseUser.Schema({
  users: [{ type: mongooseUser.Schema.Types.ObjectId, ref: 'User' }],
  messages: [{ sender: mongooseUser.Schema.Types.ObjectId, content: String, time: Date }],
});
const Chat = mongooseUser.model('Chat', ChatSchema);