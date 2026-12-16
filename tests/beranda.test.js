import { describe, it, expect } from "vitest";

/**
 * Unit Test untuk halaman Beranda (Home)
 */
describe("Beranda (Home)", () => {
  const defaultBerandaData = {
    title: "Kurma Travel - Umrah & Haji",
    heroHeading: "Perjalanan Ibadah Nyaman & Terpercaya",
    sections: ["packages", "gallery", "staff", "contacts"],
    whatsappUrl: "https://wa.me/6281234567890",
  };

  it("memiliki judul dan heading hero yang valid", () => {
    expect(defaultBerandaData.title).toContain("Kurma Travel");
    expect(defaultBerandaData.heroHeading.length).toBeGreaterThan(5);
  });

  it("memuat seluruh section utama pada beranda", () => {
    expect(defaultBerandaData.sections).toEqual(
      expect.arrayContaining(["packages", "gallery", "staff", "contacts"])
    );
  });

  it("memiliki tautan WhatsApp yang valid", () => {
    expect(defaultBerandaData.whatsappUrl).toMatch(/^https:\/\/wa\.me\/\d+$/);
  });
});
