import { describe, it, expect } from "vitest";

/**
 * Unit Test untuk fitur Paket (Packages)
 */
describe("Paket Umroh & Haji", () => {
  const samplePackages = [
    {
      id: 1,
      name: "Paket Umroh Reguler 9 Hari",
      price: 25000000,
      durationDays: 9,
      isArchived: false,
      isVisible: true,
    },
    {
      id: 2,
      name: "Paket Haji Khusus",
      price: 150000000,
      durationDays: 25,
      isArchived: false,
      isVisible: true,
    },
    {
      id: 3,
      name: "Paket Promo Lama",
      price: 20000000,
      durationDays: 9,
      isArchived: true,
      isVisible: false,
    },
  ];

  const getActivePackages = (packages) =>
    packages.filter((pkg) => !pkg.isArchived && pkg.isVisible);

  const formatRupiah = (amount) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount);

  it("hanya menampilkan paket yang aktif dan tidak diarsipkan", () => {
    const active = getActivePackages(samplePackages);
    expect(active).toHaveLength(2);
    expect(active.map((p) => p.id)).toEqual([1, 2]);
  });

  it("memastikan harga dan durasi setiap paket bernilai positif", () => {
    for (const pkg of samplePackages) {
      expect(pkg.price).toBeGreaterThan(0);
      expect(pkg.durationDays).toBeGreaterThan(0);
    }
  });

  it("memformat harga paket ke format Rupiah dengan benar", () => {
    const formatted = formatRupiah(25000000);
    expect(formatted).toContain("25.000.000");
  });
});
