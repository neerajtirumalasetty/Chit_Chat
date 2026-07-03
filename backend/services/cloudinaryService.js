import cloudinary from "../config/cloudinary.js";

export const uploadBufferToCloudinary = (buffer, { folder = "chat-app", resourceType = "auto" } = {}) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    uploadStream.end(buffer);
  });
};

export const deleteFromCloudinary = (publicId, resourceType = "image") => {
  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
};


export const toCloudinaryResourceType = (mediaType) => {
  if (mediaType === "image") return "image";
  if (mediaType === "video") return "video";
  return "raw";
};
