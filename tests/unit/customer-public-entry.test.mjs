import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getRouteSEO } from '../../src/features/landing/seo/metadata.js';
test('public customer sign-in entry remains information-only without an implemented customer portal', () => {
 const nav=fs.readFileSync('src/components/landing/LandingNavbar.jsx','utf8');
 const route=fs.readFileSync('src/app/router.jsx','utf8');
 const access=fs.readFileSync('src/features/customer-portal/CustomerAccessPage.jsx','utf8');
 assert.ok(nav.includes('to="/customer/login"'));
 assert.ok(route.includes('path="/customer/login" element={<CustomerAccessPage />}'));
 assert.ok(access.includes('Customer web sign-in is not available yet.'));
 assert.doesNotMatch(access, /<input|<form|signInWithPassword|signInWithOAuth/);
 assert.equal(getRouteSEO('/customer/login','https://amritjalapp.vercel.app').robots,'noindex, nofollow');
});
