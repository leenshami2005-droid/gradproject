const petFields = ["name", "species", "breed", "gender", "birthDate", "estimatedAge", "weight", "health"];

export function petImageUri(pet) {
  return pet?.imageUrl || pet?.image || null;
}

export function petPayload(data, editing = false) {
  const fields = {};
  for (const key of petFields) {
    if (data[key] !== undefined) fields[key] = data[key];
  }

  // Leave unchanged references alone, including legacy images without a public ID.
  if (editing && !("imageUrl" in data) && !("imagePublicId" in data)) return fields;

  const { imageUrl = null, imagePublicId = null } = data;
  if (imageUrl !== null || imagePublicId !== null) {
    if (typeof imageUrl !== "string" ||
        !/^https:\/\/res\.cloudinary\.com\/cavu5idb\/image\/upload\/\S+$/.test(imageUrl) ||
        typeof imagePublicId !== "string" || !imagePublicId.trim() || imagePublicId.length > 255) {
      throw new Error("Invalid pet image references");
    }
  }

  // Clear the old fallback on replacement or removal so it cannot reappear.
  if (editing) fields.image = null;
  return { ...fields, imageUrl, imagePublicId };
}
