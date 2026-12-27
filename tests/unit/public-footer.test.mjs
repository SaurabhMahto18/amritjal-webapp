import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PUBLIC_SEO } from '../../src/features/landing/seo/metadata.js';
test('all public non-home routes are in the categorized footer', () => {
 const footer=fs.readFileSync('src/components/landing/LandingFooter.jsx','utf8');
 for(const route of Object.keys(PUBLIC_SEO).filter(r=>r!=='/')) assert.ok(footer.includes(JSON.stringify(route)),route);
 for(const group of ['Product','Solutions','Free Tools','Company & Help','Legal']) assert.ok(footer.includes(JSON.stringify(group)),group);
});
