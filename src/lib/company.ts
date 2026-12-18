// The company behind the site. Dutch law (art. 3:15d BW, Handelsregisterwet) asks a web shop to show its
// legal name, address, KvK and VAT numbers and an email address. Fill these in before going live: empty
// fields are simply left out of the footer and the legal pages.
// PLACEHOLDERS: every value below except the brand is a stand-in. Replace all of them with the real
// registration details before the site goes live.
export const COMPANY = {
  brand: "Strojmebelboed",
  /** Name as registered at the Kamer van Koophandel, e.g. "Strojmebelboed B.V." */
  legalName: "Strojmebelboed",
  /** Street and number, postcode and town. */
  address: "Adres volgt, Nederland",
  kvk: "00000000",
  /** BTW-identificatienummer, e.g. NL000000000B01 */
  vat: "NL000000000B00",
  email: "info@strojmebelboed.example",
  phone: "+31 00 000 0000",
};

/** True once the stand-ins above are replaced by real details. */
export const companyFilled = () => !!(COMPANY.legalName && COMPANY.address && COMPANY.kvk && COMPANY.vat && COMPANY.email) && !/^0+$/.test(COMPANY.kvk) && !COMPANY.email.endsWith(".example");
