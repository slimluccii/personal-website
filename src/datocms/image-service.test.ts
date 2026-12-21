import { describe, expect, test } from "vite-plus/test";
import { imageUrl } from "./image-service";

const src = "/img/117827/1781722127-postnl-cover.png";

describe("imageUrl", () => {
  test("names the size, crop and format, so the URL alone decides what DatoCMS returns", () => {
    expect(imageUrl({ src, width: 800, height: 450, format: "avif" })).toBe(
      `${src}?w=800&h=450&fit=crop&fm=avif`,
    );
  });

  test("keeps the parameters already on the URL, such as the focal point", () => {
    const url = imageUrl({
      src: `${src}?crop=focalpoint&fp-x=0.3&fp-y=0.6`,
      width: 280,
      height: 158,
      format: "webp",
    });

    expect(url).toBe(`${src}?crop=focalpoint&fp-x=0.3&fp-y=0.6&w=280&h=158&fit=crop&fm=webp`);
  });

  test("asks for jpg, which is what imgix calls JPEG", () => {
    expect(imageUrl({ src, width: 400, format: "jpeg" })).toBe(`${src}?w=400&fm=jpg`);
  });
});
