import sharp from "sharp";
export async function decode(bytes: Buffer) {
  const image = sharp(bytes, { limitInputPixels: 12000000, failOn: "warning" });
  const { format } = await image.metadata();
  if (format !== "png" && format !== "jpeg") throw Error("Unsupported image");
  const output = await image
    .rotate()
    .resize({
      width: 1024,
      height: 1024,
      fit: "inside",
      withoutEnlargement: true,
    })
    .toFormat(format)
    .toBuffer();
  return { bytes: output, type: "image/" + format };
}
