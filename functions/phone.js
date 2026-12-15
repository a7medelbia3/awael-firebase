// Normalizes a phone number to the digits-only international form wa.me needs (Egyptian numbers by default).
function toWa(input) {
  let s = String(input || "").replace(/[٠-٩]/g, c => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[^\d+]/g, "");
  const plus = s.startsWith("+");
  let d = s.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (!plus && /^01[0125]\d{8}$/.test(d)) d = "20" + d.slice(1);
  return /^[1-9]\d{9,14}$/.test(d) ? d : null;
}
module.exports = { toWa };
