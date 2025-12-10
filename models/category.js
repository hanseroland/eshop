const mongoose = new require('mongoose');

const categorySchema = mongoose.Schema({
    name: { type: String, required: true },
    color: { type: String },
    icon: { type: String },
},
    { timestamps: true });

categorySchema.virtual('id').get(function () {
    return this._id.toHexString();
});

categorySchema.set('toJSON', {
    virtuals: true,
});

exports.Category = mongoose.model('Category', categorySchema);