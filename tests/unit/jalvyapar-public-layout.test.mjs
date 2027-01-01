import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../../"+p, import.meta.url),"utf8");
test("signature homepage owns its pricing background instead of inheriting the light legacy section",()=>{
 const legacy=read("src/features/landing/styles/public-section-design.css");
 const signature=read("src/features/landing/styles/landing-signature.css");
 assert.match(legacy,/\.al-home:not\(\.jv-signature-home\) main>section#pricing>\.al-pricing/);
 assert.match(signature,/\.jv-signature-home \.jv-pricing-panel\{[^}]*background:linear-gradient\(125deg,#0b2942,#13485c 56%,#126c76\)/);
});
test("compact footer keeps the real navigation accessible through mobile disclosure buttons",()=>{
 const footer=read("src/components/landing/LandingFooter.jsx");
 const css=read("src/features/landing/styles/public-footer.css");
 assert.match(footer,/aria-expanded=\{Boolean\(expanded\[tone\]\)\}/);
 assert.match(footer,/aria-controls=\{"jv-footer-links-"\+tone\}/);
 assert.match(footer,/id=\{"jv-footer-links-"\+tone\}/);
 assert.match(css,/ul\.jv-footer-collapsed\{display:none\}/);
 assert.match(css,/ul\.jv-footer-expanded\{display:grid/);
 assert.match(css,/\.al-footer-category-icon\{display:grid;place-items:center\}/);
});
test("editorial motion respects accessibility and calculator composition preserves result controls",()=>{
 const motion=read("src/features/landing/styles/public-editorial-motion.css");
 const calc=read("src/features/landing/pages/ToolCalculatorPage.jsx");
 assert.match(motion,/prefers-reduced-motion:reduce/);
 assert.match(motion,/jv-editorial-enter\{from\{transform:translateY\(8px\)\}/);
 assert.match(calc,/jv-calculator-console/);
 assert.match(calc,/jv-calculator-result/);
 assert.match(calc,/onClick=\{handleReset\}/);
});