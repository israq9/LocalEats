const PostSchema = new mongooseUser.Schema({
  userId: { type: mongooseUser.Schema.Types.ObjectId, ref: 'User' },
  image: String,
  caption: String,
  likes: [{ type: mongooseUser.Schema.Types.ObjectId, ref: 'User' }],
  comments: [{ userId: mongooseUser.Schema.Types.ObjectId, text: String }],
}, { timestamps: true });
const Post = mongooseUser.model('Post', PostSchema);