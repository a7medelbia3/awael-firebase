// Turns a pasted YouTube or Google Drive link into an embeddable URL and a thumbnail.
// Returns null for any other link. Drive files must be shared as "Anyone with the link".
export function parseLink(u) {
  u = String(u || "").trim(); let m;
  if ((m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/)))
    return { kind: "youtube", id: m[1], embed: "https://www.youtube.com/embed/" + m[1],
             thumb: "https://img.youtube.com/vi/" + m[1] + "/hqdefault.jpg" };
  if ((m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]+)/)))
    return { kind: "drive", id: m[1], embed: "https://drive.google.com/file/d/" + m[1] + "/preview", thumb: "" };
  return null;
}
