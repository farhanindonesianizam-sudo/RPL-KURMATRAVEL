import { describe, it, expect } from "vitest";

/**
 * Unit Test untuk fitur Staf (Staff)
 */
describe("Informasi Tim & Staf", () => {
  const staffList = [
    {
      id: 1,
      name: "H. Ahmad Fauzi",
      role: "Direktur Utama",
      isVisible: true,
    },
    {
      id: 2,
      name: "Ustadz Budi Santoso",
      role: "Pembimbing Ibadah",
      isVisible: true,
    },
    {
      id: 3,
      name: "Staf Nonaktif",
      role: "Admin",
      isVisible: false,
    },
  ];

  const getActiveStaff = (list) => list.filter((member) => member.isVisible);

  it("hanya menampilkan staf yang aktif (visible)", () => {
    const active = getActiveStaff(staffList);
    expect(active).toHaveLength(2);
    expect(active.map((s) => s.name)).not.toContain("Staf Nonaktif");
  });

  it("memastikan setiap staf memiliki nama dan jabatan", () => {
    for (const member of staffList) {
      expect(member.name.trim().length).toBeGreaterThan(0);
      expect(member.role.trim().length).toBeGreaterThan(0);
    }
  });
});
