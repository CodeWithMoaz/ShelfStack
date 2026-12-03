export const MAX_IMAGE_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_PROFILE_IMAGE_BYTES = MAX_IMAGE_FILE_BYTES;

export const readImageFile = (file, label = "Image") =>
  new Promise((resolve, reject) => {
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      reject(new Error("Choose a PNG or JPEG image."));
      return;
    }
    if (file.size > MAX_IMAGE_FILE_BYTES) {
      reject(new Error(`${label} must be 2 MB or smaller.`));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read this image. Please try another file."));
      }
    };
    reader.onerror = () =>
      reject(new Error("Could not read this image. Please try another file."));
    reader.readAsDataURL(file);
  });

export const readProfileImage = (file) => readImageFile(file, "Profile image");
