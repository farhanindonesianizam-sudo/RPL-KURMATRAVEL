import { describe, it, expect } from "vitest";

/**
 * Unit Test untuk fitur Galeri (Gallery)
 */
describe("Galeri Dokumentasi", () => {
  const sampleGallery = [
    {
      id: 1,
      title: "Keberangkatan Jamaah Januari",
      imageUrl: "/images/galeri-1.jpg",
      category: "Umroh",
      isVisible: true,
    },
    {
      id: 2,
      title: "Manasik Haji",
      imageUrl: "/images/galeri-2.jpg",
      category: "Haji",
      isVisible: true,
    },
    {
      id: 3,
      title: "Draft Dokumentasi",
      imageUrl: "/images/galeri-3.jpg",
      category: "Umroh",
      isVisible: false,
    },
  ];

  const filterVisibleGallery = (items, category = "All") =>
    items.filter(
      (item) =>
        item.isVisible && (category === "All" || item.category === category)
    );

  it("hanya menampilkan item galeri yang berstatus visible", () => {
    const visible = filterVisibleGallery(sampleGallery);
    expect(visible).toHaveLength(2);
  });

  it("dapat memfilter galeri berdasarkan kategori", () => {
    const umrohOnly = filterVisibleGallery(sampleGallery, "Umroh");
    expect(umrohOnly).toHaveLength(1);
    expect(umrohOnly[0].title).toBe("Keberangkatan Jamaah Januari");
  });

  it("memastikan setiap item galeri memiliki URL gambar yang valid", () => {
    for (const item of sampleGallery) {
      expect(item.imageUrl).toMatch(/\.(jpg|jpeg|png|webp)$/i);
    }
  });
});
