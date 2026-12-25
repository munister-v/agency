// Signs that a company could use a web developer: their words, in the order of the matrix. The weights lie in lib/needs.mjs, the grounds in needs-why.js.
export const GROUPS = [["Сайта нет или он не работает", ["page", "nosite", "guess", "dir", "taken", "gone", "stub", "down", "cert"]], ["Работает с ошибками", ["noindex", "half", "broken"]], ["Сайт устарел", ["mobile", "https", "ancient", "stale", "old"]], ["Сделан наспех", ["free", "maker", "thin", "nodesc", "mail"]], ["Не хватает для дела", ["nobook", "noshop", "nomenu", "nowrite", "notel", "nolangs"]]];
const WORDS = {
  page: ["Вместо сайта страница в соцсети", "A social page instead of a site"], nosite: ["Сайт не найден", "No website found"], guess: ["Сайта нет в базах", "No website on record"], gone: ["По адресу сайта ничего нет", "Nothing at the site's address"], stub: ["Вместо сайта заглушка", "A placeholder instead of a site"],
  dir: ["Вместо сайта чужая площадка", "Somebody else's platform instead of a site"], taken: ["На адресе сайта казино", "A casino at the site's address"],
  down: ["Сайт не открывается", "The site does not open"], cert: ["Браузер предупреждает об опасности", "Browsers warn visitors off"], mobile: ["Не для телефона", "Not made for phones"], https: ["Нет https", "No https"],
  ancient: ["Не обновлялся 8 лет и больше", "Not updated for 8 years or more"], stale: ["Давно не обновлялся", "Not updated for years"], old: ["Старая вёрстка", "Outdated code"], free: ["Сайт на бесплатном адресе", "Free subdomain"],
  maker: ["Простой конструктор", "Basic site builder"], thin: ["Почти пустая главная", "Nearly empty front page"], nodesc: ["Нет описания для поиска", "No description for search"], mail: ["Почта на бесплатном ящике", "Free mailbox"],
  noindex: ["Закрыт от поиска", "Hidden from search"], half: ["Адрес из справочников не работает", "The listed address does not work"], broken: ["Страница из меню не открывается", "A page of the menu does not open"],
  nobook: ["Нет записи или брони", "No online booking"], noshop: ["Нет покупки на сайте", "No online shop"], nomenu: ["Не видно меню", "No menu in sight"], nowrite: ["Некуда написать", "No way to write"], notel: ["Телефон нельзя нажать", "Phone cannot be tapped"], nolangs: ["Только один язык", "One language only"],
};
export const NEEDS = GROUPS.flatMap((g) => g[1]);
export const PRIORITY = [["high", "Высокий", "High", 60], ["mid", "Средний", "Medium", 40], ["low", "Низкий", "Low", 22]];
export const levelOf = (n) => PRIORITY.find((p) => n >= p[3])?.[0] || "";
export const wordOf = (k, en = false) => WORDS[k]?.[en ? 1 : 0] || "";
const PAGES = new Set(["nobook", "noshop", "nomenu", "nowrite", "nolangs"]); // their detail is how many pages were looked at
// "down:404,mail" → [["down", "404"], ["mail", undefined]]
export const signsOf = (s) => String(s || "").split(",").map((x) => x.split(":")).filter(([k]) => WORDS[k]);
export const reasons = (s, en = false) => signsOf(s).map(([k, d]) => wordOf(k, en) + (d && !PAGES.has(k) ? (k === "stale" || k === "ancient" ? `${en ? ", since " : ", с "}${d}` : `: ${d}`) : ""));
// what kind of work it is
export const OFFERS = [["new", "Новый сайт", "New website"], ["back", "Вернуть сайт", "Bring the site back"], ["fix", "Починить сайт", "Repair the site"], ["redo", "Переделать сайт", "Rebuild the site"], ["add", "Доработать сайт", "Improve the site"]];
const KIND = { page: "new", nosite: "new", guess: "new", dir: "new", stub: "new", gone: "back", taken: "back", down: "fix", cert: "fix", old: "redo", ancient: "redo" };
export function offerOf(s) { const l = signsOf(s).map((x) => x[0]); return !l.length ? "" : KIND[l[0]] && !["old", "ancient"].includes(l[0]) ? KIND[l[0]] : l.some((k) => KIND[k] === "redo") || (l.includes("mobile") && l.includes("https")) ? "redo" : l.some((k) => ["noindex", "half", "broken"].includes(k)) ? "fix" : "add"; }
export const offerWord = (s, en = false) => OFFERS.find((o) => o[0] === offerOf(s))?.[en ? 2 : 1] || "";
