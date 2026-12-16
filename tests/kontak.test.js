import { describe, it, expect } from "vitest";

/**
 * Unit Test untuk fitur Kontak (Contacts)
 */
describe("Kontak Perusahaan", () => {
  const contactInfo = {
    phone: "+62 812-3456-7890",
    email: "info@kurmatravel.id",
    address: "Jl. Contoh No. 123, Jakarta",
    whatsappNumber: "6281234567890",
  };

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const buildWhatsAppLink = (number, message = "") => {
    const cleanNumber = number.replace(/\D/g, "");
    const encoded = encodeURIComponent(message);
    return message
      ? `https://wa.me/${cleanNumber}?text=${encoded}`
      : `https://wa.me/${cleanNumber}`;
  };

  it("memvalidasi format email kontak dengan benar", () => {
    expect(isValidEmail(contactInfo.email)).toBe(true);
    expect(isValidEmail("email-tidak-valid")).toBe(false);
  });

  it("memastikan alamat dan nomor telepon tidak kosong", () => {
    expect(contactInfo.address.trim().length).toBeGreaterThan(0);
    expect(contactInfo.phone.trim().length).toBeGreaterThan(0);
  });

  it("membentuk tautan WhatsApp dengan pesan ter-encode", () => {
    const link = buildWhatsAppLink(
      contactInfo.whatsappNumber,
      "Halo Kurma Travel"
    );
    expect(link).toBe("https://wa.me/6281234567890?text=Halo%20Kurma%20Travel");
  });
});
