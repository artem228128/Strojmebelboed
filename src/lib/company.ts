// The company behind the site. Dutch law (art. 3:15d BW, Handelsregisterwet) asks a web shop to show its
// legal name, address, KvK and VAT numbers and an email address. Fill these in before going live: empty
// fields are simply left out of the footer and the legal pages.
export const COMPANY = {
  brand: "Strojmebelboed",
  /** Name as registered at the Kamer van Koophandel, e.g. "Strojmebelboed B.V." */
  legalName: "",
  /** Street and number, postcode and town. */
  address: "",
  kvk: "",
  /** BTW-identificatienummer, e.g. NL000000000B01 */
  vat: "",
  email: "",
  phone: "",
};

export const companyFilled = () => !!(COMPANY.legalName && COMPANY.address && COMPANY.kvk && COMPANY.vat && COMPANY.email);
