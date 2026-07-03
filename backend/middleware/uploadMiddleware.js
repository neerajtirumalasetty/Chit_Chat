import multer from "multer";

// Store files in memory (buffer) rather than disk — stream straight to
// Cloudinary, so we never need to write uploads to the server's filesystem.
const storage = multer.memoryStorage();

const ALLOWED_MIME_TYPES = [
  // images
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  // video
  "video/mp4",
  "video/webm",
  "video/quicktime",
  // audio / voice notes
  "audio/mpeg",
  "audio/wav",
  "audio/webm",
  "audio/ogg",
  // documents
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}`), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB per file
    files: 5, // max 5 attachments per message
  },
});

export const resolveMediaType = (mimetype) => {
  if (mimetype.startsWith("image/")) return "image";
  if (mimetype.startsWith("video/")) return "video";
  if (mimetype.startsWith("audio/")) return "audio"; 
  // voice_note is set explicitly by the client/route when relevant
  return "document";
};
