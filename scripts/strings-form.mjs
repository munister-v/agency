// The brief form: what the visitor can ask for, budget, timing and the way to reach them. One entry per language.
// svc order = SERVICES below (webauto is fifth); b order = BUDGETS; w order = WHENS; v order = VIAS.
export const SERVICES = ["app", "site", "consult", "audit", "webauto", "backend", "design", "support"];
export const BUDGETS = ["unsure", "<500", "500-1500", "1500-5000", "5000+"];
export const WHENS = ["asap", "month", "quarter", "flexible"];
export const VIAS = ["email", "telegram", "whatsapp", "phone"];

export const FX = {
  en: { need: "What do you need?", pick: "Pick one or more", svc: ["Mobile app", "Website", "Consulting", "Audit and automation", "Web automation", "Backend and API", "Design", "Support and updates"],
    budget: "Budget", b: ["Not sure yet", "Up to €500", "€500–1,500", "€1,500–5,000", "€5,000+"], when: "Timing", w: ["As soon as possible", "Within a month", "In 1–3 months", "No rush"],
    via: "Best way to reach you", v: ["Email", "Telegram", "WhatsApp", "Phone"] },
  de: { need: "Was brauchen Sie?", pick: "Eine oder mehrere Optionen", svc: ["Mobile App", "Website", "Beratung", "Audit und Automatisierung", "Web-Automatisierung", "Backend und API", "Design", "Support und Updates"],
    budget: "Budget", b: ["Noch unklar", "Bis 500 €", "500–1.500 €", "1.500–5.000 €", "Über 5.000 €"], when: "Zeitrahmen", w: ["So schnell wie möglich", "Innerhalb eines Monats", "In 1–3 Monaten", "Keine Eile"],
    via: "Am besten erreichbar per", v: ["E-Mail", "Telegram", "WhatsApp", "Telefon"] },
  pl: { need: "Czego potrzebujesz?", pick: "Wybierz jedno lub więcej", svc: ["Aplikacja mobilna", "Strona internetowa", "Konsulting", "Audyt i automatyzacja", "Automatyzacja webowa", "Backend i API", "Projekt graficzny", "Wsparcie i aktualizacje"],
    budget: "Budżet", b: ["Jeszcze nie wiem", "Do 500 €", "500–1500 €", "1500–5000 €", "Powyżej 5000 €"], when: "Termin", w: ["Jak najszybciej", "W ciągu miesiąca", "Za 1–3 miesiące", "Bez pośpiechu"],
    via: "Jak się z Tobą skontaktować", v: ["E-mail", "Telegram", "WhatsApp", "Telefon"] },
  es: { need: "¿Qué necesitas?", pick: "Elige una o varias", svc: ["App móvil", "Sitio web", "Consultoría", "Auditoría y automatización", "Automatización web", "Backend y API", "Diseño", "Soporte y actualizaciones"],
    budget: "Presupuesto", b: ["Aún no lo sé", "Hasta 500 €", "500–1.500 €", "1.500–5.000 €", "Más de 5.000 €"], when: "Plazo", w: ["Lo antes posible", "En un mes", "En 1–3 meses", "Sin prisa"],
    via: "Cómo prefieres que te contactemos", v: ["Correo", "Telegram", "WhatsApp", "Teléfono"] },
  it: { need: "Di cosa hai bisogno?", pick: "Scegline una o più", svc: ["App mobile", "Sito web", "Consulenza", "Audit e automazione", "Automazione web", "Backend e API", "Design", "Assistenza e aggiornamenti"],
    budget: "Budget", b: ["Non lo so ancora", "Fino a 500 €", "500–1.500 €", "1.500–5.000 €", "Oltre 5.000 €"], when: "Tempi", w: ["Il prima possibile", "Entro un mese", "Tra 1 e 3 mesi", "Senza fretta"],
    via: "Come preferisci essere contattato", v: ["Email", "Telegram", "WhatsApp", "Telefono"] },
  fr: { need: "De quoi avez-vous besoin ?", pick: "Choisissez une ou plusieurs options", svc: ["Application mobile", "Site web", "Conseil", "Audit et automatisation", "Automatisation web", "Backend et API", "Design", "Support et mises à jour"],
    budget: "Budget", b: ["Pas encore défini", "Jusqu’à 500 €", "500–1 500 €", "1 500–5 000 €", "Plus de 5 000 €"], when: "Délai", w: ["Dès que possible", "Dans le mois", "Dans 1 à 3 mois", "Pas pressé"],
    via: "Meilleur moyen de vous joindre", v: ["E-mail", "Telegram", "WhatsApp", "Téléphone"] },
  sr: { need: "Šta vam treba?", pick: "Izaberite jedno ili više", svc: ["Mobilna aplikacija", "Veb-sajt", "Konsalting", "Audit i automatizacija", "Veb-automatizacija", "Backend i API", "Dizajn", "Podrška i ažuriranja"],
    budget: "Budžet", b: ["Još ne znam", "Do 500 €", "500–1.500 €", "1.500–5.000 €", "Preko 5.000 €"], when: "Rok", w: ["Što pre", "U roku od mesec dana", "Za 1–3 meseca", "Bez žurbe"],
    via: "Kako da vas kontaktiramo", v: ["E-pošta", "Telegram", "WhatsApp", "Telefon"] },
  cs: { need: "Co potřebujete?", pick: "Vyberte jednu nebo více možností", svc: ["Mobilní aplikace", "Web", "Konzultace", "Audit a automatizace", "Webová automatizace", "Backend a API", "Design", "Podpora a aktualizace"],
    budget: "Rozpočet", b: ["Zatím nevím", "Do 500 €", "500–1 500 €", "1 500–5 000 €", "Nad 5 000 €"], when: "Termín", w: ["Co nejdříve", "Do měsíce", "Za 1–3 měsíce", "Nespěchá to"],
    via: "Jak vás nejlépe zastihnout", v: ["E-mail", "Telegram", "WhatsApp", "Telefon"] },
  ro: { need: "De ce aveți nevoie?", pick: "Alegeți una sau mai multe", svc: ["Aplicație mobilă", "Site web", "Consultanță", "Audit și automatizare", "Automatizare web", "Backend și API", "Design", "Suport și actualizări"],
    budget: "Buget", b: ["Nu știu încă", "Până la 500 €", "500–1.500 €", "1.500–5.000 €", "Peste 5.000 €"], when: "Termen", w: ["Cât mai repede", "În decurs de o lună", "În 1–3 luni", "Fără grabă"],
    via: "Cum vă contactăm cel mai bine", v: ["E-mail", "Telegram", "WhatsApp", "Telefon"] },
  bg: { need: "От какво имате нужда?", pick: "Изберете едно или повече", svc: ["Мобилно приложение", "Уебсайт", "Консултация", "Одит и автоматизация", "Уеб автоматизация", "Бекенд и API", "Дизайн", "Поддръжка и обновления"],
    budget: "Бюджет", b: ["Още не знам", "До 500 €", "500–1500 €", "1500–5000 €", "Над 5000 €"], when: "Срок", w: ["Възможно най-скоро", "До месец", "След 1–3 месеца", "Не бързаме"],
    via: "Как най-добре да се свържем", v: ["Имейл", "Telegram", "WhatsApp", "Телефон"] },
  pt: { need: "Do que precisa?", pick: "Escolha uma ou mais opções", svc: ["Aplicação móvel", "Site", "Consultoria", "Auditoria e automação", "Automação web", "Backend e API", "Design", "Suporte e atualizações"],
    budget: "Orçamento", b: ["Ainda não sei", "Até 500 €", "500–1500 €", "1500–5000 €", "Mais de 5000 €"], when: "Prazo", w: ["O mais depressa possível", "Dentro de um mês", "Em 1–3 meses", "Sem pressa"],
    via: "Melhor forma de contacto", v: ["E-mail", "Telegram", "WhatsApp", "Telefone"] },
  nl: { need: "Wat heeft u nodig?", pick: "Kies een of meer opties", svc: ["Mobiele app", "Website", "Advies", "Audit en automatisering", "Webautomatisering", "Backend en API", "Ontwerp", "Support en updates"],
    budget: "Budget", b: ["Nog niet zeker", "Tot € 500", "€ 500–1.500", "€ 1.500–5.000", "Meer dan € 5.000"], when: "Planning", w: ["Zo snel mogelijk", "Binnen een maand", "Over 1–3 maanden", "Geen haast"],
    via: "Hoe bereiken we u het best", v: ["E-mail", "Telegram", "WhatsApp", "Telefoon"] },
  tr: { need: "Neye ihtiyacınız var?", pick: "Bir veya birkaç seçenek seçin", svc: ["Mobil uygulama", "Web sitesi", "Danışmanlık", "Denetim ve otomasyon", "Web otomasyonu", "Backend ve API", "Tasarım", "Destek ve güncellemeler"],
    budget: "Bütçe", b: ["Henüz bilmiyorum", "500 €’ya kadar", "500–1.500 €", "1.500–5.000 €", "5.000 € üzeri"], when: "Zamanlama", w: ["En kısa sürede", "Bir ay içinde", "1–3 ay içinde", "Acelesi yok"],
    via: "Size nasıl ulaşalım", v: ["E-posta", "Telegram", "WhatsApp", "Telefon"] },
};
