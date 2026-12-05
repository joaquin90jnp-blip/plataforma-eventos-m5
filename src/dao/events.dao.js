import Event from "../models/Event.js";

export async function findAll({ limit = 20, offset = 0 } = {}) {
  return Event.find().sort({ date: 1 }).skip(offset).limit(limit).lean();
}

export async function findById(id) {
  return Event.findById(id);
}

export async function create(data) {
  return Event.create(data);
}

export async function updateById(id, data) {
  return Event.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
}

export async function deleteById(id) {
  return Event.findByIdAndDelete(id);
}
