export const roleNames: Record<string, { hi: string; en: string }> = {
  super_admin: { hi: "सुपर एडमिन", en: "Super Admin" },
  admin: { hi: "एडमिन", en: "Admin" },
  chief_editor: { hi: "मुख्य संपादक", en: "Chief Editor" },
  section_editor: { hi: "सेक्शन संपादक", en: "Section Editor" },
  reporter: { hi: "रिपोर्टर", en: "Reporter" },
};
export const memberCode = (id: string) => `NK-${id.slice(0, 8).toUpperCase()}`;

/** जनता को दिखने वाला पद: चुना हुआ पद, नहीं तो role; admin का role कभी नहीं दिखता। */
export const publicTitle = (lang: "hi" | "en", designation: string | null, role: string | null) =>
  designation || (role && role !== "super_admin" && role !== "admin" ? roleNames[role]?.[lang] : "") || "";
