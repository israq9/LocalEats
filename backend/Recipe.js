const RecipeSchema = new mongooseUser.Schema({
  title: String,
  ingredients: [String],
  steps: String,
  postedBy: { type: mongooseUser.Schema.Types.ObjectId, ref: 'User' },
  comments: [{ userId: mongooseUser.Schema.Types.ObjectId, text: String }],
}, { timestamps: true });
const Recipe = mongooseUser.model('Recipe', RecipeSchema);